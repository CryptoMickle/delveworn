# Mobil og diktasjon – 22. september 2026

## Omfang

Godkjent mobilplan gjennomført for `/living-dungeon` og `/living-dungeon/learn`. Kompakt rom, fast handlingsrad, ett tilgjengelig dialogpanel, tilstand bevart mellom inspeksjon/Rook/journal, diktasjon til tekst og separat eksplisitt godkjenning før handling. Motor, lagringsformat og eldre ekspedisjoner er uendret. Ingen handlinger i brukerens produksjonslagring.

Første mikrofonbruk forklarer OpenAI-transkripsjonen før starttrykk. Etterpå starter hovedknappen direkte når spilleren er klar for en ny idé. Opptak avbrytes ved lukking, skjult fane og bytte av visning. 60 sekunder og 2 MB maks, begrenset tidsbruk, opphavskontroll og eksisterende AI-rategrense. Norsk/engelsk avgjøres av transkripsjonstjenesten. Før publisering testes to syntetiske klipp; ingen mikrofonopptak av brukeren.

## Kontrollbevis

- `unit.log`: 23 beståtte tester av motor, dialog og lydendepunkt. Origin, filformat, falske filer, strømmende størrelsesgrense, avbrudd, rategrense og safe errors kontrollert.
- `final-e2e.log`: 70 unike tester kjørt i Chromium og WebKit, 65 besto først. Fem viewport-assertions forventet feilaktig eksakt bredde også med Chromiums reserverte rullefelt. Rettet til å kontrollere at innholdet ikke er bredere enn skjermen.
- `viewport-final.log`: de fem tilfellene besto i begge nettlesere, inklusive større tekst. Dermed alle 70 unike nettlesertilfeller kontrollert.
- Full fire-roms reise gjennom Kevin, Witness og Echo; praktisering i separat lagring; gamle, ugyldige og konkurrerende lagringer bevart; forsinkede AI-svar; samme objekters tilstand, plassering, vann og festede materialer.
- 320, 375, 390, 430 px: normalt startrom og hovedknapper synlige uten sideskrolling, utkast beholdt gjennom inspeksjon, ingen automatisk tastaturåpning. Landskap og større tekst kan rulle innen panelet og nå sendeknappen.
- Mikrofonsimulering: avslag, sen tillatelse etter lukking, sen transkripsjon etter avbrudd, feilrespons, full tekstboks og eksplisitt godkjenning. Ingen transkripsjon sender automatisk idé eller skriver spilltilstand.
- Ekte MediaRecorder i WebKit og Chromium med syntetisk WebAudio-strøm: gyldig MP4/WebM-beholder, mer enn 1 KB lyd, tekst kommer tilbake til redigerbart utkast. Tidlig feil i testen skyldtes at WebKit ikke eksponerer Blob-kropp via Playwright postDataBuffer; målingen er flyttet til faktisk Blob som nettleseren sender.
- TypeScript, ESLint for berørte moduler og produksjonsbygg: bestått.
- Skjermbilder i denne mappen er fra isolert emulert iPhone, ikke fysisk enhet.

## Begrensninger og oppfølging

Fysisk iPhone/Safari med faktisk tastatur, mikrofon og nettleserfelter er ikke tilgjengelig i denne kontrollen. Brukeren må fortsatt tillate mikrofonen. Ved avslag/ikke støttet opptak fungerer skriving. Den eldre `/living-dungeon/tutorial` er foreløpig ikke lagt om. Lydtranskripsjon og AI-planlegging deler tjenestens eksisterende rategrense.

## Kilder brukt ved implementering

- [OpenAI speech to text](https://developers.openai.com/api/docs/guides/speech-to-text)
- [OpenAI transcriptions](https://developers.openai.com/api/reference/cli/resources/audio/subresources/transcriptions/methods/create)
- [WebKit MediaRecorder](https://webkit.org/blog/11353/mediarecorder-api/)
- [Safari 18.4 mediaformat](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/)

## Publisering

Publisert og kontrollert på https://delveworn.app/living-dungeon og https://delveworn.app/living-dungeon/learn.

- Kilde `23c4cd6`; deployment `dpl_2pqZQXWE8TizxB3UVm31ALvDgP9R`.
- Unik byggeadresse: https://delveworn-6ztntafgs-crypto-mickle.vercel.app. Vercel READY, deretter eksplisitt promote av samme versjon.
- `preview-live.json`, `preview-nb.json`, `preview-en.json`: beskyttet URL kontrollert med vanlig Vercel CLI-innlogging. Direkte anonym forespørsel viste først innloggingsside og ble ikke tolket som spillrespons.
- `public-live.json`: begge spillruter HTTP 200 og microphone=(self); forsiden beholder microphone=(). Begge syntetiske lydklipp ga korrekt norsk/engelsk tekst med navnene Gary/Milo via faktisk OpenAI-kall. Norsk cirka 3,12 sekunder, engelsk cirka 1,81 sekunder.
- `public-ui.json` og `public-iphone-*.png`: visuell sluttkontroll av rom, inspeksjon og Rook i isolert WebKit iPhone SE. Rommet er fullt synlig; ingen automatisk fokus på tekstfelt; ingen page errors, spillhandlinger eller brukeropptak.
- Brukerens hovedekspedisjon er ikke åpnet for testing. Alle interaksjoner ble kjørt i egne øvings-/testkontekster. Ingen endringer i gamle lagringsformater.

