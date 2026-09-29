# API-tilgang gjenopprettet – ekte sluttprøver

29. september 2026, etter brukerens beskjed om at API-et igjen skal være tilgjengelig. Kontrollene avsluttet ca. 06:38 Europe/Oslo.

## Resultat

**Alle tre avgrensede nettlesertester består mot den aktive delveworn.app-utgaven.** De tidligere blokkerte AI-/taleetterkontrollene er dermed fullført for disse konkrete forløpene. Ingen kode, deployment, modell, Marin-oppsett, kvote, konto- eller betalingsinnstilling er endret. Ingen ny full regresjonsrunde var nødvendig uten kildeendring.

- `journey-voice-timing.spec.ts`: to påfølgende hele runder i Chromium og to i liten iPhone-WebKit. Fire ekte transkripsjoner, fire ekte AI-tolkninger og fire ekte Marin-opplesninger svarer HTTP 200. Hver talerunde lagrer nøyaktig én handling og bruker én forespørsel per kanal. Alle planlagte lydblokker fullføres. Det gjentatte spørsmålet til Gary fungerer også i andre runde; ingen feilaktig gratis Tilly-oppsummering erstatter samtalen.
- `journey-options-live.spec.ts`: fem ekte norske AI-forespørsler i liten iPhone-WebKit. To muligheter → «det andre, men ikke gjør noe ennå» → «hvorfor?» → inspeksjon/gange → «gjør det» → oppsummering. De første tre svarene gir bare råd og bruker ingen tur. Utførelsen flytter bjellen til inngangen og ringer den, mens siste oppsummering bruker ingen ny tur. Utfallet overlever reload. Opplesning er uttrykkelig simulert bort i denne skriftlige prøven; den telles ikke som en ekte taleprøve.
- Tre representative skjermbilder er visuelt kontrollert: desktop-samtale, mobil-samtale og mobilens bjelleutfall. Det faste utfallsfeltet viser riktig siste svar og tilgang til detaljene.

Dette er i alt 17 app-forespørsler til virkelige API-kanaler: 4 transkripsjoner, 9 AI-tolkninger og 4 taleforespørsler. Ingen automatisk omkjøring eller forsøk til det blir grønt. Intern serverreparasjon/retry følger uendret eksisterende kode og er ikke det samme som test-omkjøring.

## Målte tider

| Nettleser | Transkripsjon | AI-tolkning | Send → romrespons | Send → første planlagte lyd |
| --- | ---: | ---: | ---: | ---: |
| Chromium, runde 1 | 2.20 s | 4.52 s | 6.91 s | 8.33 s |
| Chromium, runde 2 | 1.36 s | 5.10 s | 6.63 s | 7.97 s |
| WebKit, runde 1 | 1.10 s | 4.02 s | 5.40 s | 6.35 s |
| WebKit, runde 2 | 0.79 s | 3.21 s | 4.24 s | 5.17 s |

Første planlagte lyd kom etter **5,17–8,33 sekunder** i disse fire rundene. Målingen gjelder browserens planlegging av første ikke-stille lydsamples, **ikke akustisk første ord på en fysisk iPhone**. Romrespons er observerbar avspillingskontroll og to renderingsrammer. Dette lille utvalget er verken p95, lasttest eller bevis på kald providerstart.

## Publisert versjon og lagringer

Produksjon er fortsatt `dpl_E3AWAKQsHGNp9E3cHrZhQV4gafFd`, kilde `13bf1dc`, URL `https://delveworn-h6lk8ut6u-crypto-mickle.vercel.app`, bekreftet Ready. Dokumentasjon/testbevis før denne etterkontrollen ligger i `60b99f3`. Ingen ny publisering er nødvendig.

Begge testene bruker nye isolerte nettleserkontekster, syntetisk øving og sentinelverdier som kontrollerer at hoved- og utvidet ekspedisjon ikke berøres. Ingen eksisterende brukerlagring eller mikrofon er åpnet. Taleinngangen er den samme korte forhåndsgenererte setningen som tidligere. Slagutfall er kontrollert i test-fixturen; dette er ikke et balanseringsutvalg.

## Gjenværende manuelle kontroller

Fysisk iPhone/Safari, faktisk mikrofon, hørbar start og rekkefølge, VoiceOver, skjermlås og fem førstegangstestere er fortsatt **uutført**. Følg [manuell prøveplan](../living-dungeon-completion-2026-09-29/MANUELL_PROVEPLAN.md). Ingen tester er invitert.

API-sperren er ikke lenger reprodusert i disse kanalene. Kontosaldo eller fremtidig budsjett er ikke undersøkt eller garantert. Automatiseringen forblir PAUSED: de gjennomførbare avgrensede sluttprøvene er fullført, og de gjenværende kontrollene krever mennesker/fysisk enhet.

## Bevis

- `voice-chromium.log`, `voice-webkit-and-options.log`: tre beståtte tester, ingen retries.
- `voice-chromium.json`, `voice-webkit.json`: tider, status, én utførelse og fullført lyd.
- `options.json`: hele syntetiske norske samtalen med fem HTTP 200-svar.
- `voice-chromium.png`, `voice-webkit.png`, `options.png`: representative skjermbilder.
- `production.log`: aktiv Ready-utgave.
