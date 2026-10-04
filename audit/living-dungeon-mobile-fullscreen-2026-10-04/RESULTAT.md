# Mobil fullskjerm og liggende romvisning

Dato: 4. oktober 2026. Spillkode: `6449285` (inkluderer `a881560`). **Status: publisert på delveworn.app, READY/production og offentlig kontroll bestått.**

## Levert funksjon

- Egen liggende mobilvisning med rommet til venstre og tilstand, utfall og betjening til høyre. Romgrafikken får høyde 252,7 / 267,7 / 197,7 CSS-piksler ved 667×375 / 844×390 / 844×320. Utgangspunktet var 158,7 piksler i disse prøvene. Dette er målte nettleserprofiler, ikke fysisk iPhone.
- Rotasjon beholder skriveutkast, valgte paneler og lagringer. Større tekst kan rulles; paneloverskrift/tilbake og handlinger kan nås. Materiallisten flyter innenfor høyrespalten.
- Synlig område følger `visualViewport` når nettleserlinjer/tastatur endrer det. Pinch zoom blir ikke tvangsomgjort til mindre innhold. Skjermutsparing og hjemindikator får safe-area-avstand, også på installasjonssiden.
- Fullscreen bruker faktisk standard- eller WebKit-funksjon når nettleseren tilbyr den. Knappen følger faktisk inn-/utgang. Avslag eller manglende funksjon gir forståelig hjelp og lenke til Hjem-skjerm-oppsett. Dialogen beholder riktig fokus.
- Living Dungeon har egen manifest og Hjem-skjerm-inngang. `scope: /living-dungeon` omfatter også eldre fire-roms-reiser på rotadressen. Andre Delveworn-spills manifest er uendret. Installert visning viser ikke en misvisende Fullscreen-knapp.
- Fra installert inngang åpnes den valgte reisen i romvisning uten å overskrive tidligere visningspreferanse. En ny installert økt uten preferanse velger romvisning. Et uttrykkelig lagret Page view-valg respekteres ved vanlig direkte åpning.
- Hjem-skjerm-oppsettet tilbyr sikkerhetskopi og eksplisitt gjenoppretting. Eksport bevarer råstrenger for åtte kjente spill-/øvingsplasser og gjenkjente avslutninger; kontoverdier og andre spill eksporteres ikke. Filvalg er bare forhåndsvisning. Import skriver til tomme plasser, bevarer identiske kopier og avviser hele pakken ved en forskjellig eksisterende lagring. Nyinnlagte verdier rulles tilbake ved skrivefeil uten å slette en senere endring fra en annen skriver.

## Kontrollbevis

| Kontroll | Faktisk resultat |
| --- | --- |
| Overføring av lagringer | 16 enhetstilfeller består; alle støttede versjoner v1–16, arkiver og origin-kopier. En utvidet origin-kontroll består også. |
| Fullskjerm | 10 lokale tilfeller består på desktop Chromium og liten iPhone WebKit: standard, prefiks, avslag, manglende API, installert visning/metadata. API-er er simulert. |
| Landscape | 14 lokale tilfeller består på Android Chromium og liten iPhone WebKit, inkludert 3 størrelser, rotasjon, 200 % tekst, resultat/avspilling og simulert tastatur/pinch. |
| Installasjon/import | 16 lokale tilfeller består på desktop Chromium og liten iPhone WebKit. Eksport, forhåndsvisning, eksplisitt restore, kollisjon, ugyldig fil, gammel øving og visningspreferanser. |
| Eksisterende rom-/taleflyt | 12 lokale tilfeller består: innføring, paneler, utkast, avslag/delvis utfall, reise, Escape/Stop og tom tale. |
| Siste scope/safe-area-rettinger | 26 berørte fullskjerm-/installasjonstilfeller består på nytt. Dette er gjentakelser av tilfeller ovenfor. |
| Kode | TypeScript, målrettet lint, `git diff --check` og lokalt produksjonsbygg består. Kandidatbygget med siste CSS/manifest-retting består også. |

