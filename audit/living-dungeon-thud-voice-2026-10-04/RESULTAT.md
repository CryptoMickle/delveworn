# Thud og sammenhengende voice play

Dato: 4. oktober 2026. Spillkode: `746fb1a`. Publisert på https://delveworn.app. Kandidat `delveworn-lpjfysi8j-crypto-mickle.vercel.app`, deployment `dpl_CWawNWQvfGVBBqsxkwYYxSSPtvqq`, bekreftet READY/production via domenet.

## Bekreftede feil og endringer

Brukeren fikk ikke frigjort Thud og måtte av og til starte voice play på nytt. Den eksakte brukerforespørselen, lagringen og mikrofonhendelsen er ikke fanget. Følgende separate feil er reprodusert og rettet:

1. **Thuds jernspenne:** AI-handlingen `unshackle` var tilgjengelig i skjemaet, men motoren godtok bare Milo. Thud kan nå frigjøres med et uttrykkelig valgt, reelt og tilgjengelig metallverktøy eller fungerende brekkstang. Innsamling og tilnærming følger samme handling. Forsøket er risikabelt; et mislykket forsøk bruker tur og lar spennen forbli lukket. Spillerens verktøyvalg erstattes ikke av et annet. Milos nøkkel passer ikke. Frihet gir ikke automatisk vennskap, seletøy, følge eller hjemreise. Inspeksjon og resultat viser forskjellen på jernspennen, en senere faktisk taubinding og en fri Thud.
2. **Vanlige knapper slo av mikrofonen:** Hjelpehandling og Escape reproduserte dette før retting. Reise, kamp, hjelperknapper, skriving og lukking av detaljer beholder nå den aktiverte mikrofonøkten. `Stop` avbryter den pågående handlingen; `End voice mode` slår av mikrofonen. Oppleste svar bevares når spilleren bruker tekst midt i voice play.
3. **Ingen gjenkjente ord avsluttet økten:** Serveren merker nå bare en gyldig tom transkripsjon med `no_speech`. En pågående mikrofon forblir aktiv og venter på neste ytring. Det sendes ingen automatisk ny forespørsel. Feilformat, kvote, transportfeil, mistet mikrofon og skjult side beholder sine stoppgrenser. En retry uten aktiv mikrofon åpner aldri mikrofonen i bakgrunnen.
4. **Forsinket transkripsjon etter Stop:** Avbrudd forkaster også en ventende, bevart innspillingsretry som ikke har mikrofon. Det forsinkede svaret kan ikke utføre den gamle handlingen.
5. **Gammelt rom under ny inspeksjon:** Når en reiseanimasjon ble avbrutt med `Look at Kevin`, kunne visningen fortsatt stå i Watch Room. Avbrudd viser nå den allerede lagrede sluttverdenen. Det legger ikke til en gåhandling og endrer ikke lagringen. Vanlig avbrudd av fri gange beholder eksisterende stopp ved synlige føtter.

## Kontrollbevis

- **118 unike enhets-/integrasjonstilfeller består:** 74 om frigjøring, verktøy, eldre regler og simulert providergrense; 25 om mikrofon/transkripsjon; 19 om gjeldende stemmeinnstillinger, avspillingsrekkefølge og faktisk resultattekst. Thud-batchen ble først kjørt med 70 tilfeller og deretter med 23 hvor fire var nye; dette er ikke 93 unike tilfeller.
- **26 lokale nettlesertilfeller består:** 4 Thud-tilfeller og 22 voice play-tilfeller på desktop Chromium og liten iPhone WebKit-profil. Inkluderer 20 syntetiske ytringer over to rom, tale etter manuell reise, Escape, Stop, sen transkripsjon, tom tale, skjult side, bevart lagring og zoom/gange/stopp.
- Thud er kontrollert med aktuell stang, feil nøkkel, feil plassering, ødelagt/vedbundet/andres verktøy, forsøk som feiler, senere taubinding, omlasting og uendret seletøyeierskap. Deeper v14, Heart v15 og campaign v16 er dekket. Historisk generisk frigjøring beholder tidligere tolkning og risiko; ingen masseoppgradering av lagringer.
- Historiske referanseverdener fra før endringen er gjenavspilt uten endret hash for deeper, heart og campaign.
- TypeScript, målrettet lint, diffkontroll og produksjonsbygg består.
- Visuelt kontrollert på lagrede desktop- og WebKit-bilder: fri Thud og riktig resultattekst; Kevin-rom og Kevin-inspeksjon samsvarer; Stop og End voice mode er separate og tilgjengelige uten horisontal overflyt.
- Første Thud-nettlesertest hadde en feil i testoppsettet som sådde startlagringen på nytt ved reload. Dette er rettet med en engangsmarkør; selve frigjøringen bestod allerede før testrettingen. En mellomliggende WebKit-gåprøve feilet på timing; den uendrede prøven består i siste samlede kjøring. Feilene er ikke tolket som fysisk utstyrsbevis.

## Offentlig sluttkontroll

Kandidaten svarte HTTP 200 og serverte spillflaten før promotering. `vercel inspect https://delveworn.app` bekrefter deployment-ID-en ovenfor. **26 unike offentlige UI-tilfeller består:** 13 desktop Chromium og 13 liten iPhone WebKit. Første kjøring ble avbrutt etter alle 13 desktoptilfeller og ett mobiltilfelle; hele mobilutvalget ble deretter fullført separat med 13/13 bestått. Dette er ikke 27 unike tilfeller. Loggene fra begge kjøringene er bevart.

Offentlige skjermbilder er visuelt kontrollert og ligger som `public-thud-desktop.png`, `public-thud-mobile.png`, `public-voice-desktop.png` og `public-voice-mobile.png`. Midlertidig lokal utviklingsserver er avsluttet. Ingen TV-app eller endret modell/kvote er publisert.

## Begrensninger og videre arbeid

Alle nye AI-, STT- og TTS-svar i nettleserprøvene er kontrollerte testdata; ingen nye betalte API-kall er gjort. Den nye AI-instruksen er verifisert ved providergrensen, men faktisk modellfortolkning av brukerens opprinnelige Thud-forespørsel er ikke prøvd. Den tidligere prøvetellingens `known: false` står urørt. Marin, modeller og kvoter er uendret.

Ingen brukerlagring er lest eller endret. Prøvene bruker separate syntetiske nettleserlagringer. Fysisk iPhone, mikrofon, hørbar Marin, høyttalerekko, VoiceOver, Apple TV/Google TV og faktisk førstegangsspiller er uutført. De bekreftede programvarefeilene er rettet; dette er ikke en garanti mot alle operativsystem- eller mikrofonavbrudd.

[TV-vurderingen](TV_VURDERING.md) anbefaler først en avgrenset sofaprøve med TV-skjerm og mikrofon på telefon/datamaskin. Ingen TV-app er bygget eller sendt inn. Den tidligere planlagte Watch Room-ankomstscenen og Garys egen frigjøringshandling er fortsatt neste avgrensede designleveranse; denne feilrettingen skal ikke merkes som bevis på at åpningen er blitt mer gripende.
