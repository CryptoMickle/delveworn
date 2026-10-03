# Living Dungeon arbeidsplan for videre utvikling

Opprettet 3. oktober, sluttført teknisk 4. oktober 2026. **Den avgrensede tekniske planen er gjennomført og publisert.** Seneste spillkode er `c65c93a` på delveworn.app. Menneskelige spillprøver og fysiske tale-/enhetskontroller står separat uutført. De betingede utvidelsene er vurdert mot innfangede spillerfunn og ikke automatisk lagt til. Denne statusen overstyrer historiske «neste oppgave»-notater; leveransene nedenfor beholder sine faktiske kontrollbevis.

**Ny designrunde bestilt 4. oktober:** [Helhetlig arbeidsplan for alle elleve rom](LIVING_DUNGEON_HELHETLIG_ARBEIDSPLAN_2026-10-04.md) er den styrende planen for videre arbeid med spenning og innlevelse. Den utvider [første designplan](LIVING_DUNGEON_SPENNING_OG_INNLEVELSE_2026-10-04.md) til hele reisen med tolv avgrensede leveransepakker. Dette er planlagt arbeid og endrer ikke ferdigstatusen for de tekniske leveransene nedenfor.

**Styrende mål: Spillerens kreativitet skal forbli sentral.** En egen idé skal kunne endre situasjonen på en forståelig måte og gi spilleren lyst til å ta neste valg. En smart løsning kan omgå vårt tenkte hinder, oppnå begge sider av et dilemma eller forkorte reisen.

Arbeidet prioriteres etter tre spørsmål: Vil spilleren oppnå noe? Er det interessant å velge hvordan? Kan spilleren se og forstå hva valget forandret? Flere rom og mekanikker kommer først når de forbedrer disse forholdene.

## Gjeldende status og neste konkrete leveranse

**Publisert 3. oktober:** LD02–LD05 er implementert og kontrollert. LD02 har 56 fokuserte/eksisterende tester; samlet mock-tale/utfall består 8/8 i Chromium og WebKit. LD03 består 67 fysiske/avspillingsenhetstester, 15 aktør-/avbruddstester, 24 nettlesertilfeller og fire målekontroller. De tre lange AB-forløpene er målt 31,5–48,5 prosent kortere på desktop; beregnet 32,0–42,8 prosent. LD04 gir identiske verdens-/minnehasher i 18 syntetiske historikker; vekslende sammenligning av ni arkivtilfeller gir også identisk kontekst og 22–48 prosent lavere median i denne lokale prøven. LD05 har 53 forskjellige nettlesertilfeller og fire inngangstester bestått. Samlet typekontroll, målrettet lint og diffkontroll består. Publisert kilde `3f64e3c`, deployment `dpl_HhhovpzN947Udgyxu27FZ8HFa8Eg`, på delveworn.app. Produksjonskontroll: 23 beståtte nettlesertilfeller og én desktopkontroll utelatt på mobil. Første kandidat feilet fordi audit-mappen ikke lastes opp; testbaseline er nå en medfølgende fixture og det nye produksjonsbygget består. Ingen betalte kall.

**Avgrensning:** De to historiske avbruddsnettlesertestene er nå rettet til gjeldende semantisk dørknapp og består 2/2. Menneskelig grunnprøve og fysisk iPhone/mikrofon/hørbar tale/VoiceOver er uutført.