Totalt **52 unike lokale nettlesertilfeller**, pluss 16 enhetstilfeller. Root har visuelt vurdert WebKit-rom ved 844×390, liten liggende telefon, stor tekst, simulert tastatur, fullskjermhjelp og installasjon/import. Install-/landscape-agenter har også vurdert sine skjermbilder. Første testfeil er beholdt: nestet Next-manifest ble ikke servert og ble erstattet med statisk manifest; WebKit krevde eksplisitt fokusretur. Visuell kontroll fant for svak lenkekontrast, som er rettet. Sluttgjennomgangen fant scope-grensen for eldre reiser og manglende toppavstand på installasjonssiden, som er rettet.

Alle spillforløp og lagringer er syntetiske. API-trafikk er avskåret eller besvart kontrollert. **Ingen betalende AI-, STT- eller TTS-kall. Ingen brukerlagring åpnet eller endret.** Marin, modeller, kvoter og spillregler er uendret.

## Safari-grense og offisielt kildegrunnlag

Dette skjuler ikke Safari-linjene med CSS. iPhone støtter ikke pålitelig fullskjerm for vilkårlig HTML i en vanlig Safari-fane. Den separate Hjem-skjerm-nettappen er veien til visning uten Safari-adresse-/fanefelt. Systemets statuslinje/hjemindikator og mikrofontillatelse kan fortsatt finnes. Funksjonsdeteksjon brukes slik at nye nettlesere kan tilby native fullskjerm når den faktisk finnes.

Kilder kontrollert 4. oktober 2026:

- [Apple: Add a website icon to your Home Screen](https://support.apple.com/guide/iphone/iphea86e5236/ios): Add to Home Screen / Open as Web App.
- [WebKit: iPhone Fullscreen API issue 206854](https://bugs.webkit.org/show_bug.cgi?id=206854): gjeldende iPhone-grense.
- [WebKit Safari 16.4](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/): standard fullskjerm for iPadOS/macOS.
- [WebKit Safari 17.2](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/): cookies kopieres ved installasjon; øvrig lagring kopieres/deles ikke automatisk med nettappen.
- [W3C Web App Manifest – navigation scope](https://www.w3.org/TR/appmanifest/#navigation-scope): samme origin og prefiks på URL-sti.

Sikkerhetskopier synkroniseres ikke automatisk. Uleselige originaler eksporteres uendret, men automatisk import avvises. Import krever den nye versjon 1-pakken, ikke eldre enkeltreise-filer uten entydig plass. Grenser: 2 MiB per rålagring, 24 MiB per fil og 40 oppføringer. Overskridelser avvises uten endring.

## Gjenstående fysisk kontroll

Fysisk iPhone-installasjon, Files-filoverføring, Safari-linjer og systemtastatur, mikrofon, hørbar Marin, ekko, VoiceOver og førstegangsspiller er **uutført**. [Sjekkpunkter](MANUELLE_KONTROLLER.md). Nettleseremulering dokumenterer ikke disse forholdene eller at spillet er blitt gripende for mennesker.

## Publisering

Første publiseringsforsøk returnerte `Not authorized`. Eksisterende CLI-innlogging, korrekt team og prosjekttilgang ble deretter bekreftet. Ordinært nytt deploy-forsøk ble akseptert og kandidaten ble ferdig bygget. Ingen endring av innlogging, abonnement, beskyttelse eller produksjonsalias ble brukt for å omgå avvisningen.

Kandidatkontroll gav HTTP 200 og riktig installasjonsside, backup, manifest, viewport og Apple-metadata. Deretter ble `https://delveworn-bt66x58hd-crypto-mickle.vercel.app`, deployment `dpl_7HB69uePyyqyfmHdEjiaoy1QE3qc`, promotert og bekreftet som READY/production på `https://delveworn.app`.

**40 offentlige nettlesertilfeller består** på desktop Chromium og liten iPhone WebKit: fullskjerm, installasjon/import og liggende visning. Den første offentlige romskjermdumpen ble tatt før bildene var lastet; den er beholdt som `public-before-art-loaded.png` og brukes ikke som visuell godkjenning. Testen venter nå eksplisitt på dekodet rom- og figur-/Tilly-grafikk. De seks berørte offentlige størrelsesprøvene består på nytt. Disse seks er gjentakelser, ikke nye unike tilfeller.

Root har kontrollert de nye offentlige bildene ved 667×375, 844×390 og 844×320 samt fullskjermhjelp og importskjerm. Ingen ny produktkode var nødvendig etter publisering; det siste tillegget skjerper bare testen og kontrollbeviset.
