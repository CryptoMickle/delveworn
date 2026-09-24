# Living Dungeon – materialer innen rekkevidde

Dato: 24. september 2026. Pakke 7 fra arbeidsplanen: materialbruk og sammenhengende fysiske steg. Kode: `4601ffb`.

## Endringer

- Et materialforsøk henter de nødvendige løse tingene før arbeidet utføres. Flasken samles inn før vann helles, og tau, duk og byggematerialer bæres bort til brukerstedet. Verktøy som Milo bærer, hentes hos ham. Andres eiendeler krever fortsatt en tillatt overlevering først.
- Bygging skjer ved arbeidsbordet, etter innsamling. Spilleren bærer deretter resultatet til valgt plass. Neste handling starter fra denne faktiske sluttposisjonen, også når den er en samtale eller håndkontakt.
- Binding, materialkoblinger, reparasjon, klatrefeste, direkte lyd og løsning av materialer kontrollerer tilnærmingen i motoren. Tau på en person løsnes ved personen; duk rundt en gjenstand løsnes ved gjenstanden eller den som bærer den. Eksplisitt løsnet materiale blir med i spillerens sekk. Automatisk brudd/frigjøring beholder egne regler.
- Innsamling og nødvendig gange inngår i forsøket uten ekstra turer eller godkjenninger. Et mislykket risikoforsøk kan etterlate allerede hentede materialer i sekken, men bruker dem ikke opp eller fullfører den mislykkede effekten. Journalen og Tilly får dette skillet som faktiske hendelser.
- Romanimasjonen bruker motorens forberedelse, arbeid og plassering i riktig rekkefølge. Den lager ikke en ny gangbane for spilleren etter at utfallet er avgjort. Monterte materialer kommer tilbake på riktig feste under avspilling, også når sluttsonen er den samme som før innsamlingen.
- Nye reiser bruker v7. Aktive v4/v5/v6-reiser får en tredje historisk grense når de fortsetter. Innlasting alene endrer ingen lagring. Eldre hendelser, komprimert journal og siste historiske vandring beholder sine opprinnelige regler.

## Kontroll

- 206 enhetstester bestått, inkludert sju v6-journaler tatt før endringen med identiske verdenshasher. Tidligere historikkprøver er også bestått.
- Nye prøver dekker flaske → fakkel, innsamling → arbeidsbord → plassering → håndtrykk, faktisk festepunkt for løsnet tau, hindret tilgang til Milo, boards + Milos verktøy ved reparasjon, mislykket forsøk med beholdt vann, montert duk/snorkobling under avspilling og komprimert gammel journal.
- Første nettleserrunde avdekket en feil i den nye testens forventede vannmengde: startflasken har to mål og skal ha ett igjen. Forventningen er rettet; motoren brukte korrekt ett mål. Eldre tester som forventet løsnet materiale på gulvet er oppdatert til eksplisitt plassering eller kontroll av sekken. Historiske hashprøver er uendret.
- 46 ulike spillkontroller er bestått i Chromium og liten iPhone WebKit, inkludert hele fire-romsløpet, flytting under pågående AI-forespørsel, avbrutt avspilling, gammel v6-lagring, fri gange og omdirigering. Fire ytterligere tale-/rotasjonskontroller bekrefter at opplesning starter samtidig med romutfallet og ikke gjentar handlingen. `browser.log`, `final-browser.log`, `voice.log`.
- TypeScript, målrettet ESLint og produksjonsbygg er godkjent. Arbeid ved bordet er visuelt kontrollert på desktop; plassering og slukket fakkel på liten iPhone. Materialfjerning fikk i tillegg en eksplisitt tilstandsendring i avspillingshendelsen: bjellen mister dempingen når duken fjernes, før avspillingen avsluttes. De 22 berørte material-/avspillingstestene og hele enhetssuiten er kjørt etter denne rettelsen.
- Alle nettleserkontroller bruker separate øvingslagringer og kontrollerer at hovedlagringen i testnettleseren bevares. Brukerens ekspedisjon er ikke åpnet. Offentlig etterkontroll er bestått, som beskrevet under.

## Avgrensning og neste arbeid

Dette er ikke fri materialfysikk. Byggverk plasseres fortsatt i spillets eksisterende soner, og små rekvisitter fordeles innen sonene. Antenning har fortsatt en abstrakt lokal ildkilde. Enkelte automatiske NPC-reaksjoner har fremdeles presentasjonsstyrt gange. En kort håndgest er ikke varig håndholding.

Neste avgrensede leveranse er én gjenbrukbar hjelpeoppgave for Milo, demonstrert i minst to situasjoner: tydelig mål, samtykke, varighet, reserverte materialer og synlig avbrytelse. Nettleseremulering erstatter ikke fysisk iPhone/VoiceOver-kontroll.

## Publisering

Publisert og promotert til **https://delveworn.app** med `4601ffb`.

- Utgave: `dpl_5oav8MfqwCFbR6QY9DoUgRynC8Zu` – `https://delveworn-n1w24ibik-crypto-mickle.vercel.app`.
- Vercel-bygget er godkjent. `vercel inspect https://delveworn.app` bekrefter den samme utgaven som **Ready**.
- 21 offentlige kontroller bestått: 20 med simulerte AI-svar fordelt på Chromium og liten iPhone WebKit, pluss ett WebKit-scenario med en ekte AI-forespørsel. Desktop-versjonen av live-prøven ble bevisst hoppet over for å unngå et ekstra AI-kall.
- Ekte AI tolket «Pour one measure of water from the flask over the wall torch to put it out» som en virkelig `pour` med `water-jug`. Flasken endte hos spilleren med ett av sine to vannmål igjen; fakkelen var slukket og spilleren stod innen rekkevidde. Det offentlige mobilskjermbildet viser at alt skjedde på **Turn 1**. Hovedlagringen i testnettleseren ble bevart.
- Live-skjermbildet er visuelt kontrollert: `public/journey-material-live-real-b9a6a-athering-and-pouring-action-small-iphone-webkit/live-material.png`. Testen tok 6,2 sekunder inkludert navigasjon og UI-kontroll; dette er ikke en generell latensmåling.
- Offentlige kontroller omfatter også bygging → plassering → håndtrykk, faktisk frigjøring av tau, v6-fortsettelse, avbrutt avspilling, overlevering og hele fire-romsløpet.
- Logger: `deploy.log`, `promote.log`, `production-inspect.log` og `public.log`.
