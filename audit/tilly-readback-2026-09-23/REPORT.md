# Tilly: opplesning avbrutt av gange og inspeksjon

## Årsak og rettelse

En ventende opplesning var knyttet til at romanimasjonen meldte seg ferdig. Fri gange fjernet animasjonen og slettet samtidig det ventende svaret. På mobil gjorde også inspeksjon og panelbytte at svaret ble slettet. Dette skjedde etter at handlingen allerede var lagret.

Romlesing, gange og visning av resultatdetaljer beholder nå opplesningen. Dersom spilleren går videre og dermed avslutter animasjonen, starter det ventende svaret. En ny forespørsel, eksplisitt lukking av stemmesamtalen, faneskifte eller lagringskonflikt kansellerer fortsatt tidligere svar. «Listen» forbruker køen slik at romanimasjonens avslutning ikke starter samme lyd på nytt.

Ingen endring i Marin-stemme, tonehøyde, tempo, turkostnader eller lagringsformat. Brukerens ekspedisjon er ikke brukt til testing.

## Kontroll før publisering

- Feilen ble reprodusert på uendret kode i iPhone WebKit: gange og inspeksjon gav null avspilte lydkilder. Vanlig automatisk avslutning fungerte. Spor og skjermbilder er under `before/`.
- Etter rettelse: 34 nettlesertester bestått på desktop Chromium og iPhone WebKit. To tester med ekte stemme var bevisst avslått under lokal kjøring. Se `after/`.
- Testene dekker naturlig avslutning, gange, inspeksjon, manuell «Listen», ny mikrofoninnspilling, avbrudd, feil, kamp og bevaring av hovedlagring. Simulerte lyddata kjøres gjennom nettleserens faktiske Web Audio-avspilling.
- 13 enhetstester for stemmeendepunkt, PCM, pauser, tonehøyde og opplesningstekst bestått.
- ESLint og produksjonsbygg inkludert TypeScript bestått.
- Direkte kontroll av eksisterende offentlig stemmetjeneste: HTTP 200, `audio/pcm`, 178 888 byte, 1,60 sekunder. Dette isolerte feilen fra OpenAI-tilgang og stemmetjenesten.
- Mobilskjermbilde med aktiv Tilly-opplesning visuelt kontrollert. Ingen fysisk iPhone testet.

## Publisering og ekte lyd

Publisert på **https://delveworn.app**, kode `8d6a1eb`.

- READY-bygg: `dpl_gLqfxbZzDrs77Nr1eQ2rFmjRvdNm`, `https://delveworn-3dzxefc7n-crypto-mickle.vercel.app`. Bygg, promotering og offentlig domene bekreftet i `deploy.log`, `promote.log` og `public-inspect.log`.
- Før promotering svarte det eksakte byggets stemmeendepunkt med HTTP 200 og 164 776 byte gyldig PCM. Rundtur 2,24 sekunder; 3,43 sekunder rå lyd. Se `release-speech.log`.
- Etter publisering bestod alle ti deterministiske regresjonstilfellene på det offentlige domenet. Første ekte test bestod på iPhone WebKit, mens desktop-testen hang på Playwrights `response.finished()` for strømmet lyd. Den første loggen og feilsportene er beholdt i `public-tests.log` og `public/`.
- Den endelige testen sjekker HTTP 200/PCM, faktiske lydkilder med signal, kjørende AudioContext, at alle startede lydkilder avsluttes, at grensesnittet går ut av tale og at ingen lydfeil vises. **2/2 med ekte Marin bestått** på desktop Chromium og iPhone WebKit. Se `real-final.log` og `real-final/`.
- De ekte lydtestene simulerer mikrofon/transkripsjon og selve spillforslaget for å isolere opplesningen. Talesyntesen og nettleserens lydavspilling er reelle. Hovedlagringens testmarkør forblir urørt. Dette er nettleserkontroll, ikke testing av høyttalerne på en fysisk iPhone.
- Den eneste endringen etter publisert kode gjelder hvordan testen venter på avsluttet strømmet lyd; ingen ny produksjonsendring var nødvendig.
