# Living Dungeon – gaver og ettergitte løfter

Dato: 28. september 2026. Spillkode: `64d6066`.

## Resultat

Kevin kan nå faktisk gi spilleren hammeren som gave, også når den allerede er lånt og ligger i sekken. En ny, eksplisitt avtalehandling gir eierskap og opphever giverens aktive returplikt for akkurat den tingen. Senere flytting gjør ikke gaven om til et lån. En gammel gjennomført retur beholdes som gjennomført, og et gammelt brudd beholdes som brudd. En senere, uttrykkelig ny returavtale gjelder fortsatt.

Spilleren kan også be en tilstedeværende person ettergi ett konkret aktivt løfte. Det avslutter forpliktelsen uten automatisk gave, gjenopprettet tillit, vennskap eller passering. Tilstanden «Released by agreement» skilles fra «Kept» og «Broken». Retur og nytt lån bruker de eksisterende handlingene og fungerer som før.

Giveren må være den faktiske kjente eieren, være til stede og kunne samtykke. Man kan ikke avtale dette med en bundet eller beseiret person eller midt i en pågående kamp. Det er et forsøk som kan avslås. Ved avslag skifter verken eierskap eller returplikt, og en senere akseptreplikk leses ikke som om forsøket lyktes.

Ved en gave fra Kevins hender må spilleren først nå ham langs den kontrollerte banen; overleveringen vises i rommet. Er tingen allerede båret, flyttes den ikke på nytt. Inspeksjon, journal, Tillys faktagrunnlag, kort opplesning og avslutning bruker samme resultat. Hammerbeskrivelsen slutter å love en fremtidig gave etter at den faktisk er gitt.

## Historikk og lagringer

Dette er en ny eksplisitt handling i dagens v9, ikke en omskriving av gamle hendelser. Gavefeltet opprettes bare når handlingen gjennomføres. Tidligere replikker om en gave får aldri eierskifte ved innlasting. Seks v9-journaler ble fanget før endringen: butikkankomst, aktivt lån, retur, nytt lån, bare gaveord og reparert rampe. Alle gjenskapes med identiske verdenshasher. De eksisterende eldre regresjonsdataene består også.

Ingen brukerlagring er åpnet eller endret. Nettleserprøvene bruker egen øving, med en separat kontrollverdi som beviser at hovedekspedisjonen ikke overskrives. Gaver og ettergivelser overlever også komprimert journal og reload.

## Kontroller

- `unit-final.log`: alle 267 daværende `journey-*.test.ts`-tester bestått.
- `agreement-final.log`: 24 målrettede avtale-/dialogtester bestått etter siste presisering, inkludert én ny prøve av flere samtidige forpliktelser. Disse overlapper den fulle pakken; totalt 268 ulike enhetstester er dekket.
- `browser-final.log`: 24 av 24 aktive lokale nettleserkombinasjoner bestått i Chromium og WebKit med iPhone-visning; fire ekte API-prøver er eksplisitt opt-in og ble hoppet over lokalt. Dekker gave/ettergivelse, overlevering, historikk, tale og avbrudd. Den tidligere runden med seks gavekontroller telles ikke dobbelt.
- `build-final.log`, `types-final.log`, `lint-final.log`: produksjonsbygg, TypeScript og ESLint kontrollert; `git diff --check` rent.
- Inspeksjon og journal er visuelt gjennomgått på desktop og mobil. Skjermbilder finnes under `local/` og `final/`.

Første nye enhetstestrunde hadde to feil i testoppsettet: API-kallet manglet Origin og brukte feil testautorisasjonsformat, og kampeksemplet beholdt Kevins vennlige tilstand som gjør ham ikke-angripende. Disse ble korrigert. De innleste JSON-fixturene trengte også eksplisitt `unknown`-type før den allerede validerte Save-typen; ingen lagringsformatendring var nødvendig.

## Publisert og kontrollert med ekte AI

Utgaven er Ready på [delveworn.app](https://delveworn.app/living-dungeon), kode `64d6066`, Vercel `dpl_FNHkB9AHgd2G2jVNbyJ29wug9RmX`, [utgaveadresse](https://delveworn-ovpatp6e7-crypto-mickle.vercel.app). Identitet og domenepromotering er bekreftet i `production-inspect.log` og `promote.log`.

`public.log`: **13 offentlige kontroller bestått**, tre eksplisitt inaktive API-/nettleserkombinasjoner hoppet over. Den virkelige AI-prøven på iPhone-WebKit gjorde to forespørsler i en sammenhengende øving: først ga Kevin den lånte hammeren permanent med riktig `agreement/gift`, deretter svarte Tilly med `reflect` at lånet var blitt en gave og returplikten var avsluttet. Det siste svaret brukte ingen tur og endret ingen eierskap. Begge strukturerte svar og mobile skjermbildet finnes under `public/journey-item-agreements-re-2ef20-ithout-inventing-a-new-loan-small-iphone-webkit/`; `gift.json` og `recall.json` dokumenterer de faktiske AI-svarene.

Alle seks gave-/ettergivelseskontroller og seks lydregresjoner bestod på den publiserte utgaven. Ingen ny tale-API-forespørsel var nødvendig i denne pakken: disse lydprøvene kontrollerer rekkefølge, forsinkede pakker og avbrudd, mens ekte Marin allerede ble kontrollert i den foregående talerettelsen samme dag. Den offentlige gaveinspeksjonen er visuelt gjennomgått.

## Avgrensning og videre arbeid

Den nye gavehandlingen er giver-NPC → spiller for eksisterende portable ting med kjent eier. Dette er ikke et generelt marked, valgfri eierskifteøkonomi eller samtykke basert på spillerens egen påstand. En ting som bare flyttes er fortsatt en fysisk overføring. NPC-replikker kontrolleres i tillegg for noen tydelige uriktige gave-/ettergivelsespåstander; det er ingen garanti for å oppdage alle språklige varianter.

Gamle brudd slettes ikke, og tillit blir ikke automatisk bedre bare fordi et løfte ettergis. Mer individuell forhandlingsatferd, NPC-til-NPC-gaver, varig følgeavtale, sidegrener, førstegangstesting og fysisk iPhone/VoiceOver er fortsatt senere arbeid. Stemmetuning og lydbuffer er beholdt; ingen nye turbekreftelser er innført.