**Publisert valgfri prototype, LD06–LD10:** [Prøveåpningen](https://delveworn.app/living-dungeon/opening) har egen v16-lagring. Milo tilbyr en bløff som kan avvises; Gary og Kevin varsler konkrete trekk etter hele forsøk, og spilleren får neste forsøk til å reagere. Vennskap gir ikke generell tilgang til eiendom. Materialer kan gjenbrukes, men ikke dupliseres. Tilly viser faktiske følger og et mål spilleren selv har lagret. Tre ulike redningsforløp, materialvalg og arkiv består 5/5; 18 historiske verdens-/minnehasher er identiske. Sluttgjennomgangen rettet også fredelig avslag som feilaktig tyveri, feil helse i kort tale, skjult varsel ved mye skade, og eksport av uleselig originaldata. Kilde `8a92a1d`, deployment `dpl_Cp9JKbJWXR2CjMrCMSbfAVrD3FUM`, produksjonsbygg og samlet typekontroll består. Offentlig kontroll: **32/32** nettlesertilfeller på desktop og emulert iPhone. Virkelig AI: **3 forespørsler / 3 provider-kall / 0 TTS**, alle bestått; svarene er fanget til gratis regresjon.

**Publisert etter tre simulerte spillerprøver:** Tre uavhengige roller uten fasit spilte faktisk nettleser og ekte AI fra åpningen til Kevin. Egne ideer avdekket avvist sverd/planke, feilaktig lånerisiko og for tidlig reparasjon, mistolket skade-løfte, utelatt Gary-portsteg, bordlager som ikke kunne byttes, og selvmotsigende nøkkelplassering i kortsvaret. Disse er rettet. Nye mekanikker gjelder prøveåpningen v16; gamle gyldige hendelser spilles av uendret. Kilde **32cadea**, deployment **dpl_HHNxXzGmyfjsbg7UFv7nw1rHFL6c** er publisert på delveworn.app. Kontroll: 745/745 samlet Journey-regresjon, deretter 14/14 fokuserte sluttkontroller med delvis overlapp, 12/12 lokalt og 12/12 offentlig på desktop/emulert iPhone, 18 identiske historiske verdens-/minnepar, TypeScript og lint. Reelle kall denne prøverunden: **12 forespørsler /13 provider-kall /0 TTS**, inkludert to vellykkede etterkontroller. Budsjettet er lukket; nye svar er fanget til gratis regresjon. Se [resultatrapport](audit/living-dungeon-player-roles-2026-10-03/RESULTAT.md).

**Publisert samtaleretting, f0d2994:** Tydelige siterte tilståelser/rettelser blir bevart i nye spillerreplikker og dermed i senere minne. Reparasjonen kan ikke endre avtalen eller smette inn vennskap/samtykke.20/20 fokuserte tester,64/64 dialog-/minne-/rapportkontroller,2/2 lokal og2/2 offentlig nettleserkontroll består. To ekte kandidatforespørsler brukte2 provider-kall; første svar var et mottilbud, ikke et ferdig lån. Deployment dpl_4cmWRw3n14s5myhQ4xbH2wwr5hZa er READY og promotert, domenet verifisert.

**Publisert portbetaling,109ec43:** To egne spillerforløp fra Kevin gjennom Witness og Echo nådde overflaten og avdekket betinget betaling som ble ubetinget. Ny gate-toll-avtale i prøveåpningen gir ett risikoforsøk, betaling/eierskap bare ved faktisk åpning og riktig person som går til porten. Sluttkortet hevder ikke lenger at man fortsatt har verktøyet etter en senere betaling. Gamle registrerte handlinger er uendret:25 identiske verdens-/minnepar. Kontroll:766/766 Journey-tester,10 fokuserte tester inkludert i pakken,82 separate uavhengige assertions,full TypeScript/lint,4/4 lokale og6/6 offentlige nettlesertilfeller på desktop/emulert iPhone. Ekte kandidatkontroll1 forespørsel/1 provider/0TTS; denne leveransens samlede lukkede rammer15/17/0. Deployment dpl_EmVBKo9k7r3o6SMk2B568cFd2p9w er READY,promotert og domenet bekreftet. Se [prøve og funn](audit/living-dungeon-social-2026-10-03/RESULTAT.md), [budsjett](audit/living-dungeon-social-2026-10-03/BUDGET.md) og [release](audit/living-dungeon-social-2026-10-03/release.json).

**Publisert LD12, fysisk Echo-reserve:** Nye prøveåpninger med echoReserveVersion:1 får én allerede eksisterende vannkrukke. Faktisk levert ildrapport gir synlig varsel, ett forsøk til å reagere, deretter Echos reelle rute og klargjøring. Vann innen rekkevidde kan brukes én gang; treffskaden består. Spilleren kan påvirke den faktiske krukken. Gamle ildrapportfordeler fjernes bare i den nye markerte varianten; andre rapporttyper følger sine egne regler. Gamle reiser beholder historikken. Motor 812385a, endelig kode **c4d8e8b**, deployment **dpl_2JisLMt9haU9mkv2r2RmCoWSThue** er READY, promotert og bekreftet på delveworn.app. Første samlede regresjon: 777/779; de to feilene var historiske testgrunnlag som brukte ny startgenerator. Gamle hashforventninger ble beholdt og eksplisitt umerket v16 gjeninnført i testgrunnlaget. Berørte hele testfiler og reservefilen består deretter **42/42**, uten motorendring. **27** gamle verdens-/minnepar er identiske. Full TypeScript/lint, produksjonsbygg, **4/4** lokal, **10/10** offentlig motor-/rapportkontroll og **4/4** overlappende offentlige kontroller etter navnelapprettingen består. Ingen betalte AI-/provider-/TTS-kall i LD12. Se [kontrollrapport](audit/living-dungeon-echo-reserve-2026-10-03/RESULTAT.md) og [release](audit/living-dungeon-echo-reserve-2026-10-03/release.json).

**Publisert planavslutning 4. oktober, LD13–LD14 og LD18/LD20:** Milo støtter den valgte reparasjonen fysisk og kan følge tett før samhandling. Echo får begrunnet lokal motivasjon uten oppdiktet rapportkunnskap. Thud kan etter lokal invitasjon ta en faktisk Heart-passasje eller fungerende heis hjem; maskiner og eierskap beholdes. Slutten skiller korrekt mellom Milo med spilleren, ventende og hjemme, og Thuds faktiske hjemreise. En innfanget sliringsfeil er rettet med ekte utstyrstilstand, automatisk trekk ved senere sverdhugg og malt figur i begge gangretninger. Spillet er fortsatt engelsk; modeller, Marin og kvoter er uendret.

Kilde **c65c93afdd7b9fa45fd94f922ff149bc82135a78**, deployment **dpl_7JF5TKNkjJPQJ9gfWSKtacKkHVmA**, READY og promotert; oppslag på delveworn.app bekrefter samme ID. Samlet Journey-regresjon gjennomførte **867 tester, 866 bestått og én reell visningsfeil**: Thuds nye avreiseinvitasjon skjulte hvor seletøyet var montert. Denne ene linjen er rettet uten endrede testforventninger; hele berørte fil består etterpå **8/8**. Dette er ikke en påstått ny samlet 867/867-kjøring. Full TypeScript/lint og produksjonsbygg består. Åtte nye lokale nettlesertilfeller, **20/20 offentlige** tilfeller og **27 identiske historiske verdens-/minnepar** består. Tre ekte AI-forespørsler brukte **3 provider-kall / 0 TTS**, uten reparasjonskall eller omkast; de faktiske svarene er fanget og består **3/3** gratis regresjoner. Ett separat bildekall laget sliret figur. Brukerlagringer er ikke lest eller endret. Se [sluttrapport](audit/living-dungeon-plan-closeout-2026-10-03/RESULTAT.md), [budsjett](audit/living-dungeon-plan-closeout-2026-10-03/BUDGET.md) og [utgivelseskvittering](audit/living-dungeon-plan-closeout-2026-10-03/release.json).

**Gjeldende pakkestatus:** LD02–LD10 og LD12 er tidligere publisert; de påviste LD13-avvikene, valgte LD14-kjeden, LD18-visningene og teknisk LD20 er nå levert. LD15s eksisterende agenda/kamp er kontrollert. Større nye kamptaktikker, to startvarianter (LD16) og ny delstegsavbrytelse (LD17) velges ikke uten konkrete funn som begrunner dem; [beslutningsgrunnlaget](audit/living-dungeon-plan-closeout-2026-10-03/CONDITIONAL_REVIEW.md) forklarer hvorfor. Resten av LD13s romtabell er gjennomgått; eksisterende fungerende mekanikker bygges ikke på nytt.

**Neste konkrete oppgave krever mennesker/utstyr:** Prøv den publiserte åpningen med faktiske førstegangs- og gjenspillere og kontroller fysisk iPhone, mikrofon, hørbar Marin og VoiceOver. LD01/LD11s menneskedeler og LD19 står uutført. Dette kan ikke erstattes av flere simulerte roller eller automatiske tester. Det står ingen obligatoriske tekniske leveranser igjen i denne avgrensede planen. Den eksisterende nattutviklingsautomasjonen er kontrollert PAUSED; ingen ny er opprettet. Ved en senere retting må lesestøtte for de nye lagrede handlingene beholdes; en ukritisk tilbakeføring til gammel motor kan ikke brukes.

Kontrollbevis: `audit/living-dungeon-opening-2026-10-03/RESULTAT.md`, `audit/living-dungeon-clarity-2026-10-03/RESULTAT.md` og `audit/living-dungeon-playback-2026-10-03/`. Arbeidsgrunnlaget før leveransen var repoets `ab57b61`, sist dokumenterte publiserte spillkode `ebc3add`. Begge faktiske utgivelser har egne `release.json`-kvitteringer.

Ingen ny automasjon er opprettet. Den tidligere nattutviklingsautomasjonen er bekreftet PAUSED og er uendret. «Kjør alt. No breaks» autoriserer videre teknisk arbeid mellom leveranser; det er ikke bevis på at menneskelige prøver er gjennomført.

## Det som er levert og skal videreføres

| Område | Dokumentert grunnlag som allerede finnes | Det videre arbeidet gjelder |
| --- | --- | --- |
| Kampanje | Elleve eksisterende rom, forgreninger, korte avslutninger og fortsettelseskopier. | Interesse, rytme og årsaker til å utforske de samme rommene. |
| Fri handling | Engelsk tekst og tale, tolkning av egne ideer, rettelser og direkte utførelse. | Bedre situasjoner, tydeligere utfall og færre rimelige ideer som avvises unødvendig. |
| Fysisk verden | Gange, kontakt, materialbruk, bygging, demontering, kast og brann. | Målrettet bruk av eksisterende muligheter og synlige følger. |
| Personer | Individuelle motiver, avtaler, lån, gave, bytte og konkret overlevering. | Mer avgrenset samtykke og noen få forståelige egne initiativ. |
| Milo | Låst lenke, frigjøring, følge, venting, holding og henting. | Relasjon, egen interesse og bidrag i dramatiske situasjoner. |
| Witness og Echo | Observasjon, fysisk rapportlevering og faktisk mekanisk tilpasning. | Ett håndgripelig mottiltak spilleren kan påvirke. |
| Grensesnitt og tale | Mobilpaneler, rund Tilly-visning, Marin, strømming, avbrudd, kø med opptil fem usendte ideer og avspillingskontroller. | Mindre friksjon og fysisk kontroll av tale og tilgjengelighet. |
| Grafikk | Malte figurer og gjenstander, inkludert 42 nye material- og maskinvarianter i AB. | Kunst til eventuelle nye tilstander og bedre visuell vektlegging. |
| Lagring | Versjonert historikk, arkiv, eksport, fortsettelse og regresjoner. | Trygg innføring av nye regler og målt ytelse ved lange reiser. |

Historiske notater om å implementere disse på nytt er overstyrt. Gjenværende manuelle kontroller er fysisk iPhone, mikrofon, hørbar tale, VoiceOver og spillprøver med mennesker. Tidligere API-problemer skal ikke omtales som en bekreftet nåværende blokkering uten ny kontroll.

## Rammer for alle leveranser

- Spillet, eksemplene, nye forespørsler og spilltester er på engelsk. Arbeidsdokumenter og rapporter kan være norske.
- Nåværende Marin-oppsett, modeller og kvoter beholdes med mindre målinger viser en konkret grunn til endring.
- Råd, inspeksjon, skriving og systemventing endrer ikke verden. En faktisk ventehandling kan bruke en tur; dette må være tydelig forskjellig fra at spilleren tenker.
- Vanlige gyldige handlinger utføres fortsatt direkte. Det innføres ikke en generell ny bekreftelse for at en handling koster én tur.
- AI tolker hensikt og foreslår handlinger. Motoren avgjør faktiske virkninger. Dialog alene skaper ikke gaver, skade, samtykke, vennskap eller åpne ruter.
- NPC-kunnskap må ha en kilde. En rapport til Echo gjør ikke Overseer allvitende. Replikker kan uttrykke tro eller løgn uten å bli registrert som verdenssannhet.
- Alle reelle brukerlagringer bevares. Nye spillregler gjelder en ny uttrykkelig versjon; historiske hendelser får ikke nye konsekvenser i ettertid.
- Ingen generell sanntidsnedtelling, obligatorisk kamp eller usynlig mottilpasning som straffer oppfinnsomhet.

## Leveranseoversikt

Størrelse er relativ: **S** er en avgrenset retting, **M** berører flere sammenhengende deler, **L** må deles i mindre kontrollerbare leveranser. Det er ikke tidsløfter. **Manuell** krever utstyr eller mennesker. **Betinget** betyr at pakken vurderes mot prøveresultatene før den bygges eller rulles bredt ut.

| Pakke | Leveranse | Størrelse | Avhengighet eller beslutningspunkt |
| --- | --- | --- | --- |
| LD01 | Målegrunnlag og menneskelig grunnprøve | S og manuell | Starter først; grunnprøven kan løpe parallelt med tekniske rettinger. |
| LD02 | Riktig kortutfall | M | Eksisterende opptak; ingen nye verdensregler. |
| LD03 | Raskere og tydeligere avspilling | M | LD01 og LD02. |
| LD04 | Teknisk venting og lange reiser | M | Målinger fra LD01; større optimalisering er betinget. |
| LD05 | Samlet inngang og enklere neste handling | M | Bevar alle eksisterende reiser. |
| LD06 | Versjonert prøvevariant og reelle beslutningsgrenser | L | Før alle nye verdensregler. |
| LD07 | Åpningen med Milo og Gary | M | LD06; første prototype begrenses til Watch Room. |
| LD08 | Samarbeid og avgrensede tillatelser | M | LD06; samordnes med LD07. |
| LD09 | Materialvalg og interessante feilutfall | M | LD07 og LD08; utvider bare til Kevin. |
| LD10 | Tilly, oppdagelser og mål ved gjenopptakelse | M | LD02 og første prototype. |
| LD11 | Første beslutningspunkt med spillere | Manuell | LD07–LD10 prøves før større innholdsarbeid. |
| LD12 | Synlig Witness til Echo konsekvens | M | LD11 gir grunn til å utvide. |
| LD13 | Egen identitet og sammenheng i eksisterende rom | L | LD11; leveres romvis med konkret formål. |
| LD14 | Heart valg og personlig avslutning | L | Den relevante årsakskjeden fra LD13 fungerer. |
| LD15 | Taktisk kamp med egne hensikter | M og betinget | LD06–LD08; behov vurderes i LD11. |
| LD16 | To meningsfullt forskjellige nye reiser | M og betinget | En validert åpning og korrekt lagret variant. |
| LD17 | Reell avbrytelse mellom delhandlinger | L og betinget | Dokumentert behov etter raskere avspilling og tydelig kø. |
| LD18 | Visuell gjennomføring av nye virkninger | M fordelt | Følger hver ny mekanisk pakke, ikke en sluttjobb. |
| LD19 | Fysisk mobil, tale og tilgjengelighet | Manuell og rettinger | Prøves tidlig og på endelig kandidat. |
| LD20 | Samlet spillprøve, drift og publisering | M og manuell | Relevante pakker og kontrollmatrise består. |

## Første fase gir tydelige resultater og mindre friksjon

### LD01 Målegrunnlag og grunnprøve

**Arbeid:** Fastsett et lite referansesett med kort samtale, gjenstandsoverlevering, mislykket forsøk, sammensatt bygging, rapport og romskifte. Gjenbruk eksisterende opptak. Mål sending, serverarbeid, mottatt svar, lagring, første synlige konsekvens og når neste handling er tilgjengelig. Skill dette fra spillerens lese- og tenketid. Skill planlagt lydstart fra faktisk hørbar lyd.

Forbered menneskelig prøve av dagens åpning. Registrer build, innstillinger og om LD02–LD05 er med. En deltaker skal ikke måtte kjenne tekniske begreper eller få fasiten fra oss. Ingen inviteres automatisk.

**Ferdig når:** Målingene kan gjentas og viser hva som er nettlesermålt, simulert, beregnet og tidligere opptatt. Baseline med mennesker har egen status og blir aldri erklært ferdig på grunnlag av syntetiske tester. Bruk lokal, begrenset testlogging først; ikke samle rå spillertekst, lyd eller komplette lagringer i analysehendelser.

### LD02 Riktig kortutfall

**Arbeid:** La kortsvaret beskrive autoritativ sluttilstand, viktig kostnad og ny relevant mulighet. Behold faktagrunnlaget og full kronologi i journalen. Fiks særlig at pumpeforsøket kan skjule at heisen allerede har kraft, og at Cinder paw mister forklaringen på sin bruk.

**Ferdig når:** «The lift has water power» vises etter faktisk strømtilførsel, med opplysning om tauet som blir igjen. Den selvnavngitte varmebeskyttelsen beholder navnet og får korrekt funksjon forklart. Tap, planavbrudd og en senere omgjøring overstyrer tidligere suksess. Ingen regel-, tur- eller historikkendring. Tale beholder riktig replikkorden og leser ikke opp «You:» eller rollenavn som var fjernet tidligere.

### LD03 Raskere avspilling uten falske handlinger

**Arbeid:** Gruppér innsamling og korte tilnærminger. Bruk tid på hovedendring, viktig replikk, skade og avbrudd. Behold fysisk kontakt, retning og riktig aktør: åpner Gary døren, skal Gary utføre det. Behold hastighetsvalg, hopp over, redusert bevegelse og tilgjengelig tekst.

**Ferdig når:** De samme opptakene gir identiske verdensutfall og klart mindre rutineventing i faktisk nettleser. Forslag til første ytelsesmål er minst 30 prosent kortere rutineavspilling i de tre lange AB-sekvensene; tallet er et prøvemål og er ikke bevis på bedre forståelse. Resultatet må fortsatt kunne forklares av en spiller. Ingen dobbel effekt ved hopp over, og lyd skal ikke måtte vente på alle gangsekvenser.

### LD04 Kortere teknisk venting

**Arbeid:** Profilér historikkgjenspilling, validering og kontekstbygging før modellvalg endres. Mål representative syntetiske reiser ved 120, 500 og 1000 handlinger, med arkiv og relevante historiske versjoner. Undersøk gjentatt arbeid og unødvendig stor kontekst. Behold relevante avtaler, spillerrettelser og faktiske endringer.

**Ferdig når:** Før- og ettermålinger er sammenlignbare, verdenshasher er identiske, og valideringen ikke er svekket. Ingen ukontrollert klienttilstand behandles som autoritativ for å spare tid. Teknisk checkpoint/cache bygges bare dersom målingen begrunner det, med versjonsbinding og trygg tilbakegang til full kontroll. Rapporter både sentral tendens, langsomme enkelttilfeller og antall målinger; seks tidligere kall er ikke et troverdig mål på en generell 95-persentil.

### LD05 Én hovedinngang og enklere videre handling

**Arbeid:** Gi nye spillere én tydelig hovedreise. Behold gamle reiser under en lesbar oversikt med sted og riktig fortsettelsesvalg. Rett lenketekst som lover Old Lift på en tom lagring, men begynner i Watch Room. Komprimer desktopintroduksjonen og gjentatt måltekst slik at situasjonen kommer tidligere frem.

På mobil prøves et kompakt felt for neste idé som lar spilleren se siste utfall. Tale, skriving og kø må ha forskjellige og forståelige formål. Køen finnes allerede; forbedre synlighet, redigering og pausegrunn. Skill usendt utkast, køet idé, pågående tolkning og utført handling. Ikke send kladder automatisk. Vanlig Enter sender hovedforsøket; Shift+Enter gir ny linje. Køfeltets tastaturvalg må forklares og være konsekvent med den valgte løsningen.

**Ferdig når:** Tom, aktiv, avsluttet og historisk lagring har korrekte innganger. Hovedkontroller og resultat er tilgjengelige på smal mobil, liten desktop, større tekst og med tastatur oppe. Utkast og valgt referanse overlever panelbytte. Køen behandles serielt mot fersk verden og stopper ved avklaring, feil og relevant ny situasjon. Ingen lagringsnøkkel slettes eller slås sammen automatisk.

## Andre fase prøver en sterkere åpning

### LD06 Regler og fakta for en separat prøvevariant

**Arbeid:** Definer egen scenario-/regelversjon og separat lagring før agendaer eller samtykke endres. Fastsett hva som bruker en tur, hva en person kan observere, og når spilleren får reagere. Gjenbruk eksisterende motor fremfor å omskrive alt.

Første agenda får høyst tre tilstander: følger med, varsler ett konkret trekk, gjennomfører eller avbryter trekket. Et varsel må nå spilleren før det kan gjennomføres. Dagens flertrinnsforslag er avgjort før animasjonene; nye agendaer må derfor knyttes til en reell beslutningsgrense. Første variant kan varsle etter en ferdig spillerhandling og pause en usendt kø ved varselet. Neste forsøk blir spillerens respons, uten en generell ekstra godkjenningsboks. Agendaen bruker registrerte regler og tilstander; ingen separat modellforespørsel per NPC per tur.

Definer faste fortellingsfakta og lokal kunnskap: hvor en ledetråd finnes, hva den faktisk betyr, hvem som vet hva, og hva som er personens antakelse. AI kan variere språk og tolke nye ideer, men kan ikke finne opp en ny sann forklaring på mysteriet i hvert svar.

**Ferdig når:** Varsel og trekk kan avbrytes gjennom faktiske handlinger, skjer høyst én gang og gjenspilles identisk. Bundet, beseiret, fraværende eller distrahert person har korrekte begrensninger. Gamle lagringer og avtaler er identiske. Server og klient bruker samme versjonsgren. Fangeoverføring, generell NPC-planlegger og avbrytelse inne i alle flertrinnsforslag er utenfor denne pakken.

### LD07 Milo og Gary i første rom

**Arbeid:** Gi Milo ett initiativ, én personlig interesse og en anledning til å bidra. Inspektørbløffen er et forslag til startpremiss: “The inspector. Finally. Please look disappointed.” Den skal kunne avvises eller ignoreres. Gary får én lokal agenda om nøkkel og post, og viser hva han har tenkt å gjøre.

Åpningen skal raskt gi et mål og et ubesvart spørsmål uten lange bakgrunnstekster. Humoren kommer fra personer og motstridende interesser. Tilly eller dialogmanuset skal ikke kreve en bestemt replikk for fremdrift.

**Ferdig når:** Samtale, list, praktisk løsning og kamp/omgåelse er meningsfulle forsøk. Minst tre forskjellige forløp når videre med forskjellige registrerte hendelser. Spilleren kan prøve en idé utenfor våre eksempler. Milo får ikke automatisk en ny evne eller et tredje permanent følgemedlem. Gjenbesøk gjentar ikke førstegangsscenen som om redningen aldri fant sted. Senere personøyeblikk håndterer at Milo venter, er sendt hjem eller ikke er i følget; ingen scene flytter ham tilbake for å levere en replikk. Nødvendig fremdriftsinformasjon må ha en annen faktisk kilde.

### LD08 Samarbeid med grenser

**Arbeid:** Skill holdning, tillatelse til en gjenstand, passasje og en tjeneste. Begynn med Gary og den konkrete Kevin-situasjonen. Gjenbruk lån, gave, bytte, ettergivelse og overlevering som allerede finnes. Fysisk mulighet, motstand og frivillig tillatelse er forskjellige forhold; en distrahert eller bundet person har ikke dermed samtykket.

**Ferdig når:** Vennskap gir ikke automatisk eiendomsoverføring eller enhver tjeneste. Avtaler sier hva som gjelder og når vilkåret er oppfylt, brutt eller ettergitt. Et avslag skaper ingen avtale. Minst én fredelig løsning uten ny gjeld finnes. Spilleren kan fortsatt stjele, lure eller bruke makt med korrekte registrerte følger. Historiske løfter strammes ikke inn. Dette er en ny regelmodell i liten skala, ikke bare tekstjustering.

### LD09 Ett materialvalg og to nye feilutfall

**Arbeid:** La én eksisterende komponent hos Kevin ha to forståelige bruksområder. Bruk eksisterende rampe, støtte eller skjerm slik at begge nytteverdier kan vises i prototypen. Spilleren kan finne en erstatning, forhandle eller bygge noe som oppfyller begge behov. Demontering og flytting bevarer faktiske materialer og konsekvenser.

Velg to konkrete risikoforsøk fra åpningen der feil endrer situasjonen og gjør neste valg interessant. Eksempel: Gary sikrer nøkkelen, men endrer samtidig hva han bevokter. En teknisk feil eller ugyldig AI-tolkning skal aldri forveksles med et mislykket spillforsøk.

**Ferdig når:** Samme del kan ikke være i to konstruksjoner samtidig. Gevinst og kostnad er synlig før et viktig valg. Ingen skjult fasitgjenstand eller gratis identisk reserve gjør valget meningsløst. Feil gir et forståelig nytt beslutningspunkt uten uvarslet tap eller en utilsiktet blindvei. Å lykkes forblir bedre enn å fremprovosere feil for gratis fordeler.

### LD10 Tilly og oppdagelser

**Arbeid:** Gi Tilly korte, faktabundne reaksjoner på betydelige ideer, konsekvenser og ombestemmelse. Bruk eksisterende minner og rettelser. Ikke legg til en ekstra AI-forespørsel for hver reaksjon. Bevar rolige partier og mulighet for tekst uten tale. Registrer hvilke hendelser som utløser et initiativ, når tilbudet er brukt og når det er avslått; inventaråpning og gjentatte forsøk skal ikke gi samme råd om igjen.

Del informasjon i synlig situasjon, inspeksjon og frivillig hjelp. Spilleren får materialeegenskaper og forståelige farer uten alltid å få hele oppskriften. Tilly svarer ærlig når hjelp etterspørres. Et registrert mål ved gjenopptakelse er spillerens valgte mål; en AI-antakelse skal merkes og kunne rettes.

**Ferdig når:** En overraskende kreativ løsning blir gjenkjent uten at Tilly tilskriver spilleren en hensikt de ikke hadde. Råd handler ikke av seg selv. Hun husker relevante rettelser senere og vet hva hun ikke vet. En gjenopptatt reise viser aktuelt sted, viktig siste hendelse og spillerens mål uten å røpe ukjente rom. Én tidlig ledetråd har en bestemt senere etterprøvbar betydning; hvis gjenstanden går tapt, må en allerede begrunnet alternativ kilde finnes eller kunnskapen faktisk være tapt.

### LD11 Beslutningspunkt etter den korte prototypen

**Arbeid:** Prøv Watch Room og overgangen til Kevin før mer dramatikk bygges gjennom hele kampanjen. Fordel omtrent fem førstegangsspillere og noen erfarne mellom baseline og prototype. Deltakere som har sett løsningen er ikke lenger førstegangsspillere; bruk noen som bare ser én variant. Ti til femten minutter er et designmål, ikke etablert spilletid.

Noter egen idé, forventet resultat, faktisk forståelse, ombestemmelse, hva de vil oppnå, og om de selv ønsker å fortsette. Still nøytrale spørsmål etterpå: “What changed because of your idea?” og “What would you try next?” Avslutning fordi livet avbryter skal ikke automatisk kodes som kjedsomhet.

**Beslutning:** Utvid når det finnes konkrete observasjoner av egne løsninger, forståtte følger og selvvalgt videre interesse, uten samme alvorlige forvirring hos flere. Omarbeid dersom de primært leter etter fasitsetningen, opplever Gary som vilkårlig eller ikke kan forklare gevinsten. Små utvalg gir designinnsikt, ikke konverteringsprosent eller markedsbevis.

**Oppdatert etter brukerens bestilling om spillerroller:** Uavhengige AI-roller som velger fra synlig spillflate brukes nå som konkret utviklingsgrunnlag. De kan begrunne en avgrenset LD12–LD14-leveranse, men egne ideer, forståelse og interesse fra disse rollene merkes som simulert vurdering. Menneskedelen av LD11 står separat uutført og kan ikke brukes som bevis for faktisk spilleglede eller marked. Funn som stopper rimelige ideer rettes før utvidelse.

## Tredje fase lar egne valg prege resten av reisen

### LD12 Ett fysisk mottiltak hos Echo

**Arbeid:** La én faktisk levert rapporttype utløse ett synlig, materiellbasert mottiltak. Første kandidat er et begrenset vern mot ild. Forklar hvor gjenstanden kom fra; ikke skap uendelige vernemidler ved reload eller gjentatt besøk. Witness beholder fysisk rapportvei, observasjon og lokale interesser.

**Ferdig når:** Stoppet eller ennå ikke levert rapport gir ikke tiltaket. Gjentatt levering oppretter ikke duplikater. Spilleren kan undersøke og påvirke tiltaket på minst to forskjellige måter. Et synlig vern legges ikke oppå en skjult ekstra straff for samme årsak uten en uttrykkelig regel. Kontroll med levert, stoppet og blandet rapporthistorikk viser hva Echo faktisk vet. Navn og rolle følger eksisterende figurer.

### LD13 Gi de eksisterende rommene ulike oppgaver

Denne pakken leveres i små deler. Tabellen er en foreslått retning, ikke nye ferdig implementerte historier. Hver del må spesifisere en faktisk beslutning og konsekvens før kode skrives.

| Rom | Videre anbefalt rolle | Kontrollerbar forskjell |
| --- | --- | --- |
| Watch Room | Redning, relasjon og Garys kontrollbehov. | Spillerens fremgangsmåte endrer en konkret avtale eller situasjon videre. |
| Kevin’s Stores | Samarbeid og et ressursvalg. | Kevin får eller mangler faktisk hjelp; delen har ett fysisk brukssted. |
| Supply Alcove | Valgfri oppdagelse og forberedelse. | En funnet egenskap åpner en mulighet; rommet blir ikke obligatorisk materialplukking. |
| Listening Archive | Kunnskap, registrering og hvem som får vite hva. | Spilleren kan påvirke faktisk rapportinnhold og levering gjennom eksisterende regler. |
| Echo’s Threshold | Dungeon svarer på tidligere fremgangsmåte. | Et synlig mottiltak skaper et nytt problem og en ny mulighet. |
| Flooded Works | Sammenheng mellom flere mekanismer. | En endring i vannverket har synlig fysisk virkning senere. Ingen påstand om stigende fare uten implementert utvikling. |
| Beast Pens | Thuds frihet og egen interesse. | Hjelp gir konkret samarbeid, ikke automatisk lydighet eller eierskifte. |
| Old Lift | Samle følgene av valgt vei og velge videre mål. | Strøm, manuell drift, opptatte materialer og Milos arbeid gir riktige muligheter. |
| Broken Foundry | Skape en egen løsning av endelige deler. | Funksjon følger materialer og konstruksjon, ikke et påkrevd navn. |
| Overseer’s Office | Forhandle om kontroll og uenighet om stedet. | Tilgang bygger på en faktisk avtale, gjenstand eller handling. |
| Dungeon Heart | Handle på det spilleren nå vet og vil. | Én stor årsakskjede gir synlig følge og en sann avslutning. |

**Arbeid:** Vurder først kunnskapskjeden Archive/Echo, deretter Works/Pens/Lift, og til slutt Foundry/Office frem mot LD14. Flere av tabellens mekanismer finnes allerede. Dokumenter ett faktisk avvik fra målbildet før en romgruppe blir en utviklingsleveranse; «ingen endring nødvendig» er et gyldig resultat. LD14 trenger bare den valgte årsakskjeden, ikke en ombygging av alle rom. Varier mønsteret mellom press, ro, oppdagelse og handling. Hold begge eksisterende grener fullverdige og korte avslutninger legitime. Plant og betal tilbake én ledetråd; ikke bygg et stort mysterium som mangler løsning.

**Ferdig når:** Hver endret romgruppe gir en egen grunn til å bry seg og en merkbar følge av et valg. Retur viser det som faktisk skjedde. Spilleren kan gå videre med lav helse og brukt utstyr der reglene tillater det, uten et plutselig krav om å besøke begge grener. Ingen kunstig fylltid for å nå et minuttsmål.

### LD14 Heart med faktisk ettervirkning

**Arbeid:** Knytt ett Heart-valg til én kjent persons interesse og ett eksisterende system. Skriv først årsakskjeden og hvordan spilleren kan forstå den. Dagens governor styrer ikke automatisk heiskraft eller kjøling; en slik kobling er nytt design og krever ny versjon. Velg én begrunnet sammenheng, ikke en full simulering av dungeonens økonomi.

La en fysisk alternativ løsning bevare noe som ellers ville gå tapt. Vis et kort sluttøyeblikk fra en kjent person eller et kjent sted, før den detaljerte journalen. Skille synlig mellom hva spilleren oppnådde, lot stå og ikke vet.

**Ferdig når:** Før valget kan spilleren undersøke hvem og hva som påvirkes. Romtilstand, ruter, dialog og epilog er enige. Reversibel stans kan omgjøres; permanent ødeleggelse kan ikke. Åpne rømningsveier frigjør ikke automatisk lenkede personer. Avreise, Milo som venter, kort slutt og et fortsatt operativt Heart gir konsistente avslutninger. Ingen utilsiktet stenging av eneste gjenværende utvei.

## Fjerde fase gir dybde når prøvene begrunner den

### LD15 Kamp om noe annet enn helse

**Arbeid:** Gjenbruk agendaene fra LD06 til ett varslet trekk i kamp, først hos Gary. Han prøver å sikre noe eller kontrollere et område. Spilleren kan svare med våpen, samtale, plassering eller gjenstand. Definer forholdet til eksisterende gjengjeldelse slik at fienden ikke uventet får to fulle angrep samme tur.

**Ferdig når:** Forsvar, avvæpning, barriere og retrett beholder faktisk verdi. En kreativ, trygg kampstrategi kan lykkes uten usynlig kompensasjon hos fienden. Tap og skader forklares. Fredelig fullføring er fortsatt mulig. Flere fiendetrekk bygges først hvis dette gir mer interessant kamp; større helseverdier, ferdighetstre og obligatoriske kamper er ikke del av pakken.

### LD16 To kuraterte startvarianter

**Arbeid:** Varier én betydningsfull forutsetning i en fungerende åpning, eksempelvis nøkkelens faktiske plass eller Garys konkrete bekymring. Lag først to testede varianter og lagre variant-ID og startfakta. Vis spor som gjør forskjellen forståelig. Behold lærbare regler.

**Ferdig når:** Variantene fører til ulik vurdering og minst flere mulige fremgangsmåter. Reload bytter ikke variant. Senere minner og avslutninger bruker riktig opphav. Gjenspillere kan beskrive hvorfor de endret plan. Ingen generell prosedyregenerering eller skjult vanskelighetsjustering.

### LD17 Avbrytbar utførelse mellom delsteg

**Beslutning først:** Undersøk om spillere etter LD03 og LD05 fortsatt forsøker å stoppe en handling som allerede er utført. Raskere avspilling og riktig ordvalg kan løse deler av problemet. Denne pakken startes bare ved et konkret gjenværende behov.

**Mulig arbeid:** Del nye lange planer ved uttrykkelige beslutningspunkter, med delvis gjennomføring, én lagret tilstand per utført del og validering av resten mot den nye verdenen. Varslet fare eller spillerens stopp skal kunne hindre neste uutførte steg. Ikke gå tilbake og oppheve et allerede utført steg.

**Ferdig når:** Avbrudd, reload, nettbrudd, sen respons, kø og annen fane kan ikke gi dobbeltbruk, tapte handlinger eller usynlig fullføring. Allerede utførte deler står i journalen; resten står som ikke utført. Spilleren får ingen generell serie med «bekreft én tur». Historiske flertrinnsforslag beholder gammel gjenspilling. Dette er en egen motor- og lagringsleveranse, ikke en animasjonsretting.

### LD18 Grafikk og rommets uttrykk følger reglene

**Arbeid:** Lag en liten tilstandsmatrise for hver endret rekvisitt og figur før ny kunst produseres. Gjenbruk den malte Delveworn-stilen, originale figuridentiteter, proporsjoner og portretter. Vis hensikt med blikk, kropp, gange og gjenstandshåndtering der dette faktisk stemmer med handlingen. Tillys bevegelse må støtte lesbarhet og redusert bevegelse.

**Ferdig når:** Rom, inspeksjon og overføring bruker samme identitet og riktig tilstand. Åpent, stengt, demontert, skadet, tent og slukket er lesbart der tilstanden finnes. Viktige ting har brukbar plassering, riktig vegg-/gulvkontakt og tilstrekkelige trykkflater. Nye gjenstander har ferdig kunst før offentlig innholdsutgivelse. Ingen ny generell grafikkrunde for ABs allerede ferdige materiale uten et påvist problem.

## Kontroller som følger hele planen

### LD19 Fysisk mobil og tale

**Arbeid:** Bruk en separat øvingsreise på fysisk iPhone. Noter enhet, iOS, nettleser, forbindelse og build. Prøv stående og liggende, tastatur, Safari-verktøylinjer, stor tekst, skjermlås, bakgrunn/forgrunn og nettbrudd. Prøv VoiceOver og redusert bevegelse. Ta utgangspunkt i [eksisterende manuell prøveplan](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/audit/living-dungeon-completion-2026-09-29/MANUELL_PROVEPLAN.md).

Lytt til faktisk første ord, setningsrekkefølge, pauser, volum og avbrudd. Kontroller at Tilly begynner på riktig tidspunkt i forhold til rommet, uten at en gammel replikk kommer inn i et nytt svar. Avspilling på nytt må ikke utføre handlingen en gang til. Engelsk spill prøves også på telefon med norsk systemspråk.

**Ferdig når:** Testene er faktisk utført og konkrete funn er rettet eller klart avgrenset. Simulator og planlagt lydstart teller ikke som fysisk eller akustisk kontroll. Mikrofontillatelse og skjermleserfokus er forståelige, og tekstalternativ fungerer uten lyd. Ingen private stemmeopptak trengs som standard.

### LD20 Samlet spillprøve og publisering

**Arbeid:** Test korte og lange sammenhengende forløp med både vellykkede og mislykkede kast, sosial metode, bygging, kamp/omgåelse, ombestemmelse og retur. Følg samme faktiske deler, avtaler og rapporter gjennom reisen. Registrer menneskers spilletid, stoppårsaker og interesse separat fra automatisert gjennomføring.

Prøv ytelse og feilbehandling med kontrollerte syntetiske reiser før nye AI-kall. Mål relevant samtidig belastning innen eksisterende kvoter først med simulerte providere. En faktisk kapasitetsgrense krever egen avgrenset driftsmåling; verken noen få vellykkede kall eller et gammelt API-brudd etablerer grensen. Innfør ingen ny analyseplattform, abonnement eller betalingsendring som del av dette.

**Statuser og ferdigkriterier:** Skill mellom teknisk kandidat, gjennomførte nødvendige menneske-/enhetskontroller og ferdig utgivelse. Teknisk kandidat betyr at relevant kontrollmatrise består og kildeversjon er dokumentert. Manuelle prøver har egne faktiske resultater eller står uutført. En avgrenset presentasjonsretting kan publiseres med presis avgrensning; dette ferdigmelder ikke LD11, LD19 eller den samlede spillopplevelsen. Etter brukerens bestilling kan simulerte spillerroller begrunne avgrenset videre design; rapporten må vise hvilke konkrete funn som begrunner endringen. Dette ferdigmelder ikke menneskedelen av LD11.

Publiseringsklar leveranse oppfyller sine avhengigheter og relevante tekniske og manuelle krav. Produksjonskontroll bruker egne syntetiske reiser, og deployment registreres. Tilbakeføring beholder lesestøtte for nye lagrede hendelser; en rollback må aldri gjøre en ny reise uleselig. Kandidaten kan da promoteres under eksisterende publiseringsfullmakt. Hele LD20 er ferdig først når også den valgte samlede spillprøven er gjennomført.

## Felles kontrollmatrise

Kjør relevante kontroller for endringen og den nødvendige historikkbeskyttelsen. Ikke gjenta hele testbasen etter rene dokumentendringer, eller bruk antall tester som mål på spilleglede.

| Tema | Minste relevante kontroll |
| --- | --- |
| Egen idé | Flere vesentlig ulike metoder, én uforutsett formulering og én løsning som omgår et planlagt steg. Vurder måloppnåelse, ikke bare gyldig datastruktur. |
| Delvis feil | Feil tidlig og sent i sekvensen; utførte deler beholdes, resten forklares som ikke utført. Teknisk avslag koster ingen tur. |
| Agenda | Varsel → spillerrespons → gjennomføring/avbrudd; ingen handling fra en person som ikke kan utføre den; usendt kø løper ikke forbi varselet. |
| Eiendom | Lån → endret vilkår → gave eller retur → avslutning; bare den aktuelle gjenstanden og plikten endres. |
| Materialer | Bygg → plasser → bruk → løsne → gjenbruk → skade; ingen duplisering gjennom reload eller romskifte. |
| Milo | Hent/hold/følg/vent → ombestem → romskifte → retur; ingen skjult teleportering eller dobbeltoppgave. |
| Kunnskap | Observert/ikke observert, levert/stoppet rapport, faktisk dokument kontra påstand. Andre personer arver ikke automatisk kunnskapen. |
| Resultat | Sluttilstand, korttekst, tale, rom og journal er enige. Kronologisk dialog bevares. |
| Lagring | Historisk replay, eksport/import, arkiv, kildekopi, opptatt lagring, annen fane, dobbeltklikk og sen respons. |
| Mobil | 320–430 px bredde, liggende telefon, liten desktop, større tekst, tastatur og fysisk iPhone når kontrollen krever det. |
| Drift | Nettbrudd, timeout, kvotesvar og avbrudd bevarer utkast og gjeldende verden; ingen ukontrollert automatisk gjenforsøk. |

## Prøvebudsjett og dokumentasjon

**Avgrenset LD06–LD10-prøve, budsjettert før kall 3. oktober:** maksimalt tre primærforespørsler / seks provider-kall inkludert automatisk reparasjon, null TTS. Én syntetisk v16-reise: spørsmål om den frivillige inspektørbløffen, ombestemmelse til eksplisitt nøkkellån/redning/retur/avreise, og konkret overlevering av Kevins nøkkel uten et nytt løfte. Formålet er å kontrollere at versjonsavhengige instruksjoner tolkes riktig i to sammenhengende rom. Ingen produksjonslagring brukes, og det gjøres ikke nye forsøk bare for å få et ønsket svar. Faktisk forbruk: **3 primærforespørsler / 3 provider-kall / 0 TTS** på kontrollert kandidat `8a92a1d`. Alle tre besto uten automatisk reparasjon. Spørsmålet ga bare dialog, ombestemmelsen gjennomførte den uttrykkelig ønskede redningen med nøkkelretur og avreise, og Kevin overleverte sin nøkkel uten oppdiktet ny gjeld. Svarene er arkivert som gratis regresjonsfixture; ingen flere betalte forsøk er nødvendig for denne leveransen.

Planarbeidet og første gjenspilling av LD02 bruker null betalte kall. Ved senere implementering føres et nytt begrunnet budsjett før den relevante prøven. Et foreslått første tak for en avgrenset ny AI-pakke er tre primærforespørsler og seks provider-kall inkludert interne reparasjoner. Det er et tak, ikke et forbruksmål. Et større sammenhengende forløp trenger et eget dokumentert behov og budsjett; gamle AB-prøver gir ikke en ny ubegrenset kvote.

Reelle taletester budsjetteres separat. Modeller, Marin og eksisterende kvoter endres ikke for å få en test til å bestå. Fang nødvendige svar fra syntetiske reiser til gratis regresjon. Ingen betalt løkke kjøres bare for å få et heldig svar.

Etter hver leveranse oppdateres øverst i denne planen: faktisk status, berørte pakker, kode/deployment, kontrollbevis, AI-/provider-/TTS-forbruk, gjenværende manuelle kontroller og neste konkrete oppgave. En påvist ny feil legges ved den eksisterende pakken den tilhører; større nye ideer parkeres til prioritering i stedet for å utvide arbeidet umerkelig.

## Hva som ikke inngår nå

Nye rom utover de elleve, byhub, fraksjonssystem, generell NPC-simulering, prosedyregenerering, full væskefysikk, et tredje permanent følgemedlem, nytt nivå-/loot-system, norsk språkstøtte og bytte av stemmeleverandør er ikke del av denne planen. Fangeoverføring og stor kampomlegging er heller ikke nødvendige for den første prøven.

Dette hindrer ikke at en god spilleridé støttes gjennom eksisterende regler. Nye generelle handlinger prioriteres når gjentatte rimelige forsøk avslører samme konkrete begrensning. Hver slik utvidelse må beskrive hvilken faktisk frihet den gir og hvilken pakke den erstatter eller forbedrer.

## Når planen er gjennomført

De valgte arbeidspakkene er levert med bevis, og alle betingede pakker er enten gjennomført eller utgår med begrunnelse. En omarbeidet pakke må ha sin erstatning og gjenværende arbeid registrert; den teller ikke som ferdig bare fordi beskrivelsen er endret. Menneskelig spilleglede og fysisk tilgjengelighet kan ikke ferdigmeldes gjennom kodetester. Hvis disse er de eneste restene, rapporteres det presist og videre automatisk innholdsutvidelse stoppes.

Sluttrapporten skal forklare hva spilleren nå kan oppleve som var svakere før: en egen idé, noe å bry seg om, et forståelig valg og en synlig følge. Antall rom, gjenstander eller kodeendringer er ikke sluttkriteriet.

## Kilder og videre lesing

- [Siste vurdering med konkrete funn og kodebelegg](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/LIVING_DUNGEON_SPILLEGLEDE_2026-10-03.md).
- [Kampanjeplan og siste publiserte leveranser](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/LIVING_DUNGEON_VEIEN_VIDERE_2026-09-29.md:556). Senere leveransestatus overstyrer innledende historiske planer.
- [Tidligere gjennomgang og avsluttede feilpakker](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/LIVING_DUNGEON_ARBEIDSPLAN_2026-09-23.md:536).
- [Malte gjenstander og maskintilstander](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/LIVING_DUNGEON_GRAFIKK_2026-10-02.md).
- [Kortutfall](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/outcome-summary.ts), [talens prioritering](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/voice-copy.ts), [utførelse og kø](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/client.tsx:225).
- [Versjoner og gjenspilling](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/engine.ts:562), [samtykke og motiver](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/npc-motives.ts), [Heart-regler](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/heart-rules.ts).
- [Innfangede kreative AI-forsøk](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/tests/fixtures/creative-materials-live.json), [den forberedte innledningen til prøven](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/tests/fixtures/creative-journey.ts).

## Leveranselogg

**3. oktober 2026:** Planen er opprettet på brukerens bestilling. LD01–LD20 er ikke implementert som del av planarbeidet. Tidligere ferdige funksjoner, nye designhypoteser, betingede utvidelser og manuelle kontroller er skilt. Ingen spillkode, brukerlagringer, API-oppsett eller automasjoner er endret.

**3. oktober 2026, implementering etter «Kjør alt. No breaks»:** LD02–LD05 publisert fra `3f64e3c`; deretter valgfri LD06–LD10 fra `8a92a1d`. Begge har bygg- og offentlig nettleserbevis, og prototypen har en avgrenset, vellykket AI-prøve. Historiske lagringer er kontrollert uten å lese eller endre brukerens faktiske lagringer. Modeller, Marin og kvoter er beholdt. Dette historiske beslutningspunktet er senere oppdatert av brukerens bestilling om simulerte spillerroller; se gjeldende status øverst. Hele planen er fortsatt ikke erklært ferdig. Se siste resultatrapport for tester, feilrettinger og den konkrete manuelle restlisten.


## LD12 konkret utforming etter spillerprøvene

Denne avgrensede leveransen er nå publisert; detaljene og kontrollbeviset står øverst. Den erstatter de skjulte ildrapportfordelene hos Echo i nye uttrykkelig versjonerte prøveforløp med én fysisk vannreserve. Krukken finnes på forhånd; faktisk levert ildrapport er kilden til forberedelsen. Echo skal bevege seg til krukken, bruke begrenset vann ved faktisk rekkevidde, og spilleren kan flytte, bruke, ødelegge, forhandle om eller lokke ham vekk fra den. Ingen ekstra straff legges oppå gammel røyk-/treff-/antennelsesimmunitet. Gamle lagringer beholder gamle regler. Bruk eksisterende malt krukkegrafikk. LD12 er levert. Milo-bidrag og tydeligere eget Echo-motiv følger fortsatt i LD13.

## LD13 avgrenset Milo-leveranse etter faktisk spillerprøve

Opptak 2 ba uttrykkelig Milo støtte plankene under reparasjon. AI ga bare vanlig fit-repair, men hevdet at Milo bidro. Gratis gjenspilling viser ingen Milo-oppgave/bevegelse og avstand 14,88 → 47,47 gulvenheter. Opptak 10 ba om lukking av kanal mens Milo holdes ved siden av spilleren. Kun lukking ble foreslått; avstanden økte 18,05 → 32,80. Dette er konkrete sammenhengsbrudd, ikke bare manglende pynt.

Leveransen skal bevare eksplisitte hjelpe-/følgeinstrukser i nye tolkninger og vise fysisk samarbeid. Ordinær help/follow finnes allerede, men follow + close bruker to turer og dagens avspilling lar Milo komme etter stengingen. Begge forhold må vises korrekt; gamle registrerte handlinger skal ikke skrives om. Reparasjon trenger et eksplisitt nytt, frivillig samarbeidstilfelle med validert del/verktøy, begge aktørers ruter og faktisk bidrag før ferdigmelding. Gammel hold er ingen snarvei: ødelagte porter avvises, og bruk av delen avbryter holdingen. Soloarbeid og alternative løsninger skal forbli mulige.

Kontroller fanget forespørsel, fraværende/lenket/beseiret/blokkert Milo, opptatt oppgave, allerede aktivt følge, korrekt tur-/rapportutvikling, reload/arkiv/historikk samt synlig rekkefølge på desktop/mobil. Feilaktig utelatt sliring av sverd i opptak 9 er et separat senere avvik; fredelig replikk alene skal ikke påstå at sverdet er sliret. Ingen betalte kall er brukt i denne LD13-avklaringen.
