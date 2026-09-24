# Living Dungeon – Milo holder porten

Dato: 24. september 2026. Kode: `4c0d79c`. Pakke 9 fra arbeidsplanen. Publisert og offentlig kontrollert.

## Endringer

- En fri Milo kan få én konkret holdeoppgave med et virkelig, tilgjengelig tau eller en trestøtte. Ordren kan gis med egne ord til Tilly eller fra materialets inspeksjon. Han henter materialet, bærer det til porten og stiller seg innen fysisk rekkevidde før støtten virker.
- Ved en lukket port gjør Milo seg klar. Spilleren må fremdeles åpne porten gjennom vanlige spillregler. Oppgaven gir ingen tillatelse, vennskap eller reparasjon av en ødelagt rampe.
- Når porten er åpen og Milo holder, kan spilleren utføre andre handlinger uten at den fiendtlige vakten stenger den automatisk. Fri gange og inspeksjon bruker fortsatt ingen tur. Samme mekanisme er prøvd med tau hos Gary og hylleplanker hos Witness.
- Stopp, ny ordre, flytting av Milo, håndkontakt som krever hendene hans, kamp, manglende handleevne, skadet støtte, gjenbruk av materialet eller romskifte slipper grepet. Vakten kan da stenge igjen. En uavhengig fast støtte eller faktisk tillatelse beholder sin egen virkning. Støttematerialet blir hos Milo til det faktisk overføres eller brukes.
- Rommet viser tau/trestøtte fra Milos hånd til porten, tydelig portstatus, og en rolig holdebevegelse. Milo foretrekker en ståplass ved siden av inngangen fremfor bak spilleren og vakten. Statusen skiller henting, bæring, klar ved lukket port og aktiv støtte. Stopp og vent er tilgjengelige ved rommet.
- Inspeksjon knytter sammen Milo, støttematerialet og porten. Journalen registrerer faktisk fremdrift, støtte og frigjøring. Tilly får de samme tilstandene, uten at en mottatt ordre beskrives som en fullført handling.
- Dette utvider v8 med en ny oppgavetype. Eksisterende henteoppdrag og gamle hendelser endrer ikke regler. Åtte v8-verdener ble fanget før endringen; alle gjenskapes med identisk verdenshash. Eldre historiske tester er videreført. Testene bruker separate øvingslagringer.

## Kontroll

- Endelig full regel-/lagringssuite: **241 bestått**. Her inngår 18 målrettede holdetester, inkludert at grepet slipper før vakten stenger. TypeScript, målrettet ESLint og produksjonsbygg er godkjent. Logger: `unit-final.log`, `types-final.log`, `lint-final.log`, `build.log`.
- Nye regler dekker to rom, faktisk rekkevidde, hindret og senere frigjort rute, lukkede porter, eierskap, reservasjon, erstatning, fast støtte, brann/skade, mislykket kamp, romskifte, fri gange, journalpakking og fremvisningsbilder uten dobbelt effekt.
- **42 lokale nettleserkontroller bestått**: 34 for henting/holding, fysisk kontakt, materialbruk og hele ekspedisjonen; åtte for fri gange, omdirigering, rotasjon og parallell opplesning. Fordelt på Chromium og liten iPhone WebKit. Logger: `browser-final.log`, `voice-walking.log`. Første runde med 14 kontroller er ikke telt dobbelt.
- Skjermbilder av forberedelse, aktiv støtte og frigjøring er kontrollert i begge rommene på liten iPhone. Desktop er også kontrollert. Materialet forsvinner som aktiv støtte når Milo slipper; porten vises deretter lukket. Testene bekrefter uendret hovedlagring, reload av oppgaven og at gjentatt avspilling ikke utfører noe på nytt.
- Første runde fant en faktisk feil: en person som stod mellom Milo og porten kunne oppheve et allerede etablert grep. Vedlikeholdt grep ignorerer nå forbipasserende personers fotavtrykk, men beholder avstand og faste hindringer. Rute og første tilnærming unngår fortsatt personer. En test prøvde å brenne et ikke-brennbart tau; den ble rettet til ekte brennbare planker.
- Visuell kontroll avdekket at Milo ble skjult bak figurene ved Garys port. Den nye holdeoppgaven velger nå en plass ved siden av åpningen. Eksisterende henteruter er ikke endret.

## Avgrensning

Dette er støtte av den aktuelle, intakte porten med én faktisk gjenstand. Det er ikke vilkårlig fysikk, brobygging, varig håndholding, frie følgeordrer eller autonom kamp. Oppgavestart er en trygg forespørsel; den eksisterende begrensningen på å blande hjelpeordre og risikohandling i samme AI-forsøk er videreført. Gi holdeordren først og gjør neste forsøk mens Milo arbeider.

Nettleseremulering erstatter ikke fysisk iPhone/VoiceOver eller førstegangstesting. Ingen ny kapasitets-, latens- eller Marin-klangmåling inngår. Brukerens faktiske ekspedisjon er ikke åpnet.

## Publisering

Publisert og promotert til **https://delveworn.app** med `4c0d79c`.

- Utgave: `dpl_8ren1sJbpUWYZX8hXwoFCF3F3zQ4` – `https://delveworn-g8pd5fa6j-crypto-mickle.vercel.app`.
- Produksjonsbygget er godkjent; `inspect https://delveworn.app` bekrefter denne utgaven som **Ready**. Logger: `deploy.log`, `promote.log`, `production-inspect.log`.
- **15 offentlige kontroller bestått**: 14 for henting/holding i Chromium og liten iPhone WebKit, samt ett WebKit-scenario med to ekte AI-forespørsler. Desktop-kopien av AI-prøven ble bevisst hoppet over for å unngå overflødige kall. Logg: `public.log`.
- Ekte AI tolket «Milo, collect the rope and get ready to hold the gate open for me. I will open it myself once you are in position.» som én trygg `help`/`hold` med `rope` og `door`. Porten var åpen ved forespørselen, men Gary stengte den mens Milo samlet materialet. Milo kom frem og gjorde seg klar ved den lukkede porten. En senere forespørsel om å tvinge porten opp ga én risikofylt åpnehandling, uten vennskap eller tillatelse. Milo holdt porten gjennom neste ventetur. Stopp av oppgaven lot Gary stenge; tauet ble hos Milo, og hovedlagringen var uendret.
- Reelle AI-svar og offentlige mobilbilder er manuelt gjennomgått. De ligger i `public/journey-milo-hold-live-rea-24ad2-d-closes-it-when-he-lets-go-small-iphone-webkit/`. Prøven kontrollerer faktisk funksjon, ikke generell AI-kvalitet eller latenstid.
