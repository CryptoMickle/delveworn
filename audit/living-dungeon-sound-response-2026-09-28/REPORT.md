# Living Dungeon – Witness og taleoppstart, 28. september 2026

## Endringen

Et separat «ring den» brukte tidligere to bevegelsesrutiner: først undersøkelse av lyden, så rapportkuréren som satte Witness tilbake til sin opprinnelige posisjon. Den korrigerte motoren gir kuréren én sammenhengende, avstandsbegrenset rute til den faktiske lydkilden. Figuren beholder sluttposisjonen; rapporten forblir uleverert under distraksjonen. En sperret rute gir en forklaring uten påstått bevegelse. Etterpå fortsetter Witness fra sitt faktiske sted. Sammenhengende bygg-og-utløs, direkte ringing og separat fjernutløsning er kontrollert.

Nye reiser er v10. Aktive v4–v9-reiser får en ny `soundEntries`-grense etter alle eksisterende journalhendelser, inkludert pakket historikk. Bare senere handlinger får den nye responsen. Innlasting skriver ikke alene til lagringen. Sju v9-journaler ble frosset med verdenshasher før endringen; historiske utfall forblir identiske. Ferdige reiser oppgraderes ikke. Første frie vandring etter oppgradering kan ikke slå sammen en historisk hendelse over regelgrensen.

Taleoppstarten måler nå opplasting, autorisering, leverandørens svarhoder og første lyd separat, uten å legge replikkinnhold i målehodene. Hvis en PCM-forespørsel ikke har fått første lyd etter åtte sekunder, avbrytes den og kan forsøkes én gang til. Det andre forsøket må autoriseres mot eksisterende kvoter. Begge deler den opprinnelige 20-sekundersfristen; ventetiden økes ikke. Når lyd først er levert, gjentas ikke forespørselen. Avbrudd, sen respons fra første forsøk og kvoteavslag er testet. Tjenesten genererer bare lyd og kan ikke utføre spillhandlinger.

