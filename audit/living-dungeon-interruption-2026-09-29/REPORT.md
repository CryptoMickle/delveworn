# Living Dungeon: forklar avbrutte planer i rommet

29. september 2026. Avgrenset oppfølging av brukerens «Fortsett».

## Leveranse

**Publisert på delveworn.app:** kildecommit `a046a07`, Ready-deployment `dpl_1226kkruMCS7xx1xUTGgqbe3GtFP`. Kandidat: `https://delveworn-8tactcdt5-crypto-mickle.vercel.app`. Promotering og domenets kobling til riktig deployment er bekreftet (`promote.log`, `public-inspect.log`).

Et faktisk brudd ble reprodusert: åpne porten, vent, støtt den med planker. Gary lukker porten under ventingen, så støttehandlingen blir blokkert. Den gamle avspillingen viste åpning og lukking, men endte med «Finished» uten å vise hvorfor resten av planen stoppet. Spillmotoren hadde allerede den riktige forklaringen i loggen.

- Rommet viser nå en avsluttende «Plan stopped»-forklaring etter de hendelsene som faktisk skjedde. En blokkert handling får ingen oppdiktet animasjon eller ekstra tur.
- Forklaringen blir stående under rommet etter «Done», også når spilleren hopper over avspillingen. En senere vellykket plan fjerner den gamle stoppstatusen.
- Ved mislykket plassering eller utløsning av en nylaget bjelle med snor brukes den faktiske beskjeden om hvor gjenstanden ble værende. Ingen lyd animeres når utløsningen feiler.
- En enkelt mislykket handling får en nøytral sluttstatus uten en oppdiktet årsak eller påstand om andre hoppede trinn.
- Den visuelle mobilkontrollen avdekket at «Materials» kunne tegnes over og fange trykk på den faste handlingsmenyen ved større tekst. Rommets lag er nå avgrenset slik at mobilmenyen ligger over.

Dette er presentasjonsendringer. Spillmotor, planer, risiko, turbruk, figurenes sluttposisjoner, lagringsformat, AI/tale og Marin-oppsett er ikke endret.

## Kontrollbevis

- Fire nye enhetstester feilet før rettingen (`before.log`) og består etterpå (`unit-final.log`).
- 56 unike enhetstester består: 25 for avbrudd, romhendelser og byggesekvenser (`unit.log`) og 31 for handlingsminner, materialrekkevidde og figurbevegelser (`related.log`).
- 18 lokale Chromium/WebKit-tilfeller består, også etter siste lagretting (`browser-final.log`). Omfatter blokkert sekvens → replay → reload → korrigert sekvens, to forskjellige byggefeil, 320×568 og 740×360 med større tekst, pause/hastighet, tale/reddning/bygging og faktisk motslag etter bom.
- Stablingsfeilen ble først bekreftet med en feilende WebKit-test som traff materialmenyen i stedet for mobilmenyen (`stacking-before.log`). Den samme kontrollen og bruk av replay består etter rettingen.
- TypeScript, ESLint, `git diff --check` og produksjonsbygg består (`types-final.log`, `lint-final.log`, `deploy.log`).
- Ti offentlige Chromium/WebKit-tilfeller består etter publisering (`public.log`); ferdigstatus og større tekst er også visuelt kontrollert på produksjonsbildene.
- Referanser til lokale skjermbilder finnes i `local-final/`. Produksjonsbilder er bevart som [normal mobiltekst](public-mobile-stopped.png) og [større mobiltekst](public-mobile-large-text.png). Mobilportrett, landskap og større tekst er visuelt inspisert; ingen avklipping av den nye forklaringen i disse visningene.

Nettleserne brukte nye syntetiske øvingslagringer, fast tilfeldighet og simulerte tolkningssvar, med den virkelige spillmotoren. Urelaterte lagringsnøkler ble beskyttet med kontrollverdier. Replay og reload ble kontrollert mot uendret lagring, og den avbrutte portsekvensen brukte fortsatt nøyaktig to turer. Ingen brukerlagring ble åpnet eller endret. Ingen virkelige AI-, STT- eller TTS-kall i denne pakken.

## Gjenstående kontroll

Fysisk iPhone med engelsk mikrofon, hørbar tale, tastatur, rotasjon, skjermlås og VoiceOver er ikke utført. Fem førstegangstestere er heller ikke gjennomført. Nettlesertestene erstatter ikke dette. Kontrollene her dekker den avgrensede feilen; de er ikke en ny full gjennomspilling av alle rom. Heartbeat forblir PAUSED.
