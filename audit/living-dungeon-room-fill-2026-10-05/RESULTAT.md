# Mer romflate på liggende mobil

Dato: 5. oktober 2026. Spillkode: `86829d4`. **Publisert på delveworn.app; offentlig sluttkontroll bestått.**

## Endring

Brukerens bilde viste bortkastet høyde over rommet. Den gjentatte spilltittelen og kameraets egen rad er fjernet fra liggende mobilvisning. Helse, Help og View ligger øverst i høyrespalten. View åpner zoom, Fit, Fullscreen og Page view uten å krympe rommet. Rommet spenner over hele venstre side, og størrelsen beregnes ut fra den faktisk målte romoverskriften og tilgjengelig skjermflate.

Romgrafikken beholder 1,5:1-proporsjonen og alle ytterkanter. Ingen nye ruter, zoom ved oppstart, cropping eller endret bevegelse. Den kompakte visningen gjelder liggende flater opptil 1400×600 CSS-piksler, inkludert brukerbildets skjermforhold. View lukkes ved handling/fokus utenfor, Escape og rotasjon til stående; fullskjermhjelpen beholder korrekt fokus.

## Målte resultater

WebKit-profil, romgrafikk uten egen overskrift:

| Skjerm | Før, høyde | Nå, høyde | Nå med simulerte 44 px sideutsparinger og 21 px bunnavstand |
| --- | ---: | ---: | ---: |
| 667×375 | 252,7 | 318,0 | 259,3 |
| 844×390 | 267,7 | 356,8 | 335,8 |
| 844×320 | 197,7 | 286,8 | 265,8 |
| 1280×591 | Ikke målt i denne førkontrollen | 559,1 | 538,1 |

Ved 844×390 er rommet omtrent 33 % høyere. Kontrollene krever minst 90 % av maksimalt mulig rom med bevarte proporsjoner; målte mobilprofiler oppnår 98,8–99,6 %. Smale skjermer med store sideutsparinger kan fortsatt ha nødvendig luft over/under rommet fordi bredden begrenser størrelsen.

## Kontroll

- 26 unike lokale landscape-tilfeller består på Android Chromium og liten iPhone WebKit. Fire størrelser, vanlig/installert visning, safe areas, direkte trykk på Gary/Milo/dør/fakkel, informasjon og materialer, rotasjon, 200 % tekst, skriveutkast, avspilling/utfall, simulert tastatur, View, Escape og fullskjermhjelp.
- 16 lokale fullskjerm-/romvisningstilfeller består på desktop Chromium og liten iPhone WebKit. Innføring, lagringsbevaring, avslag/delvis utfall og fokus.
- 2 kameraregresjoner består: zoom, endret gåretning og talestyrt Stop ved riktig synlig posisjon. Tale er simulert.
- TypeScript, målrettet lint, diffkontroll og produksjonsbygg består.
- Root har visuelt vurdert lokal visning ved 844×390 og 1280×591, den nye View-menyen og liten installert WebKit-visning med simulerte innhakk. Ingen konsollfeil i den valgte lokale nettleseren.

Første akseptansefeil er beholdt: en fast grense på 22 px luft over rommet var feil for en smal skjerm med innhakk. Testen beregner nødvendig sentrering fra faktisk tilgjengelig plass. Gjennomgang fant at View kunne dekke paneler og beholde skjult tilstand etter rotasjon. Begge produktfeil ble rettet før publisering og kontrolleres i egen test.

API-trafikk er avskåret eller simulert i egne syntetiske testøkter. Ingen betalte AI-, STT- eller TTS-kall. Ingen brukerlagring åpnet eller endret. Spillregler, Marin, modeller og kvoter er uendret.

## Publisering og gjenstående kontroll

Kandidat `https://delveworn-iekgu0wwy-crypto-mickle.vercel.app`, deployment `dpl_CMDx7ft8SHFVWZhmrbzj3HaRSmfz`, ble bygget, kontrollert med HTTP 200 og promotert. `vercel inspect https://delveworn.app` bekrefter samme READY/production-versjon.

**42 unike offentlige nettlesertilfeller består**, inkludert hele layoutmatrisen, rotasjon, View/fokus, fullskjerm og eksisterende romvisning. Første kjøring gav 40 bestått og to feil i testens sentreringsberegning på desktop Chromium ved 667×375. Desktop-rullefeltet bruker 15 px og ble ikke trukket fra tilgjengelig bredde. Testen bruker nå den faktiske bredden frem til sidekolonnen; kravet om minst 90 % utnyttelse er uendret. De to berørte kontrollene består på nytt. Ingen produktendring etter publisering var nødvendig.

Root har visuelt kontrollert ferdig lastet offentlig romgrafikk ved 844×390 og den første smale desktop-kontrollen. Offentlige WebKit-bilder ved 844×390 og 1280×591 er arkivert sammen med lokale safe-area-bilder og alle kontrollresultater. Syntetisk innhakk, tastatur og fullskjerm-API er testoppsett, ikke fysisk utstyr.

Fysisk iPhone/Safari, faktiske nettleserlinjer og skjermtastatur, mikrofon, hørbar tale og VoiceOver er fortsatt uutført. Denne leveransen forbedrer bruken av skjermflaten; den endrer ikke Safari-plattformens fullskjermgrenser.
