# Avgrenset vurdering: motor, verden, kamp, rom, bevegelse og journal

Vurdert 2026-09-23 på `2db9e13bb887c6a314b484ea91c191f98ad7ce9a`. Baseline er `LIVING_DUNGEON_VIDEREUTVIKLING_2026-09-23.md`. Dette er funn i dagens kode etter de tidligere 20 forbedringene. Ingen produksjonskode, synkroniserte kilder, nettjenester eller ekte brukerlagring er endret.

## Kontrollgrunnlag

- Lest `journey/engine.ts`, `living-world.ts`, `combat.ts`, `rooms.ts`, `navigation.ts`, `interaction-staging.ts`, `scene-layout.ts` og `save-archive.ts`; kontrollert relevante lagringskall i `client.tsx`.
- Eksisterende målrettede tester: **52/52 bestått**, `node --import tsx --test tests/journey-living-world.test.ts tests/journey-combat.test.ts tests/journey-navigation.test.ts tests/journey-interaction-staging.test.ts` fra frontend.
- Nye isolerte prober kjøres mot den faktiske motoren med syntetiske verdener. Probe: `/tmp/delveworn-world-audit-20260923.ts`; råresultater: `/tmp/delveworn-world-audit-20260923.log`. Ingen LocalStorage eller ekte save brukes. Kommando fra frontend: `node --import ./node_modules/tsx/dist/loader.mjs /tmp/delveworn-world-audit-20260923.ts`.
- Risiko er ikke bare manglende testdekning: funnene nedenfor er reprodusert. Nettleser/ekte AI ble ikke brukt i dette delarbeidet. UI-følgene ved journalgrensen er utledet direkte fra klientens kode, ikke prøvd i en nettleser.

## Bekreftede feil, prioritert

### W1 · P1 · Lovlige risikohandlinger gjøres umulige av sekvensmotoren

**Kode:** `frontend/app/living-dungeon/journey/engine.ts:521` normaliserer risiko til `safe`; `:289` krever samtidig `bold` for Milo uten nøkkel; `:261` krever risiko ved flytting av brennende ting. `:357–358` godkjenner originalforslaget før simulering av de normaliserte stegene.

**Repro A:** Ny v4. Bygg brekkstang av `planks` + `bell`, med `wooden,metal,tool,portable`. Motoren gir den funksjonen `lever`. Forsøk `tag(milo,bound,false)` med `risk:bold` og vellykket kast 0. `checkProposal` svarer `ok:true`, `chance:55`, men både suksess- og feilprognosen sier «The remaining plan stops: Milo's iron chain needs the key, or a bold attempt with a suitable metal tool.» `resolve` stopper uten tidsforbruk og uten frigjøring. Dette skjer selv med et egnet, faktisk bygget verktøy.

**Repro B:** Tenn de tørre plankene med den eksisterende flammen. Forsøk `move(planks,player)` med `risk:bold`. Forslaget godkjennes, men normaliseres til safe og stopper med «Moving a burning object is a risky attempt»; ingen tur går.

**Påvirkning:** To uttrykkelig støttede handlingsmåter kan ikke gjennomføres. AI kan få en mekanisk godkjenning uten å kunne levere handlingen. Det gir gjentatte nullhandlinger og forklaringer som ber om akkurat den risikoen spilleren allerede valgte.

**Tiltak:** Én funksjon for å beregne minste tillatte risiko for hvert konkret steg, brukt av både validering, prognose og kjøring. Frigjøring med nøkkel kan være safe; bryting med verktøy må beholde bold. Brennende objekter må beholde risiko. Ikke godkjenn et forslag der første faktiske steg er uutførbart.

**Ferdigkriterium:** Begge tilfellene får en reell suksess- og feilgren, korrekt turkostnad og identisk regelgrunnlag i `checkProposal` og `resolve`. En kort testmatrise dekker nøkkel/verktøy, tørt/brennende objekt, enkeltsteg/flersteg og replay av historiske v4-lagringer.

