# TV-vurdering for Living Dungeon

Dato: 4. oktober 2026. Dette er en plattformvurdering, ikke en ferdig TV-app eller en utstyrsprøve.

## Anbefalt første prøve

Bruk dagens romvisning på TV via skjermdeling fra telefon eller datamaskin. Mikrofonen blir på enheten som kjører spillet. Gjennomfør én avgrenset prøve fra sofaen med TV-lyden på: oppstart, egen idé, avbrudd mens Tilly svarer, rombytte, pause og retur. Kontroller ekko, lesbarhet på avstand og om spilleren faktisk slipper å hente enheten under vanlig spilling. Denne fysiske prøven er uutført.

- [Apple beskriver AirPlay og skjermspeiling til Apple TV](https://support.apple.com/en-ca/guide/tv/atvbf2be9ef7/tvos).
- [Google beskriver casting av Chrome-faner](https://support.google.com/chrome/answer/3228332?hl=en).

Dagens nettleserimplementasjon må ikke beskrives som en installérbar Apple TV-/Google TV-app. En telefon som separat mikrofonkontroll for en TV-app er en mulig senere arkitektur; slik synkronisering er ikke bygget.

## Apple TV

Apple dokumenterer lydopptak i tvOS 17 og nyere via Continuity fra iPhone/iPad og Bluetooth-mikrofon, med ekkokansellering. Dette støtter en mulig egen tvOS-app, men dokumenterer ikke at dagens app kan hente en kontinuerlig mikrofon fra Siri Remote. Ikke bygg plan eller brukerforventning på en slik antakelse.

Kilde: [Apple WWDC: Enhance your app for Apple TV](https://developer.apple.com/videos/play/wwdc2023/10256/).

## Google TV / Android TV

Dette er TV-plattformen; Google Play er distribusjonsbutikken. Googles dokumentasjon beskriver mikrofoner i enkelte kontrollere, men ingen generell garanti for kontinuerlig appstyrt opptak fra enhver fjernkontroll. `android.hardware.microphone` må ikke være et påkrevd installasjonskrav for TV. Plattformens SpeechRecognizer er uttrykkelig ikke beregnet på kontinuerlig gjenkjenning; det sier ikke at eget opptak og transkripsjon, slik spillet bruker, er umulig.

- [TV hardware](https://developer.android.com/training/tv/get-started/hardware)
- [SpeechRecognizer](https://developer.android.com/reference/android/speech/SpeechRecognizer)
- [TV-distribusjon i Google Play](https://developer.android.com/training/tv/publishing/distribute)
- [TV-kvalitetskrav](https://developer.android.com/docs/quality-guidelines/tv-app-quality)

## Beslutningsgrense

Tale kan være hovedbetjening, men en TV-versjon trenger også enkel fjernkontrollbetjening for tillatelser, mikrofonproblemer, pause og spillere som ikke vil snakke. Googles kvalitetskrav omfatter D-pad-navigasjon. Ingen butikkregistrering, konto, abonnement eller publisering til TV er foretatt. Ikke utvid til en ny app før den avgrensede sofaprøven har vist at betjeningen fungerer og mikrofonvalget er testet på faktisk utstyr.

Ingen fysisk TV, Siri Remote, Google TV-fjernkontroll eller telefonmikrofon er kontrollert i denne leveransen. Kildene er offisiell dokumentasjon, lest 4. oktober 2026; API-tilgang må kontrolleres igjen ved faktisk appimplementering.
