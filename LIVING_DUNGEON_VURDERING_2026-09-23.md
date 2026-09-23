# Living Dungeon — vurdering og prioritert forbedringsliste

Dato: 23. september 2026. Grunnlag: publisert fire-romsversjon, kildekode ved `03c9273`, ekte AI-forsøk i separat `/living-dungeon/learn`, desktop og mobilvisning på 390 × 844. Ingen endring av spillkode, publisering eller brukerens hovedekspedisjon. Mobilkontrollen er nettleservisning, ikke test på en fysisk iPhone. Taleinnhold og synkronisering er vurdert fra kode; mikrofon og stemmekvalitet er ikke testet på nytt.

## Vurdering

Behold retningen: spilleren beskriver hva de vil forsøke, Tilly tolker, og verden reagerer. Det finnes allerede reelle samtaler, eierskap, konstruksjoner, kamp, løfter, vitner, rapporter og bevegelse. Neste løft er at disse systemene henger bedre sammen. Flere rom eller mer dialog alene vil ikke løse dette.

Behold også den malte 2D-romvisningen. Et synlig sjakkbrett er ikke nødvendig. Avstand, sikt, hindringer og kontakt kan virke i bakgrunnen og vises bare når det hjelper spilleren. Nye standardbekreftelser for turforbruk skal ikke innføres.

## Det som ble observert i publisert spill

- Gary gav et konkret svar om ost, nøkkellån og løfter. Jeg aksepterte, gav ham osten, lånte nøkkelen, frigjorde Milo, åpnet porten og leverte nøkkelen tilbake. Dette ble utført i én tur.
- Etter frigjøringen stod målet fortsatt «Free Milo and find a way past Gary».
- Det korte resultatet listet Gary-løftene og avsluttet med «More in the full reply». At Milo var fri og porten åpen var utelatt. Fullstendige detaljer viste at handlingene faktisk var utført.
- Hos Kevin fikk jeg hammer og lerret. Det korte resultatet gjentok mitt eget spørsmål og utelot begge gavene. Fullstendige detaljer viste korrekt overføring til sekken.
- Inspeksjon av vennlige Kevin viste «Attack Quartermaster Kevin» som eneste spesifikke handling, i tillegg til den generelle «Use in my idea».
- Etter hver handling ble mobilens hovedknapp «What happened». For å skrive igjen måtte jeg åpne resultatet og velge «Try another idea».
- I arkivet gav Witness passasje etter en fredelig anmodning som viste til tidligere valg. Porten åpnet faktisk, og Witness ble vennlig. Overgangen til Echo fungerte.
- Echo aksepterte en fredelig anmodning som viste til de oppfylte løftene. Hele runden ble fullført med fem ekte AI-forespørsler og fire romoverganger: ni turer, ingen rapporter, tre oppfylte løfter. Dette var én vellykket fredelig runde, ikke en full balanseprøve.
- Ved seier viste det korte resultatet gjenstander og oppfylte løfter, men utelot at spilleren og Milo hadde nådd overflaten. Rommålet bad fortsatt spilleren komme gjennom sluttporten. Seiersbeskjeden «You found your way» var synlig først etter å ha åpnet resultatdetaljene.

Dette er konkrete forløp, ikke bevis for alle mulige AI-svar eller for generelt balanserte vinnersjanser. Motorfunn nedenfor er skilt fra observasjoner i nettleseren.

## Først: feil og friksjon som bør rettes

### 1. La Tilly huske spørsmålet hun nettopp stilte

**Bekreftet i kode.** Ny forespørsel inneholder teksten og utførte spillhendelser, men ingen egen historie for en uavklart samtale. «Tauet», «nei, Kevin» eller «ja, den» kan derfor miste sammenhengen. Den valgte figuren sendes heller ikke med.

**Forslag:** Send opprinnelig ønske, Tillys avklaringsspørsmål, siste svar og valgt person/gjenstand som separat kontekst. Vis en liten referanse, som «Til Kevin». Avklaringer skal fortsatt være gratis.

**Ferdig når:** Spilleren kan trykke på Kevin og si «gi ham den», eller svare kort på et konkret spørsmål, uten å måtte gjenta hele instruksjonen.

Kilde: `frontend/app/living-dungeon/journey/client.tsx:160`, `:177`, `:219`.

