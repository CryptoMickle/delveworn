# Tilly – jevnere talestart og riktig replikkrekkefølge

Dato: 28. september 2026. Spillkode: `670fc89`.

## Årsak og endring

Brukerens to feil ble gjenskapt før endringen. Opplesningens tekstutvalg sorterte NPC-svar foran spillerens spørsmål etter en viktighetsscore. Samtidig ble hver ankomne PCM-pakke sendt direkte til lydkortets tidslinje, med bare 40 ms sikkerhetsmargin. En kort første pakke kunne dermed bli en isolert stavelse før neste pakke kom.

- Viktighet bestemmer fortsatt hvilke hendelser som får plass i et kort svar, men de valgte linjene leses i opprinnelig hendelsesrekkefølge. Spørsmål, svar og oppfølgingsspørsmål bytter ikke lenger plass.
- Spilleren bygger opp 0,5 sekunder lyd ved faktisk avspillingshastighet før oppstart. Det er lydmengde, ikke et påtvunget halvt sekund veggklokkeventing. En ferdig kort replikk kan begynne straks den er komplett.
- Små nettverkspakker samles i større blokker som legges sammenhengende på én lydklokke. Hvis strømmen faktisk går tom, bygges 0,8 sekunder lyd opp før neste start i stedet for en rekke små restarter.
- Stopp og ny avspilling isolerer hver sin strøm. Forsinkede pakker fra et avbrutt svar kommer ikke inn i neste svar.

Marin, modellen, den eksisterende pitchøkningen, hastigheten og forkortingen av lange pauser er beholdt. Ingen spillregler, lagringsformat, turnkostnader eller bekreftelser er endret. Opplesning fortsetter å kunne starte mens romanimasjonen pågår.

## Kontrollbevis

- `before.log`: begge produktfeil gjenskapt i nettleseren før rettelsen. NPC-svaret kom før spørsmålet; den første korte lydpakken begynte uten buffer.
- `unit.log`: 46 enhetstester bestått, inkludert lydprøver, korrekt rekkefølge og bevaring av samtlige PCM-prøver.
- `browser.log` og `playout-final.log`: 50 ulike scenario/nettleser-kombinasjoner bestått lokalt i Chromium og WebKit med iPhone-visning. Dekker forsinkede småpakker, avbrutt start, ny avspilling, tale parallelt med handling, rotasjon, gange, inspeksjon, feil og uendrede lagringer.
- Første fulle nettleserrunde hadde to feil fordi den nye testen lette etter «Stop voice» mens buffering bruker «Cancel voice». Testselektoren ble rettet, og begge nettleserne bestod. Fire allerede beståtte kontroller ble også kjørt på nytt; de telles ikke dobbelt.
- `types-final.log`, `lint-final.log`, `build.log`: TypeScript, ESLint og produksjonsbygg bestått. `git diff --check` rent.
- `harness-invocation.log` er et innledende kall fra feil katalog som ikke kjørte tester; det regnes ikke som en produktfeil eller kontroll.

## Publisert og etterkontrollert

Utgaven er publisert på [delveworn.app](https://delveworn.app/living-dungeon), med kode `670fc89`. Vercel bekrefter Ready og at produksjonsdomenet peker på `dpl_CrCD9ZkVqe3bmDzRzWcKbQstr1XJ`, [utgaveadressen](https://delveworn-6kspkiypn-crypto-mickle.vercel.app). Se `deploy.log`, `promote.log` og `production-inspect.log`.

`public.log`: **12 av 12 offentlige kontroller bestått**. Dette inkluderer to faktiske Marin-synteser av en fast øvingssamtale, én i Chromium og én i WebKit med iPhone-visning. Kontrollene bekrefter en enkelt taleforespørsel, at alle lydkilder fullføres uten stopp, og at største planlagte opphold mellom lydblokkene er under 2 ms. Kontrollene av rekkefølge, forsinkede småpakker, avbrutt start, rotasjon og tale parallelt med handling bestod også.

Skjermbilder av den fullførte ekte opplesningen er visuelt gjennomgått i begge nettlesere og ligger i `public/journey-voice-playout-real-bca9c-ock-from-its-buffered-start-*/real-readback.png`. Testinstrumenteringen måler nettleserens faktiske AudioBufferSource-tidspunkter; den er ikke brukertelemetri. Testvedlegg med lydklokke sendes til Playwright-reporteren; standard list-reporter beholder ikke disse vedleggenes JSON, så rapporten angir de kontrollerte grensene fremfor ubevarte eksakte måleverdier.

## Avgrensninger

Lydklokken og faktiske samples kontrolleres i nettleseren. Dette er ikke en akustisk lyttetest på en fysisk iPhone. En lengre nettverksstans kan fortsatt gi en pause; denne endringen hindrer ikke nettverksbrudd. Den korte bufferen beskytter oppstart mot små, ujevne pakker uten å vente på hele replikken.

Kontrollene bruker separate øvingskontekster og faste testreplikker. Brukerens produksjonslagring er ikke åpnet eller endret. OpenAI-dokumentasjonen bekrefter støtte for [strømming av tale](https://developers.openai.com/api/docs/guides/text-to-speech); ingen leverandør-, modell- eller stemmebytte var nødvendig.
