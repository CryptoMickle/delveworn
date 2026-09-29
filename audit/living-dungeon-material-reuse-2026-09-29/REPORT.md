# Living Dungeon – gjenbruk og Milos ombestemmelse

29. september 2026. Kontrollert mot publisert `a70f583`. Ingen ny endring i spillkoden var nødvendig for dette forløpet.

## Faktisk forløp

En syntetisk øvingsreise starter med Milo fysisk ved Garys port, med tauet som midlertidig støtte. To ekte engelske AI-forespørsler ber først om å avslutte holdeoppgaven og bruke samme tau som trekksnor til bjellen, deretter om å løsne tauet og la Milo hente bjellen. Begge ble tolket til gyldige planer uten ringing eller ekstra handlinger utenfor forespørselen.

Motoren viser at Milo slipper, Gary lukker den ustøttede porten, tauet flyttes og blir festet til bjellen. Neste beskjed frigjør tauet til spillerens satchel og starter en faktisk henteoppgave for bjellen. Det finnes fortsatt bare ett tau og én bjelle. Henteoppgaven fullføres ikke idet den gis.

## Kontrollbevis

- To ekte AI-kall: [forespørsler, svar og syntetiske lagringer](live.json). Suksesskast er kontrollert; dette er ingen måling av vanlig vinnersjanse eller generell språkforståelse. Ingen taleprøver.
- To offentlige Chromium/WebKit-kontroller består. De spiller mottatte AI-planer deterministisk og gjør ingen nye AI-kall.
- Nettleseren lar Milo plukke opp bjellen, flytter spilleren gratis, stopper Milo og laster på nytt. Bjellen blir hos Milo; oppgaven avanserer ikke ved gratis gange, stopp eller reload. Ny beskjed fører til fysisk overlevering på faktisk kontaktavstand. Replay bruker ingen ekstra tur eller overføring.
- Hoved-, utvidet- og sidegrenlagringer er beskyttet av separate syntetiske markører. Brukerens egne lagringer er ikke åpnet.
- Visuelt kontrollert mobilrom: [samme tau som trekksnor](public-rope-reused.png) og [etter overlevering](public-bell-delivered.png). Forbindelsen forsvinner ved løsning, og bjellen forsvinner fra benken ved henting.
- TypeScript, ESLint og diff-kontroll består.

Samlet prøvebudsjett etter dette forløpet: fire av seks primærforespørsler brukt (to eierskap, to materialgjenbruk). Rapport-/Echo-forløpet bruker de siste to. Marin, modeller, kvoter, regler og lagringsformat er uendret. Fysisk iPhone, hørbar tale, mikrofon, VoiceOver og førstegangstestere er uutført.
