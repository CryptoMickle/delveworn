# Flere sammenhengende spilltester — 6. oktober 2026

Tre påviste problemer er rettet og publisert på [delveworn.app](https://delveworn.app). Spillkode: `ca364912d4cfb6a2139d72e30e395fcc9b115f9c`. Publisert kandidat: `delveworn-o0ublgxtn-crypto-mickle.vercel.app`, `dpl_86zJzCsyMZMzH1iJoeNJ2AovjnsP`, READY/production. Den offentlige adressen er kontrollert etter publisering. [Publiseringsbevis](PUBLISHED.json).

## Hva spilltestene fant og endret

1. **Gjenstander til oppbevaring kunne bli sittende hos en NPC.** Etter at Overseer faktisk hadde gitt spilleren Control seal, kunne spilleren legge det hos ham, dra til heisen og returnere uten å ha en gyldig forhandlet tilbakelevering. Ny `return-held`-handling gjelder én intakt, flyttbar ting hos en tilstedeværende NPC som ikke eier den. NPC-en kan avslå. Ved tillatelse kommer spilleren nær holderen og får tingen i satchel, med samme eier, historikk og forpliktelser. Dette er også kontrollert for Thuds gitte harness og et lånt seal hos Thud. Gammel `handover` og tidligere utfall er bevart.
2. **Gnua flyttet tilbake til start etter ridning og gjenbesøk.** Den faktiske endeposisjonen etter nye merkede ride-/avstignings-/elvehandlinger følger nå med til neste besøk. Gamle umerkede handlinger og eldre v1-returer gir fortsatt nøyaktig samme historiske verden. Det nye posisjonsfeltet oppstår først etter en slik ny handling; ingen eksisterende lagring er omskrevet.
3. **Returen fra elva var delvis skjult på den minste mobilprofilen.** Når begge støttene er borte, må spilleren krysse, klatre og reise. Journey viser nå returhandlingen først, med faktisk samlet sjanse og turkostnad for fullføring. I kontrolltilfellet er dette 35 % / tre turer. Det står uttrykkelig at planen stopper ved feil; individuelle delrisikoer og forklaringer finnes under Return details. Et mislykket klatresteg etter vellykket kryssing bruker to turer totalt og reiser ikke. De faktiske motorutfallene er uendret.

Originale feil, korrigerte testantakelser og kompatibilitetsgrenser er dokumentert i [REPRODUCTIONS.md](REPRODUCTIONS.md). Et uendret eldre dyreforløp er kontrollert mot SHA-256 `23c6be54844707d6244f37ee9ca6201a3734ad9f46e5fdf0077523fb9ff7e7b7`.

## Hva som ble spilt gjennom

De nye testene følger blant annet ventende Milo gjennom besøk i arkivet, en forespørsel om en fraværende hjelper, en pauset kø og faktisk gjenforening. De kontrollerer at et gammelt forslag ikke gjenoppstår når spilleren ombestemmer seg eller reiser mens Tilly tenker, og at en annen kølagt intensjon ikke forsvinner. Andre forløp følger tilbakelevering med avslag og nytt forsøk, brukte/ødelagte materialer, risikabel retur med både vellykket og mislykket delsteg, samt ridning og senere gjenbesøk. Reise og eierskap kontrolleres mot faktiske registrerte handlinger og etter innlasting på nytt.

Dette er forfattede, automatiserte spillerforløp med syntetiske lagringer og simulerte AI-svar. De måler ikke menneskelig innlevelse eller generell forståelse hos den virkelige modellen.

## Kontrollbevis

| Kontrollgruppe | Resultat og avgrensning |
| --- | --- |
| Nye motor-/integrasjonskontroller | 43 unike: 13 tidlige rom, 15 nedre rom, 15 discovery. |
| Relevant samlet regresjonsgruppe | 219/219. Gruppen inneholder 42 av de nye kontrollene og eksisterende tester. |
| Sent tilføyet custody API-kontroll | 1/1 med injisert leverandørsvar; ikke et betalende API-kall. |
| Lokal ny nettleserdekning | 12/12 over HTTPS mot produksjonsbygget. |
| Kandidat før publisering | 18/18: de 12 nye og seks eksisterende returkryssing-/flåteprøver. |
| Offentlig etterkontroll | De samme 18/18 består på delveworn.app. Overlapper kandidaten. |
| Typekontroll, avgrenset lint, produksjonsbygg | Består. |
| Visuell kontroll | Root og separat reviewer har kontrollert desktop-/mobilbilder; root har også kontrollert offentlige bilder. |

Antallene summeres ikke til et kunstig totaltall. [CHECK_GROUPS.json](CHECK_GROUPS.json) viser gruppering og overlapp. `unit.log`, `lower-api.log`, `browser-local-tls.log`, `browser-candidate.log` og `browser-public.log` inneholder kontrollresultatene. Før retting ga den korrigerte offentlige baselinegruppen seks beståtte og to reelle mobilfeil; `browser-baseline-corrected.log` er bevart. Den første nettlesergruppen hadde også feil i testoppsettet, som er forklart i reproduksjonsnotatet. Lokale HTTP-kjøringer feilet fordi produksjonens CSP oppgraderte testressurser til HTTPS; den vellykkede lokale kontrollen brukte en midlertidig lokal TLS-proxy uten endring av produksjonsheaderne. Kandidaten og offentlig side brukte normal HTTPS.

En sen test forventet feilaktig valgfritt køfelt på en enkelt, ukølagt forespørsel. Antakelsen er rettet; faktiske forespørsels-, effekt- og eierkontroller er beholdt. Første feil står i `lower.log`, vellykket omkontroll i `lower-api.log`. En overflødig regresjonskjøring ble stoppet og regnes ikke som ytterligere dekning.

## Bilder

[Visuell vurdering](VISUAL_REVIEW.md) beskriver hva bildene faktisk viser.

- [Før: delvis skjult returknapp](before-mobile-return.png)
- [Publisert: synlig mobilretur](public-mobile-return.png)
- [Publisert: individuelle returdetaljer](public-mobile-return-details.png)
- [Publisert: tilbakelevert seal med beholdt eier](public-desktop-seal-return.png)
- [Publisert: gnua på faktisk endeposisjon ved gjenbesøk](public-mobile-animal-revisit.png)

## Bevarte grenser og gjenstående kontroll

Ingen brukerlagringer eller produksjonsekspedisjoner er åpnet eller endret. Alle nettleserprøver bruker nye syntetiske profiler; sju andre syntetiske lagringsnøkler er kontrollert uendret. Historiske journaler, gamle formater og den ene hovedreisen er bevart. Marin, modeller, kvoter, finansiering og automasjonen er ikke endret. Ingen betalende AI-, tale- eller transkripsjonsprøver er utført i denne pakken.

Fysisk iPhone, mikrofon, hørbar Marin/lydeffekter, VoiceOver, TV og observasjon av faktiske førstegangsspillere er uutført. Chromium og WebKit med mobilmål erstatter ikke disse kontrollene. Generell fri AI-tolking er ikke bevist av de simulerte plannersvarene. Tidligere lukket prøveramme er ikke gjenåpnet.

Denne avgrensede bestillingen om flere spilltester er gjennomført. Den tidligere dokumenterte mobilresten for returknappen er løst. Neste eksisterende kontroll er fysisk Voice play og observasjon av en førstegangsspiller; eventuelle nye konkrete romlåser må følges fra faktisk rom og forespørsel. Det opprettes ingen ny ønskeliste her.
