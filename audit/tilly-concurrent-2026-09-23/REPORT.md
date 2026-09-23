# Tilly snakker mens rommet viser handlingen

Brukeren påpekte at Tilly først leste etter at alle hendelsene var ferdig vist. Den forrige feilrettelsen bevarte opplesningen under gange/inspeksjon, men beholdt denne rekkefølgen.

## Endring

- Når et gyldig, faktisk utfall er lagret, startes lydforespørselen samtidig med romanimasjonen. PCM-avspilling starter når de første lyddataene kommer. Ingen venting på romanimasjonens «Finished».
- Fjernet køen og tilbakekallet fra romanimasjon til opplesning. Ferdig, «Done» og «Replay room action» kan dermed ikke starte samme svar om igjen.
- Rommets pausekontroll gjelder romanimasjonen. Tilly kan fortsatt snakke når spilleren pauser bildet for å se nærmere. Stemmen har sin egen stoppkontroll.
- Tidligere rettelse er beholdt: gange, inspeksjon og resultatdetaljer avbryter ikke stemmen. Ny forespørsel, eksplisitt lukking eller faneskifte stopper den fortsatt.
- Marin, tonehøyde, tempo, API, turkostnader og lagringsformat er uendret. Ingen kunstig venting på lyd før handlingen utføres. Dette er samtidig avspilling, ikke ord-for-ord-synkronisering eller leppesynk.

## Kontroll

- Ny iPhone-test feilet på forrige kode fordi lyden først startet etter «Finished». Se `before.log`.
- 34 nettlesertilfeller bestått på desktop Chromium og iPhone WebKit. De bekrefter blant annet lyd mens romsekvensen fortsatt går, ett faktisk spillutfall, manuell «Listen», ingen gjentatt opplesning, gange, inspeksjon, avbrudd og uendret hovedlagring. Se `after.log`.
- De to ekte taletestene var avslått under lokal kjøring og kjøres separat på publisert side.
- Produksjonsbygg med TypeScript, ESLint og `git diff --check` bestått. Mobilskjermbilde av pågående bevegelse med aktiv Tilly-stemme kontrollert.

## Publisering

Publisert på **https://delveworn.app**, kode `10db935`.

- READY-bygg: `dpl_GjdBuTa7Uv3Ex1aZDAx2zyea17YE`, `https://delveworn-cdewv56kp-crypto-mickle.vercel.app`. Øvingssiden gav HTTP 200 før promotering. Domenet er etterkontrollert mot det samme bygget.
- **14/14 offentlige nettlesertilfeller bestått**, inkludert to med ekte Marin-lyd. Se `public.log`.
- Ekte lyd begynte mens romsekvensen fortsatt var aktiv på både desktop Chromium og iPhone WebKit. Deretter gikk testspilleren videre i rommet; alle startede lydkilder spilte ferdig uten feil. Lydsvaret ble hentet én gang, og hovedlagringens testmarkør ble beholdt.
- Mikrofon/transkripsjon og spillforslag er simulert for å isolere opplesningen; OpenAI-talesyntese og nettleseravspilling er reelle. Ingen fysisk iPhone testet. Skjermbildet `real-marin-during-action.png` fra mobil er visuelt kontrollert.
