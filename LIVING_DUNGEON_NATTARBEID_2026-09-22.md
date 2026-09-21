# Living Dungeon – nattarbeid 22. september 2026

Brukeren har gitt fullmakt til å utvikle, teste og publisere gjennom åtte timer mens han sover. Arbeidsvindu: 00:35–08:35 Europe/Oslo, 22. september 2026 (22:35–06:35 UTC). Ingen nye utviklingsoppgaver etter sluttiden.

## Fortsett her

Første leveranse pågår: ekte AI-basert refleksjon over faktisk gjennomført redning; spilleren bekrefter eller retter prinsipp og omfang; neste rom kan be Rook lage en ny AI-plan med de faktiske erfaringene og rettelsene. Bruk eksisterende journalførte teach/correct-kommandoer, så gamle lagringer bevares. Ikke presenter deterministisk gjenbruk som et nytt AI-svar.

Repo: denne mappen. Frontend: frontend/. Branch codex/mind-beneath. Startpunkt 4fbf004 (kode e52d43c), allerede publisert på delveworn.app.

## Prioritering

1. To sammenhengende rom med faktisk AI-oppfølging: observerte hendelser, uttalt tolkning, bekreftelse/rettelse og senere plan. Bevar skillet mellom Rooks private kunnskap og dungeonens leverte rapporter. Test falske minner, utdaterte svar, feil og endrede regler.
2. Versjonert kort ekspedisjon på omkring seks rom, med tidlig rapportering og synlig årsak til Echo-forsvar. Historiske journaler og gamle romindekser må fortsette å spille av riktig. Se LIVING_DUNGEON_VIDEREUTVIKLING_2026-09-21.md.
3. Mobil og forståelighet: tydelig valgt figur, nærportretter, læring og inspeksjon i forskjellige seksjoner, tydelig handlingskostnad, færre generiske vitner og opplæringssteg med konkrete mål.
4. Balanse og robusthet: forskjellige strategier må gi meningsfulle konsekvenser. Forbedre AI-planenes bruk av HIDE (unødvendig målretting mot cover gav tidligere fire ekstra turer og skade).
5. Kontroller helheten, oppdater arbeidsdokumentene, publiser ferdige leveranser og avslutt med ærlig rapport.

## Autorisasjon og grenser

- Publisering på delveworn.app og reelle AI-tester i egne øvingsrunder er autorisert.
- Brukerens produksjonsekspedisjon må ikke endres i tester. Den står etter Milo-redningen, rom 1, tur 13, helse 40 og energi 14.
- sources/ er skrivebeskyttet referansemateriale.
- Ingen meldinger til andre, konkurranseinnsending, nye abonnementer eller pengeoverføringer.
- Ikke bruk underagenter uten eksplisitt tillatelse.
- Eksterne spillertester er ikke utført. Automatiske kontroller kan ikke bevise at nye spillere forstår spillet.

## Testing og publisering

Fra frontend/: npm test, npx tsc --noEmit, eslint på endrede filer. Relevante Playwright-tester: mind-decisions, living-dungeon, mind-tutorial, mind-room-preview og controls. Kjør ikke parallelle frontend-endringer under lang ekspedisjonstest (Fast Refresh kan nullstille uferdige planer).

Fra repo-roten: npx --yes vercel@59.23.2 deploy --prod --yes --scope crypto-mickle. Verifiser Ready, alias og den publiserte funksjonen. Kode-commit før publisering; dokumenter kontrollbevis etterpå.

## Fremdrift

- 00:35: Nattarbeid startet. Heartbeat opprettet hvert 20. minutt: living-dungeon-nattutvikling-til-08-35. Maskinen må være på og Codex åpen.
- Arkitektur gjennomgått: AI får nåværende rom og ferdiglagrede regler, men mangler faktiske hendelser og korreksjonshistorikk. Refleksjon kan bygges uten endring av lagringsformat ved å bruke eksisterende teach/correct-journal.

Oppdater denne seksjonen med endrede filer, tester, publisering og neste konkrete steg ved hver leveranse. Første kjøring etter 08:35 skal bare avslutte/rapportere og sette automasjonen PAUSED.

### Leveranse 1 – AI-basert oppfølging (under kontroll)