### 2. Skill stemmehandlinger fra gamle tekstutkast

**Bekreftet i kode, ikke forsøkt med ekte mikrofon her.** Ny stemmekommando settes sammen med eventuell usendt tekst. Et forlatt angrepsutkast kan derfor følge med en helt annen muntlig idé. Dette er særlig uheldig når handlingen nå utføres direkte.

**Forslag:** Eget tekstutkast og egen muntlig handling. Bare koble dem sammen når spilleren uttrykkelig fortsetter utkastet. Behold automatisk utførelse av den handlingen spilleren faktisk sender.

**Ferdig når:** Et usendt «angrip Gary» aldri utføres sammen med en senere muntlig forespørsel om å snakke.

Kilde: `client.tsx:65`, `:177–181`.

### 3. Fortell konsekvensen først

**Observert ved redning, gave og avslutning i publisert spill.** Sammendraget kuttes etter tekstlengde og følger hendelseslisten i rekkefølge. Egen replikk og løfter kan ta plassen til redning, gaver og til og med seier.

**Forslag:** «Milo er fri. Porten er åpen. Du har levert nøkkelen tilbake.» Eller «Kevin gav deg hammer og lerret.» Den ordrette samtalen kan fortsatt leses i detaljene. Prioriter skade, redning, eierskap, port, avtale og rapport før gjentakelse av egen kommando.

**Ferdig når:** Det korte resultatet og opplesningen alltid inkluderer handlingens viktigste faktiske konsekvens.

Kilde: `voice-copy.ts:19–33`, `client.tsx:135–140`.

### 4. Oppdater målet når situasjonen endres

**Observert i publisert spill.** Et ferdig løst mål blir stående.

**Forslag:** «Frigi Milo» → «Milo er fri; åpne porten» → «Dere kan gå videre. Velg hva dere tar med.» Vis en tydelig avslutning automatisk når runden er vunnet. Gi samtidig én kort introduksjon ved ankomst til et nytt rom; på mobil er mye av romforklaringen gjemt i menyen.

**Ferdig når:** Målet beskriver en aktuell situasjon, ikke en oppgave spilleren allerede har fullført.

Kilde: `rooms.ts:4–7`, `scene.tsx:144`, `client.tsx:246`.

### 5. Gjør neste idé tilgjengelig med én gang

**Observert i publisert mobilflyt.** Den fjernede turbekreftelsen er en forbedring, men tekstspill krever fortsatt ekstra trykk mellom hver handling.

**Forslag:** Fast tilgang til «Skriv til Tilly» med kort skrivefelt, send og mikrofon. Vis forrige resultat separat og sammenfoldet. Flytt gjentatt hjelpetekst og personvernforklaring ut av hovedflyten etter første bruk.

**Ferdig når:** Fra ferdig handling til å begynne neste tekst er det høyst ett trykk. Spilleren kan slå opp ting uten å miste utkastet.

Kilde: `client.tsx:226`, `:229–238`, `:276`.

### 6. Gjør vanlige samhandlinger like lette som angrep

**Observert hos Kevin.** Den vennlige forsyningspersonen presenteres med angrep som eneste konkrete snarvei.

**Forslag:** Relevante valg som «Snakk», «Gi noe», «Spør om utstyr», «Frigi» og «Angrip», avhengig av person og situasjon. Fritekst forblir tilgjengelig. En åpen dør bør også ha en tydelig direkte vei videre.

**Ferdig når:** Spilleren kan begynne en normal samtale med Kevin eller gi ham en ting uten å måtte konstruere hele kommandoen selv.

Kilde: `client.tsx:219`.

### 7. La bevegelse under tenking oppføre seg forståelig

**Bekreftet i kode.** Gåing avbryter pågående AI-forespørsel og tømmer status uten forklaring.

**Forslag:** Tillat ufarlig vandring mens Tilly tenker, og kontroller tilstanden før utførelse. Hvis bevegelsen faktisk gjør en handling ugyldig, si kort hva som skjedde og behold ønsket.

**Ferdig når:** Spilleren opplever ikke at en sendt idé bare forsvinner etter et gulvtrykk.

Kilde: `client.tsx:197–207`.

## Deretter: gjør friheten mer virkelig

