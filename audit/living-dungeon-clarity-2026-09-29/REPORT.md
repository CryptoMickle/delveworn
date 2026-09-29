# Living Dungeon – tydelig romtekst og faktiske sluttutfall

29. september 2026. Oppfølging av «Fortsett. Ikke stopp».

Kildecommit `e54207d` er publisert på **delveworn.app**. Vercel `dpl_PR5ejSrama6qLCFpryg264bPaqSw` / `delveworn-175uiwk4b-crypto-mickle.vercel.app` er bekreftet Ready og promotert til hoveddomenet.

## Rettet

- Navn, portstatus og andre objektetiketter plasseres ut fra faktisk tekst- og figurstørrelse. «CLOSED» skal ikke dekke Gary eller blandes med «You». Små forbindelseslinjer viser hva en flyttet etikett tilhører.
- Figurenes faktiske plassering, gåveier og lagrede sluttposisjoner flyttes ikke for å få plass til tekst. Etikettene og linjene følger også pause og endret gangretning.
- Tettheten av arbeidsbenkens etiketter følger bredden på selve rommet, også i mobilens liggende visning. Et valgt objekt beholder sin etikett, mens «WORKSPACE» viker plass. Gamle linjer fjernes når etiketten ikke lenger vises.
- Den korte resultatvisningen fremhever sluttutfallet: Gary lukket porten igjen, eller et senere trinn åpnet den på nytt. Ved stopp står årsaken først. Ved ren samtale vises figurens svar før spillerens allerede kjente spørsmål. Full detaljvisning beholder den komplette kronologien, og Tillys opplesning er uendret.

## Kontroll

- Overlappet ble reprodusert før endringen: «You overlaps CLOSED» (`before.log`).
- 47 enhetstester består, for verdensregler, romdetaljer, nye oppsummeringer og uendret lyd/replikkrekkefølge (`unit-final.log`).
- 42 ulike lokale Chromium/WebKit-tilfeller består: 18 romtekst/bevegelse/inspeksjon, 12 oppsummering/avbrudd og 12 senere rom/benk/handel/rapportering. De 16 berørte tilfellene er kjørt på nytt etter siste håndtering av etikettlinjer (`final.log`).
- Gjennomløp omfatter avslag på handel → gratis råd → nytt forsøk → eierskap og reload, samt materialer fra sidekammeret → bygget skjerm → levert rapport → Echo.
- En eldre test antok alltid sentrert navn. Da etiketter med vilje flyttes unna andre tekster, er testen oppdatert til å kontrollere det synlige navnets eller forbindelseslinjens faktiske anker ved figurens hode under pause og ombestemmelse. Den kontrollerer fortsatt at bevegelsen følger spilleren, og at ingen tur brukes.
- TypeScript, ESLint, diff-kontroll og produksjonsbygg består. Alle 18 offentlige Chromium/WebKit-etterkontroller består (`public.log`). To av de offentlige bildene er bevart som [rometiketter](public-gate-captions.png) og [stoppet plan](public-stopped-receipt.png), og visuelt inspisert.
- Portrett, landskap og rommene hos Gary, Kevin, Witness og Echo er visuelt inspisert. Ingen virkelige AI-, STT- eller TTS-kall i denne pakken. Nettleserne brukte simulerte tolkninger med virkelig spillmotor i separate syntetiske lagringer.

## Videre arbeid

Brukeren har bedt om fortsatt arbeid uten å måtte sende «fortsett» for hver leveranse. Neste avgrensede gjennomgang gjelder nye engelske forespørsler i sammenhengende fri spilling: ombestemmelse rundt eierskap/lån, gjenbruk av materialer og Milos hjelp, samt rapportering og hva Echo faktisk vet. Bevar tidligere ferdigmeldinger; rett påviste brudd fremfor å utvide til en ny funksjonsønskeliste.

Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og førstegangstestere er ikke utført. Automatiske kontroller erstatter ikke dem. Ingen brukerlagringer er åpnet eller endret, og spillregler, lagringsformat, Marin, modeller og kvoter er beholdt.