### W2 · P1 · Første handling etter journalgrensen skriver en ulesbar lagring

**Kode:** `engine.ts:378–381` avviser over 10 000 hendelser; `:438` gir v4 uendelig turgrense. `save-archive.ts:26–36` pakker uten å kontrollere total grense. `client.tsx:131–139` skriver resultatet uten å validere det; `:152–153` legger til neste handling. `:235` viser «Opening your expedition…» når world blir null. Ved reload gir `:117–120` en ny midlertidig ekspedisjon fordi den lagrede er ulesbar.

**Repro:** Lag en syntetisk v4 med 10 000 gyldige `reflect`-hendelser, og komprimer. Den inneholder 9 976 arkiverte +24 nye hendelser og gjenopprettes. Neste `reflect` gir `checkProposal.ok:true` og `resolve.success:true`. Komprimeringen etter append inneholder 9 976+25. `restoreSave` returnerer nå null.

**Påvirkning:** En lovlig handling kan overskrive siste gyldige save med en journal klienten selv avviser. Grensen på 10 000 er allerede dokumentert; det nye funnet er at passeringen ikke håndteres trygt. Gratis minnesvar teller også som journalhendelser. Lagringen slettes ikke, men blir ubrukelig i normal UI.

**Tiltak:** Kontroller representasjonens totale grenser før commit og behold siste gyldige snapshot. Gi spilleren en fungerende fortsettelses-/eksportvei. Samordne antall hendelser, strengtabellgrensen på 50 000 og API-payload på 1 MB, slik at en save ikke blir gyldig lokalt men ubrukelig for Tilly. Langsiktig: versjonerte checkpoints med verifiserbar historikk, ikke gjentatt full replay på hver render.

**Ferdigkriterium:** Test grense-1, grense og grense+1 både rått og komprimert. En vanlig handling, gratis minnesvar og gange skal aldri erstatte en gyldig save med en ulesbar. UI blir på siste gyldige rom og beskriver en konkret videre handling. Replay og ekte reload må testes med syntetisk LocalStorage.

### W3 · P2 · Implisitt materialvalg omgår reservasjon og skaper permanent forkledning

**Kode:** `engine.ts:294–299` velger tau/klær uten å utelukke `living.links`. `living-world.ts:41–48` sjekker uttrykkelige `materials`, mens `tag(bound/disguised)` velger dem implisitt. `:58–64` prøver å opprette de faktiske koblingene etterpå. `:175–183` vedlikeholder eksisterende koblinger, men fjerner ikke en forkledning som aldri fikk en kobling.

**Repro A:** Ny v4. `connect(bell, materials:[rope])`. Deretter `tag(gary,bound,true)` med uncertain. Samme `rope` får samtidig `{target:bell,kind:tether}` og `{target:gary,kind:restraint}`. Gary er bundet; bjellen kan fremdeles fjernutløses.

**Repro B:** Flytt cloak (`cloth`) og bell til player. Knytt cloak til bell. `tag(player,disguised,true)` aksepteres, men ingen disguise-kobling opprettes fordi klærne allerede er i bruk. Deretter detach og consume cloak. Spilleren er fortsatt `disguised` selv om plagget ikke eksisterer, og dette gir fortsatt forkledningsbonus i `engine.ts:321`.

**Påvirkning:** Materialforbruk og konsekvensene av å fjerne utstyr blir inkonsistente. Dette er konkrete kombinasjoner som tidligere punkt 9 ikke dekker; vanlig isolert forkledning og vanlig fjernutløser fungerer fortsatt.

**Tiltak:** Bruk én materialtilgjengelighetsregel for uttrykkelig og automatisk valg. Bind/disguise må velge og reservere materialet atomisk. Gi hver materialbaserte tilstand en entydig årsak; samme materiale kan ikke være reservert til to uavhengige formål.

