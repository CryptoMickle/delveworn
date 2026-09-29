# Living Dungeon – bare leverte rapporter når Echo

29. september 2026. Kontrollert mot publisert `a70f583`, deployment `dpl_4khtMwqhC6HAt37h91rQnYVZUyfE`. Dette er siste av tre avgrensede kontroller av sammenhengende fri spilling. Ingen feil i spillkoden ble funnet i dette forløpet, og ingen ny runtime-publisering er nødvendig.

## Faktisk forløp

En separat syntetisk øving bygger en skjerm i arkivet. Witness starter en fysisk rapport om konstruksjonen. En ekte engelsk AI-forespørsel stenger kanalen før levering, uten å berøre Witness. Rapporten får varig status «stopped».

Deretter åpnes kanalen igjen, og en ny brann skaper en ny rapport. Spilleren venter til denne faktisk er levert, åpner porten og går til Echo. Konstruksjonsrapporten gjenopptas ikke. Echo kjenner bare til brann og viser «Smoke-proof», uten mottiltak mot skjermer.

Den andre ekte AI-forespørselen spør Tilly om Echo fikk skjermrapporten eller bare brannen, og ber om et annet forslag uten handling. Hun svarer korrekt at bare brannen kom frem og foreslår en tau-/bjelleavledning bort fra porten. Svaret bruker ingen tur og endrer ingen rapporter. Den konkrete formuleringen er også kontrollert manuelt mot de faktiske hendelsene og tilgjengelige gjenstandene.

## Bevis

- [To ekte forespørsler, svar og syntetiske lagringer](live.json): HTTP 200 / AI / ready, 6,42 og 6,37 sekunder. Ingen taleforespørsler. Disse tidene er enkeltprøver av API-kjeden, ikke brukeropplevd p95.
- To unike offentlige nettleserkontroller: Chromium desktop og liten iPhone-visning i WebKit. Testene gjenbruker de mottatte AI-planene og gjør ingen ekstra modellkall.
- Kontrollerer stenging, gjenåpning, ny rapport, faktisk levering, reise, Echos mottiltak, kostnadsfri forklaring og identisk lagring etter reload. Journalen skiller eksplisitt «Stopped» fra «Delivered».
- Hoved-, utvidet- og sidegrenlagringer har egne urørte testmarkører. Brukerens faktiske lagringer er ikke lest eller endret.
- Suksesskast er kontrollert. Prøven viser korrekt tolkning, regelutfall og presentasjon i disse forløpene, ikke generell språkforståelse eller vanlig sjanse for å lykkes.
- Visuelt kontrollert: [Echos faktiske mottiltak](public-echo-knows-fire.png), [Tillys åpne forklaring](public-grounded-advice.png) og [journalens leverte/stoppede rapporter](public-delivered-versus-stopped.png). To tilfeller er kjørt om igjen med eksplisitt åpning av «Full details» og krav om at svaret er i viewport. En mellomkontroll brukte feil tekstvelger (manglet Tilly-prefikset), ble stoppet og rettet; dette var testoppsett, ikke en spillfeil. Gjentakelsen bruker ingen nye AI-kall.
- TypeScript, ESLint og diff-kontroll består. Ingen ny produksjonsbygging: endringene i denne leveransen er regresjonstester, fangede syntetiske AI-svar og dokumentasjon.

## Samlet avgrensning

Seks av seks planlagte primærforespørsler er brukt: to eierskap/ombestemmelse, to materialgjenbruk/Milo og to rapport/Echo. Alle ga gyldige, vellykkede planer. Ingen ekstra feilreparasjonsforsøk, STT- eller TTS-prøver. Marin, modeller, kvoter, regler og lagringsformat er beholdt.

Fysisk iPhone, ekte mikrofon, hørbar opplesning, skjermlås/rotasjon/VoiceOver og førstegangstestere er uutført. Automatiske nettlesertester erstatter ikke disse kontrollene.

Alle tre avgrensede forløp er avsluttet, og eksisterende oppfølging `living-dungeon-nattutvikling-til-08-35` er bekreftet **PAUSED** i appen.
