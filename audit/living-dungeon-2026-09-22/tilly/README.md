# Tilly – publisert 22. september 2026

Brukeren valgte Tilly som navn på feen. Navnet er oppdatert i hovedekspedisjonen, mobilpaneler, opplæring, tutorial, eldre spillmoduser, metadata, forsiden, AI-instruksjoner og navnehjelpen for diktasjon. Samme grafikk og personlighet er beholdt. AI-instruksjoner kjenner Rook som tidligere navn i minner og spillerens ord.

Lagringsnøkler, versjoner og interne identifikatorer er uendret. Frosne historiske scenarier er bevart; presentasjonslaget viser Tilly i forfattertekst uten å endre siterte manøvernavn eller lagringsdata. Historiske AI-replikker og spillertekst skrives ikke om.

## Kontroll

- `unit.log`: 183 beståtte tester for spillmotorer, AI, transkripsjon og bevaring av lagringer og personlige manøvernavn.
- TypeScript og ESLint bestått; `lint.log` er tom fordi ingen feil ble funnet.
- `browser.log`: 42 beståtte kontroller på desktop Chromium og liten iPhone/WebKit, inkludert fire-romsekspedisjonen, hele tutorialen, mobilpaneler, diktasjonsflyt og historiske lagringer.
- `iphone-room.png`, `iphone-panel.png`, `tutorial-tilly.png`: lokal bildekontroll. Mobilpanel og tutorial visuelt kontrollert.
- Kilde `97b00f9`; Vercel `dpl_2mm8dvZbbMPupf3U3wAWMsKXyqGF`, `https://delveworn-1mklqurp4-crypto-mickle.vercel.app`.
- Produksjonsbygg bestått; autentisert HTTP 200 og Tilly-tekst bekreftet før samme bygg ble aktivert på delveworn.app. Se `deployment.log` og `promotion.log`.
- `public-check.json` og `public-mobile.png`: separat offentlig WebKit-øving bekrefter «With Tilly», Tilly-fanen, portrett og tutorialtekst uten sidefeil. Ingen spillhandlinger eller AI-forespørsler utført; brukerens ekspedisjon er ikke åpnet.
- Kontrollskriptet fikk to selektorjusteringer: portrettet måtte skilles fra romfiguren, og tutorialens synlige mobiltekst brukes i stedet for desktop-introen som er skjult på mobil. Ingen produktfeil avdekket.