**Ferdigkriterium:** Tau i fjernutløser kan ikke også binde Gary uten frigjøring. Klær i fjernutløser kan ikke gi forkledning. Alle forkledninger med materiell årsak forsvinner når materialet tas av, forbrukes, brenner eller flyttes bort. Kryssprodukt mellom `attachments`, `links`, craft, consume, combat-materiale og implicit materialvalg kontrolleres med invariants/prober.

### W4 · P2 · Fjernlyd setter beseirede NPC-er i bevegelse

**Kode:** `living-world.ts:130–134` velger rommets vakt hvis vedkommende ikke er bound, men kontrollerer ikke `subdued`. Den vanlige `sound`-effekten bruker `watcher()` (`engine.ts:139`), som gjør denne kontrollen (`:58`).

**Repro:** Knytt rope til bell. Beseir Gary med to vellykkede bold strikes. Gary har 0 HP og står ved gate. Utløs bjellen. Motoren flytter Gary til table, gir ham distracted og skriver «Gary follows the sound» selv om HP fortsatt er 0. Choreografien nekter samtidig å la en 0-HP-figur gå (`interaction-staging.ts:57`).

**Påvirkning:** Kamp, verdensutfall og animasjon motsier hverandre. Dette er en konsekvensfeil selv om Gary ikke faktisk gjenopplives eller får angrepsrett.

**Tiltak:** Samle kriteriene for hvem som kan observere, høre, gå, handle og svare; gjenbruk samme kontroll for sound og trigger. En overgitt NPC kan eventuelt reagere annerledes enn en beseiret, men det må være eksplisitt.

**Ferdigkriterium:** En 0-HP-NPC flyttes ikke og omtales ikke som gående; levende vakter, bundne og overgitte har definerte og samsvarende utfall i motor og scene. Test både direkte lyd og fjernlyd.

### W5 · P2 · Nye lån mister forpliktelsen etter første retur

**Kode:** `living-world.ts:67–71` følger bare aktive gjeldsposter. `:102` lover uttrykkelig retur før flukt. `engine.ts:78–83` har allerede en gjenåpningsregel for det gamle Gary-nøkkellånet, men generelle lån har ingen tilsvarende regel.

**Repro:** Nå Kevin lovlig. Lov å returnere hammeren; ta den. Returner den, og ta den igjen. Hammeren ligger i spillerens satchel, men løftet står fortsatt `kept` og Kevin-tillit er +1. Det undersøkes ikke ved slutten fordi avslutningen bare ser aktive løfter (`living-world.ts:157`).

**Påvirkning:** Slutten kan hevde at spilleren holdt et løfte om å returnere en ting før flukt mens tingen faktisk tas med ut. Lån og eierskap har ikke en felles livssyklus.

**Tiltak:** Modellér utlån med eier, utlånsperiode og avslutningskrav. Nytt uttak må gjenåpne avtalen eller gi en uttrykkelig ny gave/låneavgjørelse. Rebruk konsekvenslogikk mellom Garys spesialavtale og de generelle løftene.

**Ferdigkriterium:** Lån → retur → nytt uttak → flukt viser korrekt aktiv/brutt status. Lån → retur uten nytt uttak er kept. Gave etter retur avslutter eierskapskravet eksplisitt. Tillit endres én gang for den faktiske avtalen.

**Relatert avgrenset feil:** `living-world.ts:98` avviser nye løfter når `debts.length>=40`, selv når alle tidligere 40 er kept; teksten ber spilleren løse en eksisterende forpliktelse. Isolert probe bekrefter 40 kept og 0 active før avvisningen. Det finnes ingen aktiv forpliktelse å løse eller slettemekanisme. Skill aktive avtaler fra historikk og gi en reell håndtering av grensen.

## Viktige designbegrensninger – ikke rapportert som feil

