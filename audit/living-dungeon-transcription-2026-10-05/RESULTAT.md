# Transkripsjon: feilretting og uavklart API-avvisning

Spillkode: `a5dd755`. Publisert på https://delveworn.app som `dpl_C86uYCSoWoXhbDXuvHAofE7dxMav` / `https://delveworn-eleyxxsm0-crypto-mickle.vercel.app`. Kandidaten og det offentlige domenet er kontrollert READY/production; spillsiden ga HTTP 200.

## Hva bildet faktisk viser

Den eksakte gamle meldingen produseres bare når `/audio/transcriptions` returnerer et ikke-vellykket HTTP-svar. Det viser en API-avvisning etter lokal opplastingskontroll; det viser ikke manglende mikrofontillatelse. Et avgrenset historisk utvalg på 100 forespørsler inneholdt 28 HTTP 502 og 72 HTTP 200, uten interne providerlogger. Utvalget inkluderer tidligere versjoner og mulig annen trafikk. Det kan ikke fortelle hvorfor det aktuelle opptaket ble avvist eller om feilen fortsatt forekommer.

## Levert

- Fast, tillatt feildiagnostikk for HTTP-status, feilkategori/kode/felt, format og filstørrelse. Ingen lyd, rå leverandørmelding, transkripsjon, nøkkel eller kontotekst logges.
- Tjenestetilgang og konfigurasjon gir servicefeil, kapasitet egen beskjed, midlertidig 429 gir begrenset ventetid, og tydelig lydfeil ber om nytt opptak. Generisk `400` ved `file` får ikke kalle opptaket korrupt eller forkaste det.
- Feilsvar begrenses til 8 KB og ett sekund; overordnet deadline og eksplisitt cancellation gjelder. Ingen automatisk ny betalt forespørsel.
- Diktasjon og håndfri tale respekterer samme maksimale eksplisitte ventetid på 3600 sekunder. Gamle produksjonsgrenser er uendret.
- Faktisk WAV-/multipart-kjede kontrolleres ved 44,1/48/96 kHz med komplette lydfiler; 55 sekunder gir 1 760 044 byte og passer opplastingsgrensen.

## Kontrollbevis

65 enhetsprøver og 14 unike lokale nettlesertilfeller består. Typekontroll, lint og produksjonsbygg består. Første nye cooldown-prøve brukte feil knappnavn; spor viste riktig fast aria-navn og separat nedtelling. Testselektoren er rettet og sluttgruppen består. Ingen endring av produktet var nødvendig for testselektoren. Lokal visuell kontroll og sidefeilkontroll er gjort. De samme 14/14 tilfellene består offentlig; dette er overlappende etterkontroll, ikke 14 ytterligere unike prøver. Offentlige desktop-/mobilbilder er kontrollert. En etterfølgende avgrenset spørring viste ingen faktiske transkripsjonsforespørsler til den nye versjonen ennå.

Se `CHECKS.json`, `runtime-before.json`, `units.log`, `verified-browser.log`, `typecheck.log`, `lint.log` og `build.log`. Skjermbilder ligger i `local-verified-browser/` og `public-browser/`.

## Gjenstående årsak og grenser

**Opprinnelig transkripsjonsfeil er ikke dokumentert løst.** Én menneskelig retry etter sideoppdatering er forespurt; deretter kan sikker logg fastslå avvisningen. Fysisk mikrofon/iPhone, hørbar tale og VoiceOver er ikke kontrollert. Ingen nye betalende providerprøver er utført; tidligere ukjent prøveforbruk er uendret. Produksjons-, øvings-, sidegren- og historiske lagringer brukes ikke. Modeller, Marin, kvoter og automasjonens PAUSED-status beholdes.

Connectorens loggspørringer ga 403; eksisterende autorisert CLI hentet forespørselslogger. Automatisk kontroll avviste `env pull` fordi det henter alle produksjonshemmeligheter, uten spesifikk nødvendighet. Dette ble ikke omgått; det foreligger ingen ny lokal produksjonsnøkkelfil fra forsøket.

## Oppfølging 5. oktober: årsak bekreftet fra brukerens nye opptak

`confirmed-credit-error.json` dokumenterer HTTP 429 / `credit_balance_exhausted` hos OpenAI og 503 fra spillet på samme publiserte versjon. Lokalt godkjent WAV-hode og 54 700 byte nådde providerforespørselen. Ifølge [OpenAIs offisielle feilkoder](https://developers.openai.com/api/docs/guides/error-codes) er organisasjonens forhåndsbetalte API-kreditt brukt opp. Dette krever påfyll hos kontoeier; venting og gjentakelse alene hjelper ikke. UI-teksten om retry senere skal derfor ikke tolkes som en ventetidsgaranti.

Det er ikke hentet kontosaldo eller betalingsinformasjon. Ingen betaling, innstillingsendring, nye providerprøver, kildekodeendring eller ny publisering er gjort i denne oppfølgingen. Produksjonskoden forblir `a5dd755`. Fri tolkning bruker samme `OPENAI_API_KEY`; TTS støtter separat `OPENAI_VOICE_API_KEY`, så dets faktiske kredittstatus er ukontrollert. Brukerens iPhone-bilde er rapportert fysisk prøving, ikke en agentutført hørbarhets-/mikrofonkontroll. Neste steg er brukerens påfyll og én vanlig vellykket transkripsjon etterpå. Tidligere uavklart årsak er nå identifisert; tjenesten er ikke dokumentert gjenopprettet.