Marin, stemmeinstruksjoner, tempo, tonehøyde, klientens lydstartbuffer og replikkrekkefølge er uendret. Strømming med PCM følger [OpenAIs taledokumentasjon](https://developers.openai.com/api/docs/guides/text-to-speech). Det automatiske forsøket er vår avgrensede feilbehandling, ikke en garanti fra leverandøren.

## Kontroll

- Hele Journey-suiten: 343/343 enhetstester passerer. Inkluderer historiske lagringer, kontakt, materialer, hjelp/følge, rapporter, konstruksjoner, samtaleoppfølging og tale.
- Tale etter siste kodeopprydding: 16/16 passerer. Omfatter forsinkede svarhoder/første lyd, kansellering, kvote, global tidsfrist, sent førstesvar, ufullstendig strøm og ingen omstart etter første lyd.
- TypeScript og ESLint passerer.
- Lokalt: 24 beståtte nettleserkontroller (18 for bevegelse/bygging/rapport og seks for talerekkefølge, buffering og avbrudd), fordelt på Chromium og 320-pikslers iPhone/WebKit. Ekte nettjenester ble slått av i lokale tester, med eksplisitte opt-in-skip.
- Produksjonsbygg passerer. Visuell kontroll av Witness under/etter handlingen på desktop og mobil; figuren beholder riktig posisjon etter replay og reload. Rapportkortets kjente mobilhøyde står fortsatt på planen.
- Offentlig etterkontroll: 7/7 utvalgte kontroller passerer, én tilsiktet skip (ekte AI kjøres bare i iPhone-prosjektet). Fire lyd-/bevegelseskontroller, to ekte Marin-avspillinger, én sammenhengende AI-prøve med to forespørsler: «sett den ved Milo, ikke ring» og deretter «ring den». Den siste velger den eksisterende bjellefellen, flytter Witness og beholder rapporten som uleverert. Hovedlagringen var en urørt kontrollverdi.

Den første sperret-vei-testen hadde et åpent mellomrom ved høyre vegg, og feilet riktig. Den korrigerte testen tetter hele den lovlige gulvbredden. Den første nettlesertesten sammenlignet eksakte flyttall med avrundede CSS-verdier; kontrollen bruker nå en toleranse under 0,001 gulvenhet, med uendret eksakt lagringskontroll.

## Begrensninger og neste arbeid

Dette dokumenterer en avgrenset gjenoppretting og gir bedre sporbarhet for fremtidige taleproblemer. Den tidligere leverandør-/nettverksforsinkelsen er ikke påstått permanent eliminert. Målingene i svarhodene gjelder serverens vei til første lydrespons, ikke hele tiden fra mikrofonopptak til hørbar tale. Fysisk iPhone/VoiceOver og bredere latensutvalg gjenstår. Hvert faktisk nytt leverandørforsøk kan bruke kapasitet og pådra seg normal API-kostnad; det er derfor kvotert.

Neste pakke i arbeidsplanen er tydeligere grafikk for konstruksjoner ut fra reelle materialer/funksjoner, deretter mer kompakt rapportstatus på liten mobil og synlig avstand mellom Gary og spilleren. Disse eksisterende presentasjonsproblemene er ikke endret her.

Ved en eventuell tilbakerulling må v10-lagringer fortsatt kunne leses. Ikke legg blindt tilbake en gammel v9-klient etter at spillere har fortsatt med v10; bruk en kompatibel rettelse eller behold v10-leseren.

## Publisert og etterkontrollert

- Kode: `bc9e18a`.
- Aktivt domene: https://delveworn.app
- Utgave: https://delveworn-cq1ml46pg-crypto-mickle.vercel.app
- Vercel-id: `dpl_AQXNNq4gCo1JDxKc5cuP9VNT3Epz`, bekreftet **Ready** etter promotering.
- Forrige utgave: `dpl_2ej5TvrV7dz2wwuzK5tYVrr6Xecp` / `delveworn-h0b7ecwc1-crypto-mickle.vercel.app`. Se v10-forbeholdet om tilbakerulling over.

| Ekte Marin-prøve | Server til første lydrespons | Forsøk | Kontroll |
| --- | ---: | ---: | --- |
| Kandidat, fast øvingsreplikk | 1,543 s | 1 | HTTP 200, 355 288 PCM-byte; hele overføringen tok 3,055 s |
| Publisert, Chromium | 1,592 s | 1 | 18 lydbiter på sammenhengende lydklokke, ingen avbrudd |
| Publisert, iPhone/WebKit | 0,688 s | 1 | 14 lydbiter på sammenhengende lydklokke, ingen avbrudd |

Tallene er tre enkeltprøver, ikke p95 eller et løfte om responstid. Ingen av disse trengte et andre leverandørforsøk. Automatisk gjenoppretting er bekreftet i kontrollerte tester med forsinkede svar, ikke fremtvunget som en feil hos OpenAI. Første-lyd-målingen sier heller ikke når brukeren trykket opptak eller faktisk hørte første ord.

## Bevisfiler

- `unit.log`, `speech-final.log`, `blocked-final.log`, `types-final.log`, `lint.log`, `eval-lint.log`, `build.log`.
- `local-final.log` og seks beståtte stemmekontroller i `local.log` (de fire første feilene der er CSS-avrundingen beskrevet over; ny full kontroll ligger i `local-final.log`).
- `public.log`, `candidate-speech.json`, `production-final.log`.
- `public/journey-continuation-real--0cd93-pted-construction-in-room-3-small-iphone-webkit/reply-1.json`, `reply-2.json`, `live-2.png`.
- `public/journey-voice-playout-real-bca9c-ock-from-its-buffered-start-desktop-chromium/real-audio-clock.json` og tilsvarende `small-iphone-webkit/real-audio-clock.json`.
- `public/journey-sound-response-sta-6a54e-t-after-playback-and-reload-small-iphone-webkit/witness-stays.png`.