1. **Et åpent språk foran et lite sett verdenshandlinger.** `living-world.ts:8,32–37` støtter screen/lever/lure/brace, og `:107` begrenser repair/climb til akkurat `stores-door`. Frie beskrivelser lager ingen ny fysisk funksjon. En naturlig neste fase er en liten, eksplisitt affordance-modell for støtte, rekkevidde, feste, skjul, lyd, adgang og samarbeidsbehov. Hver ny byggemåte bør gi minst to brukssituasjoner, også i senere rom, fremfor stadig flere navngitte unntak. Det er et produktvalg, ikke bevis på at eksisterende crafting er ødelagt.
2. **Sosiale konsekvenser er tynne.** Trust lagres og sendes til AI, men `chance()` (`engine.ts:329–330`) og consent (`:228`) bruker ikke generell tillit; maskinreglene er primært friendly/bound/distracted samt Garys særavtale. Motiver blir i stor grad tekstlig kontekst. Neste fase kan gi NPC-er konkrete behov, evidens for løgner, toleranse og egne samtykker til hjelp/lån. Ferdig: samme konkrete løftebrudd fører til et begrunnet annet valg senere; gjentatt prat alene kan ikke nullstille all sosial historie.
3. **Scenebevegelse skjer etter avgjørelsen.** `client.tsx:150–151` avgjør først og koreograferer deretter. `interaction-staging.ts:38–60` kan unnlate tilnærming når ingen rute finnes uten å ugyldiggjøre utført effekt. Kampretaliasjon (`combat.ts:92–104`) bruker heller ikke avstand eller skjermgeometri. Dagens modell passer turbaserte symbolske handlinger, men ikke fullt fysisk sniking/kamp. Avklar om posisjon bare skal forklare utfall eller være en forutsetning. Hvis den skal avgjøre: beregn mekanisk tilnærming, sikt og rekkevidde før kast, og la animasjonen vise samme autoritative bane.
4. **Romstrukturen er fast.** `rooms.ts:3–8` har fire lineære rom og `engine.ts:448` tillater bare naboreise. Watch/Archive/Echo deler i stor grad vakten-og-porten-mønsteret. Neste innholdsutvidelse bør introdusere forskjellige mål og konsekvenser av tidligere løsninger, f.eks. valgfrie oppdrag, tilbakevendende figurer og konkurrerende fluktruter. Dette er en ønsket utvidelse av et fungerende fire-romsspill.
5. **Historisk korrekthet blir vanskeligere ved nye regelrettelser.** Journalen lagrer forslag/kast og gjenspiller all kode (`engine.ts:374–402`), ikke allerede autoritative hendelsesutfall. En endring i risiko, materialvalg eller NPC-status kan gjøre en eksisterende v4-reise annerledes eller ugyldig. Planen må ta høyde for regler per versjon og historiske save-fixtures før disse rettelsene leveres. Checkpoints alene må ikke bli en uverifisert snarvei.
6. **Varig minne er fremdeles et kort vindu av hendelser.** Viktige fakta velges med tekst-regex og beholdes som siste 60 (`living-world.ts:158–159`); vanlige minner er siste 20 (`engine.ts:528`). Preferanser vedvarer separat. Et videre minnesystem bør hente relevante faktiske hendelser etter person, gjenstand og avtale, med proveniens i journalen, fremfor bare siste n tekster.

## Anbefalt rekkefølge for ny arbeidsplan

1. Ta inn W1–W2 først: spilleren må få gjennomførbare handlinger og beholde en gjenopprettbar reise.
2. Samle W3–W5 i en kontroll av materielle årsaker, NPC-status og forpliktelser. Bevar gamle spillregler eksplisitt.
3. Bygg evaluering rundt kombinasjoner (snakke → love → gi → ta tilbake; bygge → feste → brenne; slå → beseire → lokke), ikke bare én funksjon om gangen.
4. Utvid affordances og NPC-valg med konkrete gjennomspillbare situasjoner. Mål om spilleren kan løse samme hinder med sosial, listig, fysisk og voldelig metode, med ulike varige konsekvenser.
5. Deretter: romvariasjon, selektivt langtidsminne og ytelse/checkpoints. De tidligere 20 punktene skal ikke gjenåpnes som om de ikke var levert.
