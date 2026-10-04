# Living Dungeon: gjennomført flytplan

Dato: 4. oktober 2026. Status: tekniske leveranser publisert og kontrollert på delveworn.app. FL08 og fysiske talekontroller er uutført.

## Levert i kode

- FL01–FL03: etterprøvbare delsteg, faktiske kast og samtykke, konkret stoppårsak og sluttstatus. AI får utførelsesbevis uten å endre historisk journal eller lagringsavtrykk. Sen respons etter stopp/ny hensikt kan ikke utføres. Opprinnelig ostekast og gammelt svaravbrudd er fortsatt ikke årsaksforklart.
- FL04: ett faktisk sverd med egen eier og innehaver. Slipp, henting og gave støttes også i hovedreisen; pant krever Chairmans faktiske vei nedenfor. Fravær av sverdet vises i figur, kampmuligheter, inspeksjon, journal og tale. Tilbakelevering krever den virkelige avtalen, og valgfritt Thud-vilkår krever fysisk følge.
- FL05: valgfri romvisning med Fit/zoom/kameraflytting, helse/fare, hørt tekst, utfall og paneler ved behov. Nettleserfullskjerm tilbys separat. Stor tekst har tilgjengelig rulling; romgrafikken strekkes ikke.
- FL09: håndfri programvareprøve med lokal taleavgrensning, avbrudd før ferdig transkripsjon, avvisning av gamle svar, gratis lokale navigasjonskommandoer og eksplisitt feil/retry. Marin, modeller og kvoter er uendret. Når echo cancellation ikke bekreftes, pauses lytting mens Tilly leser; dette er ikke full talestyrt avbrytbarhet på slike enheter.
- FL10: kort, skippbar og gjenåpnbar innføring før første egne forsøk. Den forklarer handling kontra råd, turkostnad, innsending og stopp. Ingen bestemt løsning kreves. Valgene lagres separat fra spillhistorikken.
- FL06: valgfri, som standard avslått, Kevin-prototype som synliggjør et faktisk gjenstående hammerlån etter rampereparasjon. Den legger ikke til regler, porter eller tvungne handlinger. Effekt på innlevelse er ikke testet med mennesker.

## Kontroll

- Bred første regresjon: 1 020 tester, 1 017 bestått og tre reelle feil. De tre ble rettet uten å endre forventede historiske avtrykk; målrettede etterprøver er arkivert separat. Den brede kjøringen skjules ikke og er ikke omtalt som en ny grønn fullkjøring.
- Sverdkontroll: 21/21 endelige enhetstilfeller, inkludert sammenhengende Watch → Kevin → Archive → Chairman → Thud → Chairman med gjeninnlasting og journalarkivering. Tilgrensende og nettleserprøver står i `sword/RESULTS.md`; tallene overlapper og summeres ikke.
- Håndfri kontroll: 15/15 syntetiske nettlesertilfeller over desktop, Android Chromium og liten iPhone WebKit. 20 engelske ytringer gjennom to rom med bare ett oppstartstrykk. Faktisk lokalt AudioWorklet er prøvd med syntetisk lyd. Zoom/gange/stopp/lagrede føtter er kontrollert separat på tre profiler.
- Romvisning/innføring: førstegangsvisning, skip/gjenåpning, utkast, paneler, avslag/delvis resultat, 200 % tekst og redusert bevegelse er kontrollert og visuelt vurdert. Smal WebKit fikk rettelser etter faktisk funnet overlapp/kollaps.
- Eldre lyd-/retry-flyt: 17 bestått, 2 bevisst utelatte betalende tester.
- TypeScript, avgrenset ESLint og produksjonsbygg bestått. Offentlig domene bestod 26/26 nettleserprøver. En separat visuell kontroll fant deretter at introknappene kunne havne under kanten på liten skjerm. Innføringen ble kortet ned med fast tilgjengelige knapper; alle tre kortene bestod nye no-scroll-prøver på desktop/Android/liten iPhone (3/3). Etter publisering av kun denne siste introduksjonsrettingen bestod de to berørte offentlige prøvene også (2/2, desktop Chromium og liten iPhone WebKit). Siste offentlige mobilskjermbilde er visuelt kontrollert med alle knappene synlige.