- Ny privateExperience-projeksjon fra faktiske journalhendelser, bekreftede regler og rettelser. Handling og motiv skilles tydelig. Maks 18 relevante handlinger, seks rettelser og tre bevis per regel.
- Ny reflect-forespørsel gir et forslag til prinsipp/omfang uten å endre tilstand eller utføre handlinger. Spilleren kan bytte begge før bekreftelse; eksisterende teach/correct-journal lagrer bare det bekreftede valget.
- Neste rom har en faktisk AI-forespørsel som bruker erfaringene og gjeldende regler. AI-forklaringen vises ved den konkrete planen. Forberedt gjenbruk forblir tilgjengelig og omtales separat.
- AI får en presisering om at HIDE uten mål skjer der spilleren står; cover som mål er en ekstra forflytning.
- 422 enhetstester bestått, typekontroll og lint bestått. Ny læringsflyt og utdaterte/feilende svar bestått på PC, Android og liten iPhone. Eksisterende redningsvalg bestått på begge mobiltypene. Full desktop-ekspedisjon/tutorial kjører nå.
- Produksjonssjekk skrevet: frontend/scripts/check-companion-production.ts. Den bruker bare en egen runde i minnet, tester ekte refleksjon, bekreftelse/rettelse, nytt rom og faktisk gjennomføring mot forhåndsberegningen. Kjøres etter publisering.
- Viktig produktbegrensning: endret omfang trenger ikke gi en annen rute når begge rom inneholder en uskyldig i fare. Neste scenarioversjon bør gi en situasjon der avgrensningen faktisk endrer avveiningen. Ikke påstå at enhver rettelse allerede gir en annen taktikk.

### Neste store leveranse – kort ekspedisjon

Vurder eksplisitt scenario-ID `first-expedition-v1` i nye Run/SaveEnvelope, med fravær av feltet som historisk 12-romskapittel. Bevar gamle checksum/digest når feltet mangler, og valider scenario-ID ved restore. En versjonert scenario-tabell kan styre familie, mål, rapportstart, tilpasning, deadline og Rook-hendelser. Dermed slipper gamle journaler å få endrede romnumre. Hvis dette ikke kan gjøres sikkert, frys v6-motoren og migrer med eksisterende mønster.

Faste indekser å erstatte for det nye scenariet: world.ts (kapittel <12, scribe >=4, adapt >=6, deadlines 8/9), engine.ts (rapport ved descend >=4, misforståelse 2, valg 8/9, tjenester >=4), client.tsx (AI director >=11, progresjon, rapporttekst), identiteter og tutorial-fixtures. Test både historisk replay og ny seksromsrunde, inkludert minst to uavhengige kilder før forsvar bygges.

Automasjonen beholder hard slutttid 08:35. Fra 08:15 skal neste kjøring avslutte kontrollen, rapportere og sette automasjonen PAUSED. Et forsøk på å legge en ekstra rapporteringskjøring etter sluttiden ble avvist av automatisk godkjenningskontroll; ingen slik utvidelse er satt opp.

- Midlertidig `caffeinate -i` kjører med automatisk utløp ved 08:35 for å hindre vanlig inaktivitetssøvn. Det endrer ingen varige strøminnstillinger; lukket lokk og avsluttet app kan fortsatt stoppe arbeidet.
- Visuell kontroll viser at PC/mobil fortsatt har lange beslutningskolonner. Neste UI-arbeid bør samle aktuell plan og bekreftelse nær rommet, og flytte eldre læring til en utvidbar del. Ikke fjern muligheten til å rette en regel før en plan godkjennes.

### Leveranse 1 ferdig publisert – ca. 00:58

Kodecommits 329f11e og 1760e8a. Produksjon Ready på delveworn.app, deployment dpl_7fA5uDLDzeXNYsHsBu9E7it8FJ4w. Hele ekspedisjonen/tutorial og 422 enhetstester bestått. Ekte AI-refleksjon og neste-rom-plan bestått: Kevin fri etter 12 turer, helse 40, energi 18; replay og forhåndsvisning stemmer. Brukerens produksjonsekspedisjon er uendret.

Detaljer og begrensninger: audit/living-dungeon-2026-09-22/companion/verification.md. Start nå på den eksplisitt versjonerte seksromsekspedisjonen og komprimer aktuell beslutningsflyt. Ikke gjenta ferdige tester uten nye endringer eller konkrete grunner.
