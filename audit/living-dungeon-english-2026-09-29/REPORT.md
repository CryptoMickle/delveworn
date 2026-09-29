# Engelsk spillspråk og videre samtalekontroll

**Oppdatert 29. september kl. 07:20:** Engelskpakken og sikker API-feildiagnostikk er publisert. De fem kandidattilfellene og den offentlige engelske samtalen består etter undersøkte provider-feil. [Publisering, kontrollbevis og avgrensninger](RELEASE.md). Avsnittene nedenfor bevarer statusen før denne etterkontrollen.

29. september 2026. Brukeren presiserte at spillet skal være på engelsk og ikke trenger norskstøtte. Arbeidsplanen og den eksisterende pausede automasjonen er oppdatert med denne avgrensningen. Utviklingsrapportene til brukeren kan fortsatt være på norsk.

## Endret

Kilde `e8f28a2` + testjustering `949cb94`:

- Aktive AI-instruksjoner bruker engelsk. I fri spilling og ekspedisjonen er alle spillerrettede felt uttrykkelig engelske: dialog, råd, avklaringer og nye gjenstandsnavn. Mekaniske begrensninger, promptbeskyttelse og Marin-oppsettet er beholdt.
- Eldre Witness Gate-kode velger fast engelsk fremfor nettleserens språk. Det tidligere pact-panelet annonserer ikke lenger norskstøtte. Disse komponentene tilhører den eldre klientkoden; de er ikke hovedinngangen til dagens ekspedisjon.
- Aktuelle samtale-, minne- og oppfølgingstester bruker engelske beskjeder. En eksisterende norsk variasjon av det direkte Gary-spørsmålet er erstattet av «Please ask Gary whether he is guarding Milo.» slik at testen fortsatt dekker flere formuleringer.
- Gamle bevis, Unicode-/korrupsjonstester, allerede lagret spillertekst og frosne replay-motorer er beholdt. Dette er ingen oversettelse av brukerens historikk og ingen ny språkblokkering av fritekst. Ingen spillregel eller save-format er endret.

## Lokal kontroll

**973 enhetstester består**, null feil. TypeScript, ESLint og produksjonsbygg består. 26 relevante nettleserkombinasjoner er kontrollert: ti samtale-/avbrudds-/mobiltilfeller i hver nettleser, og seks taleklokke-/avbrudds-/retry-tilfeller. AI og tale er simulert i disse lokale regresjonene.

To feil i kontrolloppsettet ble undersøkt og beholdes i loggene:

1. WebKit oppgraderte lokale HTTP-ressurser til HTTPS på grunn av produksjonens `upgrade-insecure-requests`, og kunne ikke laste spillet fra en HTTP-server. Chromium hadde fullført sine 13 kontroller. Mobiltesten ble stoppet, og de ti samtale-/mobilkontrollene består med utviklingsserveren som er konfigurert for lokal HTTP. Produksjonens sikkerhetspolicy er uendret.
2. En gammel måleassert krevde at to renderingsrammer alltid kom før første planlagte lyd. WebKit viste rommet 2,9 ms etter planlagt lydstart; begge fulgte samme lagrede handling. Testen kontrollerer nå den faktiske kontrakten: rommet vises etter commit og før opplesningen er ferdig, med separat kausal kontroll av taleforespørselen. Alle seks målrettede klokketester består etter justeringen. Ingen endring av lydavspilling eller timing i spillkoden.

Stående mobil (390) og liggende mobil med stor tekst (932) er visuelt kontrollert. Det engelske svaret, rommet og handlingsknappene er leselige. Historiske saves inngår i enhetstestene; nettlesertestene bruker isolerte syntetiske øvinger og kontrollerer at sentinelverdier for hovedlagringen er bevart.

## Publisering og virkelige AI-prøver

**Kandidaten er bygget og Ready, men ikke promotert til delveworn.app.** Kilde `949cb94`, kandidat `dpl_5Sh5Hou7BM7UAsuVYsDuhmwaC9Yt`, URL `https://delveworn-iy05b62cr-crypto-mickle.vercel.app`. Produksjon ble kontrollert på nytt og er fortsatt `dpl_E3AWAKQsHGNp9E3cHrZhQV4gafFd`, kilde `13bf1dc`.

Den avgrensede engelske AI-prøven stoppet på første «Continue.» med `source: unavailable`, `failureCode: provider`. Den var en syntetisk, avbrutt konstruksjon etter journalpakking; ingen av de fem planlagte tilfellene er ferdig bestått. En sammenligning mot den gamle produksjonen ga samme provider-feil. App-endepunktet svarte HTTP 200 med feiltilstand i svaret; dette skal ikke telles som en vellykket AI-tolkning.

Totalt ble det gjort tre ekte app-forespørsler i denne etterkontrollen: én til kandidaten og to til eksisterende produksjon. Den første produksjonssammenligningen mistet svaret på grunn av en feil i den midlertidige loggkoden (`Response.status()` i stedet for `Response.status`). Etter å ha rettet loggeren ble én ny sammenligning gjennomført og bevart i `production-compare.json`. Ingen automatisk test-retry eller videre løkke er kjørt.

En oppfrisket, allerede innlogget OpenAI-portal viste oppbrukt kredittsaldo. Dette sammenfaller med provider-feilen i både ny og gammel versjon; den eksakte upstream-feilkoden er ikke eksponert av appen. Den tidligere vellykkede API-kontrollen kl. 06:38 er fortsatt historisk gyldig, men bekrefter ikke tilgjengelighet ved denne senere prøven. Ingen nye AI-/taleprøver utføres før tilgang er gjenopprettet. Konto, betalinger, nøkler og beløpsgrenser er ikke endret, og kontodetaljer er ikke kopiert til repoet.

**Neste avgrensede steg:** Etter bekreftet API-tilgang kjøres den engelske femtilfellers `journey-followup-live.ts` mot kandidaten. Dersom den består, promoteres samme kandidat, og den engelske femleddede `journey-options-live.spec.ts` kjøres i en isolert liten iPhone-WebKit-øving. Ingen norsk etterkontroll inngår. Kandidaten skal ikke merkes som publisert på domenet før dette er bekreftet.

## Gjenstår

Fysisk iPhone/mikrofon, akustisk førstelyd/rekkefølge, VoiceOver, skjermlås og fem førstegangstestere er fortsatt uutført. Den manuelle planen bruker nå engelske spillbeskjeder. Ingen invitasjoner, pengeendringer, kvoteendringer eller ny automatisk kjøring er utført.

## Bevisfiler

- `unit.log`, `types.log`, `lint.log`, `build.log`: lokal kodekontroll.
- `local-production-first.log`, `local-development-first.log`, `timing-final.log`, `timing-lint.log`: nettleserforløp og den korrigerte testmålingen.
- `mobile-390.png`, `landscape-932.png`: visuelt kontrollerte mobile utfall.
- `candidate-ai.json`, `candidate-ai.log`, `production-compare.json`, `candidate-runtime.log`: avbrutt ekte AI-kontroll og sammenligning.
- `deploy.log`, `candidate-inspect.log`, `production.log`: Ready-kandidat og fortsatt gammel offentlig utgave.