## Ekte, avgrensede API-prøver

Første isolerte kandidat: `https://delveworn-33xfs6l52-crypto-mickle.vercel.app`.

Sju planforespørsler brukte sju providerforsøk. Garys vilkår → aksept → nøkkellån/frigivelse/retur ble videreført fra faktisk AI-resultat. Kevin, Witness og Chairman hadde tydelig merkede, uavhengige syntetiske startpunkter. Sverdpant ble fulgt av direkte støttede reiseskritt og en ekte AI-forespørsel om retur. Kastene ble trukket med randomInt; ingen omkast eller betalte retries. Alle sju gjennomførte faktisk tilstandsendring, men Witness-replikken hadde fortsatt et uavklart «if I believe you mean it» etter åpnet port. Originalen er bevart, feilen er ikke regnet som en godkjent replikk, og den er rettet med avgrenset tekstreparasjon og en test av det eksakte fangede svaret.

Én Marin-generering ga 2,5508 sekunder PCM. Den samme syntetiske lyden gikk gjennom den nye WAV-konverteringen og én ekte transkripsjon. «Look at Gary. Show my satchel.» kom korrekt tilbake. Ingen mikrofon eller spillhandling var involvert. Server-/transporttider står i `live-voice-transport.json`; de er ikke målinger av første hørbare lyd.

Én ekstra, uavhengig Witness-prøve på kandidat `7imiieh18` ga en konsistent replikk («I will open the way»). Det virkelige delkastet 83 mot terskel 80 feilet; døren forble lukket og suksessreplikken ble ikke utført. Dette er ikke registrert som en vellykket passasje, og ingen omkast ble gjort. Prøven avdekket feil rekkefølge i listen over ikke utførte delsteg; originalen er bevart i `live-witness-recheck.json` og er rettet med en felles rekkefølgeprojeksjon for motor og nye diagnostikkdata. 39 relevante tester og begge uendrede historiske fingeravtrykk passerte. Det virkelige feilkastet og eldre journaldata er uendret.

Endelig forbruk er 8 planforespørsler / 8 providerforsøk, 1 TTS-forsøk med 2,5508 sekunder og 1 transkripsjon. Ingen ekstra betalte forsøk planlegges. Samlet forbruk står i `PAID_CHECK_BUDGET.json`. Ukjent forbruk blokkerer flere betalte forsøk. Egne syntetiske lagringer ble brukt; brukerens produksjons- og øvingslagringer ble ikke åpnet.

## Uutført

FL08: faktisk førstegangsspiller, menneskelig innlevelse og sammenligning av Kevin-prototypen. Fysisk iPhone/Safari, mikrofon, høyttalerekko/innsnakk, hørbar Marin, OS-avbrudd og VoiceOver. Se `MANUAL_CHECKS.md`. Programvareprøver erstatter ikke dette. Vi kan derfor ikke konkludere med at spillet nå oppleves gripende, eller at håndfri tale er komfortabel på fysisk iPhone.

## Publisert versjon

- Offentlig spill: https://delveworn.app/living-dungeon
- Spillkode: `4c56482`, med `3561e4b` og `392cdff`.
- Deployment: `https://delveworn-9jzkq6kjn-crypto-mickle.vercel.app`.
- ID: `dpl_5MAZAAazsssUTKeYntdbUCstmCBt`, READY/production. Domenet ble inspisert etter promotering og peker til denne versjonen; filtrert bevis i `final-public-deployment.json`.
- Endelig bygg og promotering: `final-build.log`, `final-promote.log`.
- 26 offentlige UI-prøver: `public-browser.log`, bilder i `public/`. Disse kjørte før den siste, isolerte introduksjonsrettingen.
- To berørte offentlige introduksjonsprøver etter siste publisering: `intro-final-public.log`, bilder i `introduction-public-final/`. Alle tre kortene har kontroller for lesbarhet uten rulling ved normal tekststørrelse; større tilgjengelighetstekst får egen rulling med tilgjengelige knapper.

Alle gjennomførbare tekniske pakker er levert. Neste oppgave er de uutførte kontrollene i FL08; det er ikke opprettet en ny utviklingsønskeliste. Eksisterende nattutviklingsautomasjon er allerede PAUSED; ingen ny automasjon er opprettet.