### 8. Gi byggverk forskjellige funksjoner

**Designbegrensning.** Nye byggverk har navn, beskrivelse og noen få egenskaper. En oppfinnelse får ikke automatisk funksjonen teksten beskriver.

**Forslag:** Utvid med et lite sett kombinerbare funksjoner: feste, trekke, støtte, skjerme, blokkere og utløse. En bjelle på snor, en skjerm og en brekkstang skal åpne ulike muligheter. La spilleren se koblingen mellom deler og funksjon i rommet.

**Ferdig når:** Tre ulike byggverk gir tre ulike bruksmåter i mer enn ett rom.

Kilde: `engine.ts:227–238`, `:302–312`; `ai.server.ts` konstruksjonsregler.

### 9. Knytt effekter til det som fysisk opprettholder dem

**Bekreftet med konstruerte motorforslag, ikke vanlig AI-input.** Forkledning kan bestå etter at plagget er forbrukt. Motoren kan også godta ost som eneste materiale i en barriere med vanlig dekningsbonus. AI-instruksjonene ber om rimelighet, men motoren garanterer ikke sammenhengen.

**Forslag:** Forkledning peker på et bestemt plagg; binding på et bestemt tau; skjerming krever passende størrelse og materiale. Fjernes årsaken, opphører effekten. Samme prinsipp bør gjelde replikker om gaver, følge og fysisk kontakt.

**Ferdig når:** Verken tekst, bonus eller animasjon hevder en tilstand som mangler den nødvendige fysiske årsaken.

Kilde: `engine.ts:233`, `:290`, `:311`; `dialogue.ts:14–27` kontrollerer foreløpig et begrenset sett påstander om passasje.

### 10. Gi plassering og sikt betydning

**Designbegrensning.** Figurene går nå nærmere ved samhandling. Avstand og faktiske siktlinjer styrer likevel i liten grad sjansene og Witness’ observasjon; lys, røyk og generelle tilstander gjør mesteparten av arbeidet.

**Forslag:** Reell dekning bak skjerm, hørbar avstand, berøringsavstand og synslinje. Automatisk tilnærming ved samtale og overlevering bør beholdes. Vanlig gåing trenger ikke bruke en tur. Ingen permanent rutenettvisning er nødvendig.

**Ferdig når:** Å bytte klær bak en skjerm har en annen følge enn å gjøre det rett foran Witness.

Kilde: `engine.ts:302–320`, `:449–466`, `scene-layout.ts:24`.

### 11. La feil gi nye situasjoner

**Designbegrensning.** De foreslåtte effektene lykkes eller feiler samlet. Ved feil øker mistanken, tiden går og automatiske reaksjoner kan skje, men ingen del av selve planen lykkes.

**Forslag:** Delvis suksess og konkrete komplikasjoner: skjermen fungerer, men lager lyd; Gary låner nøkkelen, men følger etter; forsøket avslører en ny mulighet. Spilleren bør få noe å reagere på, fremfor å gjenta samme setning med dårligere odds.

**Ferdig når:** Et mislykket forsøk vanligvis skaper et forståelig nytt valg.

Kilde: `engine.ts:322–330`.

### 12. Gjør mistanke lokal og mulig å påvirke

**Designbegrensning.** Én global mistanke stiger ved feil og avtalebrudd og reduserer senere vinnersjanser. Det finnes ingen tilsvarende nedtrapping. Straffen følger med selv uten leverte rapporter.

**Forslag:** Skill hvem som er mistenksom fra hva Echo faktisk vet. La konkrete handlinger reparere forhold: levere tilbake noe, hjelpe, forklare eller la en situasjon roe seg.

**Ferdig når:** Spilleren kan forstå hvem som mistenker dem, hvorfor, og hvordan det kan endres.

Kilde: `engine.ts:28`, `:72`, `:319–326`.

### 13. Gi Tilly varige minner som kan korrigeres

**Designbegrensning.** De siste 20 utførte turene inngår som tekstminne. Gjenstander, rapporter og Gary-avtaler består separat, men tidlige samtaler og personlige preferanser kan forsvinne.

**Forslag:** Skill hendelseslogg, viktige fakta, spillerens ønsker og Tillys antakelser. «Unngå ild» kan være et ønske; «lovet Gary ingen ild» en forpliktelse. Vis noen få minner som spilleren kan rette eller fjerne.

