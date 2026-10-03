# Avgrenset ekte AI-kontroll for planavslutning

Status: avsluttet. **3 primærforespørsler / 3 provider-kall / 0 TTS**. Alle tre svarte gyldig på første provider-kall og ble faktisk utført med lagrede tilfeldige kast (1, 9 og 54). Ingen reparasjonskall eller omkast. Den reserverte fjerde forespørselen brukes ikke. Se live.json/live.log. Kandidat: c65c93a, dpl_7JF5TKNkjJPQJ9gfWSKtacKkHVmA. Brukerens tidligere fullmakt til begrensede ekte AI-prøver i syntetiske reiser gjelder. Tidligere spillerprøvebudsjetter forblir lukket.

Konkrete kontrollbehov: den nye tolkekontrakten for Milo-hjelp med en ny engelsk formulering; sliring og nærhet under samtale; en lokal invitasjon til Thud om å bruke den faktiske Heart-utgangen. Mock-regresjoner beviser ikke at den faktiske modellen velger disse nye handlingene. Ingen TTS er nødvendig.

Rammetak: **4 primærforespørsler / 8 provider-kall / 0 TTS**. Første kjøring har maksimalt tre forespørsler og seks provider-kall. Ett senere forsøk med maksimalt to provider-kall er reservert for en konkret funnet feil; det skal ikke brukes uten grunn. Hver tolkning beholder spillets eksisterende ene reparasjonsmulighet. Modeller, Marin og kvoter er uendret.

Kjøring: `frontend/tests/manual/journey-plan-closeout-live.ts`, bare med eksplisitt miljøvalg, isolert kandidatadresse og ny evidensfil. Lagrede syntetiske forløp brukes; ingen brukerlagring. Registrer primærstart før sending, rått svar og server-timing før validering, faktisk kast og lagret utfall. Ukjent forbruk/transportutfall stopper uten nytt forsøk. Eksisterende evidensfil kan ikke overskrives.

Ett separat innebygd image_gen-kall laget sliret eventyrergrafikk; det er dokumentert i ASSET.md og er ikke et spill-AI- eller talekall.
