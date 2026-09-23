# Living Dungeon – navn og materialer i rommet

Dato: 23. september 2026. Pakke 4 fra arbeidsplanen, F12/F13 og UX08.

## Endringer

- Navnene følger figurenes faktisk viste posisjon og størrelse, også midt i en tilnærming, ved pause/fartsbytte og ved omdirigering av fri gange. Forskjøvede navn får en diskret linje til figuren.
- En festet snor vises fra gjenstanden til en løs ende som kan inspiseres. Den opprinnelige løse materialtegningen skjules mens materialet er i bruk. Bindinger/forkledning beholder sin eksisterende figurtegning.
- Inspeksjon har direkte valg til den andre enden av en kobling, også for tildekking, demping og støtte. Tilstandstekst knyttes til rommets trykkflater for skjermleser.
- Løse materialer som ikke får plass i romtegningen finnes nå under «Materials» direkte ved rommet, også på mobil. Listen viser gjenstand og faktisk område; den bruker ikke gangflaten og lukker ved valg/Escape.
- Selve lasterampen kan trykkes på. Rampen ligger nedenfor porten slik at trykkflaten er tilgjengelig.

## Avgrensning

Dette er presentasjon, ikke en ny fysisk regelmodell. Ingen endring i motor, ruteberegning, saves eller historisk replay. Bildet av en løs snorende er ikke et nytt fysisk festepunkt. Planker og andre utelatte ting er oppdagbare i materiallisten; de har ikke fått nye kollisjonsobjekter. Full fysisk rekkevidde, landskapsmobil og ny opplæring gjenstår.

## Kontroll

- TypeScript og målrettet ESLint kjørt uten feil/advarsler.
- 176 enhetstester: de eksisterende 174 og to nye scenetester. Historiske v1–v4-resultater beholdes byte for byte.
- 58 ulike lokale nettleserscenarier bestått på desktop Chromium og iPhone SE WebKit: alle fire rom, samlokaliserte figurer, frie gulvtrykk, retningsendring, redusert bevegelse, pause/fartsbytte, kobling og frigjøring, reload, materialliste og reparert rampe. `recheck/` har vandring og første fullførte kontroll; `final/` har 46 sluttkontroller for plassering og nye detaljer.
- Nye tester bruker separate øvingslagringer med en kontrollverdi i hovedlagringen. Inspeksjon endrer ikke lagring eller turer. API-svar er simulerte der en utført handling trengs; ingen ny påstand om genuine AI-tester i denne grafikkpakken.
- Skjermbilder for materialliste, koblet bjelle og reparert rampe er visuelt kontrollert på desktop og mobil.

## Publisering

Kode: `478e470`. Lokalt produksjonsbygg og Vercel-bygg er godkjent.

- Publisert og promotert til **https://delveworn.app**.
- Utgave: `dpl_EkjsWweC5jvsEmiRSDycj2g59FnF` – `https://delveworn-ox24f00wh-crypto-mickle.vercel.app`.
- `vercel inspect https://delveworn.app` bekrefter denne utgaven som **Ready**.
- 10/10 offentlige nettlesertester bestått på domenet, fordelt på desktop og iPhone WebKit. Omfatter navnet under fri gange og pause/fartsbytte, materiallisten, koblet bjelle/frigjøring/reload og reparert rampe. Skjermbilder ligger under `public/`; mobilbildet med koblet bjelle er også visuelt kontrollert etter publisering.
- Den separate Vercel-adressen omdirigerte til SSO. Testforsøket der ble stoppet; det er ikke regnet som bestått. Domenet ble promotert etter lokale kontroller og godkjent bygg, deretter testet offentlig. Ingen tilgangskontroll ble endret.

Arbeidsplanens neste pakke er F14/F15: liggende mobil og en tydelig inngang til dagens frie spill.