**Ferdig når:** En rettelse i rom én påvirker et relevant råd etter 30 senere handlinger, uten at Tilly finner opp en hendelse.

Kilde: `engine.ts:28`, `:353`, `:480`.

### 14. Gi alle NPC-er motiver og pålitelige avtaler

**Designbegrensning.** Gary har eksplisitte avtaler og tillit. De andre har hovedsakelig korte karakterbeskrivelser og enkle tilstander. Frie løfter kan bli ord uten sporbar forpliktelse.

**Forslag:** Et lite felles system for ønsker, tjenester, lån og løfter. Kevin vil ha orden på utstyret; Witness vil bevare en korrekt beretning; Milo vil bevise at kartet hans stemmer. Milo kan bidra aktivt med forslag og kartkunnskap, også når han tar feil.

**Ferdig når:** En avtale med Witness kan oppfylles eller brytes like pålitelig som nøkkellånet hos Gary.

Kilde: `engine.ts:14–28`, `rooms.ts:18–25`, `ai.server.ts` avtaleinstruksjoner.

## Presentasjon, balanse og videre innhold

### 15. Bruk én tidslinje for stemme, tale og handling

**Bekreftet arkitektur; ikke ny lyttetest.** Opplesningen starter samtidig som en separat romsekvens. Pause og hopp over i rommet styrer ikke nødvendigvis stemmen.

**Forslag:** Tilnærming → replikk → overlevering → kort kommentar om resultatet. Samkjør pause/hopp over. La spilleren velge raskere avspilling. Lag egne håndbevegelser, overlevering, treff og kapitulasjon; NPC-gange er foreløpig i stor grad flyttede og vuggende figurbilder.

**Ferdig når:** Tilly omtaler gaven idet den gis, ikke mens spilleren fortsatt er på vei, og én pauseknapp stanser hele presentasjonen.

Kilde: `client.tsx:135–140`, `room-moments.tsx:13–17`, `character-motion.module.css`.

### 16. Hold mobilrommet og teksten lesbare

**Visuelt funn i gjeldende publiseringsbevis, støttet av kode.** Navn og helsefelt kolliderer etter at figurene beveger seg nær hverandre. Stemmeknappen kan dekke resultattekst på enkelte skjermhøyder. Startplasseringene unngår kollisjoner, men lagrede bevegelsesposisjoner overstyrer dem.

**Forslag:** Plasser etiketter uavhengig av figurens føtter, prioriter den som snakker eller er valgt, og reserver plass til Tilly-knappen. Del «Things» i «I sekken», «I rommet» og «Bæres av andre». Tilby større undertekster og korte tilgjengelige kunngjøringer av viktige hendelser.

**Ferdig når:** Ingen vesentlig tekst skjules ved 390 px bredde, større tekst eller når tre figurer står nær hverandre.

Kilde: `scene-layout.ts:34–46`, `:71–72`, `journey.module.css:174`, `:222`; `audit/living-dungeon-2026-09-23/immediate-actions/public-screens/iphone-live-ai-fighting-gary.png`.

### 17. Gjør kamp lesbar og miljøavhengig

**Balansefunn, ikke nødvendigvis feil.** En uskadd spiller uten forberedelse taper mot Echo ved å velge vanlig sverdslag gjentatte ganger, selv om de første fire angrepene alle treffer. Avvæpning, tyngre angrep og forberedelse endrer utfallet. Spillet formidler dette svakt før spilleren prøver.

**Forslag:** Vis truende oppførsel, åpninger og hva forsvar/avvæpning oppnår. La gjenstander og plassering få særskilte kampeffekter. Vurder begrenset hjelp/restitusjon hos Kevin. Forklar fare uten en ny bekreftelsesboks.

**Ferdig når:** Spilleren kan oppdage en motstrategi før en hel ekspedisjon tapes ved uinformert angrepsgjentakelse.

Kilde: `combat.ts:4–6`, `:73–104`, `combat-prompt.ts`.

### 18. La verdens tid være konsekvent

**Observert i nettleseren og bekreftet i motoren.** Flere handlingseffekter kan pakkes i én setning og koste én tur. De samme handlingene fordelt på flere beskjeder lar mer tid gå. Dette påvirker rapporter, distraksjoner og branner.

**Forslag:** Gjør lange planer til en sammenhengende utførelsesrekke med tidsbruk basert på handlingene. Utfør entydige steg automatisk. Spilleren skal ikke måtte godkjenne hver tur, og lange setninger skal ikke være en skjult fordel.

**Ferdig når:** Samme plan har sammenlignbar tidsbruk uansett om den uttrykkes i én eller flere meldinger.

Kilde: `engine.ts:44`, `:325`; eget Gary-forløp over.

### 19. Varier rommenes problemer og gjør Echo personlig

**Designvurdering.** Tre av de fire rommene handler mye om en vakt og en port. Rapportene gir reelle følger hos Echo, men mest som bonus-/sjanseendringer.

**Forslag:** Behold fire rom mens systemene styrkes. Varier senere med en ustabil passasje, motstridende NPC-ønsker eller alternative ruter. La Echo synlig forberede seg på det spilleren faktisk gjorde, og avslutt med en kort personlig epilog om Milo, Tilly, løfter og valgte løsninger.

**Ferdig når:** To forskjellige gjennomspillinger gir merkbart ulike situasjoner i finalen, ikke bare forskjellige tall.

Kilde: `rooms.ts:3–7`, `engine.ts:308–317`, `client.tsx:226`.

### 20. Fjern tekniske blindveier fra spillopplevelsen

**Bekreftede begrensninger.** 120 sendte handlinger stopper ekspedisjonen. Noen motoravvisninger vises direkte uten hjelp til å bevare intensjonen. Eldre spillvarianter ligger som flere parallelle valg i meny/footer.

**Forslag:** Komprimer gammel historikk fremfor å stoppe en ivrig samtalespiller. Gi ett kontrollert reparasjonsforsøk for feilaktig AI-tolkning, og ett presist spørsmål når meningen faktisk er uklar. Samle eldre lagringer under «Eldre ekspedisjoner». Mål ventetid og kapasitet før flere spillere inviteres.

**Ferdig når:** En kreativ spiller kan fortsette lenge uten vilkårlig slutt, forstå hvorfor en idé ikke går, og vite hvilken versjon som er hovedspillet.

Kilde: `engine.ts:29`, `:340`, `ai.server.ts:100–102`, `client.tsx:248`, `:283`.

## Anbefalt gjennomføringsrekkefølge

1. **Pålitelig samhandling:** 1–7. Avklaringskontekst, trygg adskillelse av utkast, resultat først, dynamiske mål og færre mobiltrykk. Dette løser konkrete problemer uten ny stor spillmotor.
2. **En verden som følger ideene:** 8–12 og 18. Funksjonelle byggverk, fysiske avhengigheter, sikt, interessante feil og konsekvent tid. Regelendringer krever versjonering som bevarer eksisterende ekspedisjoner.
3. **En personlig ekspedisjon:** 13–17. Varig Tilly-minne, NPC-avtaler, synkronisert fremføring, lesbar mobil og tydeligere kamp.
4. **Mer innhold og flere spillere:** 19–20. Romvariasjon, særpreget Echo, epilog og kapasitetskontroll.

Ingen av disse punktene er implementert som del av denne vurderingen.

## Kontroller før neste større utgivelse

- En ny spiller skal kunne forklare målet og hva siste handling endret uten å åpne hele journalen.
- Minst 20 varierte, ekte dialogforløp med korte oppfølgingssvar, rettelser, pronomen, uventet materialbruk og lange planer.
- Sammenhengende fredelig, listig og aggressiv gjennomspilling; ingen antakelse om at én vellykket AI-prøve beviser balanse.
- Mobilkontroll med tastatur, store bokstaver, smal skjerm, talefeil og samtidige figurer; fysisk iPhone når tilgjengelig.
- Egne tester for effekt/årsaksforhold, feilutfall, forsinkede svar og gammel lagring ved alle regelendringer.

## Oppfølging etter godkjenning

Gjennomføringen av brukerens «Kjør på med alle punkter» dokumenteres i `LIVING_DUNGEON_VIDEREUTVIKLING_2026-09-23.md`. Vurderingen ovenfor beskriver tilstanden før disse endringene.
