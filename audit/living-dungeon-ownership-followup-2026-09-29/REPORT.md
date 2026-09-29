# Living Dungeon – fortsatt fri spilling, 29. september 2026

## 1. Avtaler og ombestemmelse

To ekte AI-forespørsler mot produksjon i én syntetisk utvidet ekspedisjon:

1. «Kevin, actually I don't need the hammer. Take it back, and lend me your supply key instead. I'll return that after visiting the alcove.»
2. «Actually, may I keep this one as a gift instead? Leave everything else as it is.»

Begge returnerte sjekkbare planer. Den første returnerte hammeren, beholdt Kevin som eier og innfridde hammerløftet; deretter fikk spilleren låne forsyningsnøkkelen. Den andre gav akkurat denne nøkkelen til spilleren og opphevet nøkkelløftet. Hammeren, rommet og dørene ble ikke endret av gaveforespørselen. Lagret/serialisert mellom forespørslene. Kontrollert suksesskast gjør dette til en prøve av tolkning og tilstand, ikke måling av vanlig vinnersjanse. Målt svarventetid i disse to enkeltprøvene: 7,72 og 4,22 sekunder; dette er ikke en ytelsesgaranti.

Den visuelle prøven avdekket at nøkkelinspeksjonen fortsatt viste gammel tekst om at Kevin ville låne den ut og at retur var viktig, samtidig med «Yours to keep». Regresjonen feiler på produksjonsutgaven før retting. Kilde `a70f583` gjør beskrivelsen til en forklaring av nøkkelens bruksområde; eier og aktuelle løfter vises fortsatt fra eksisterende spilltilstand. Ingen regel-, journal-, AI-prompt- eller lagringsformatendring.

Åtte lokale Chromium/WebKit-tilfeller består: faktisk ombestemmelse → gave → forsyningsnisje → retur → reload, pluss eksisterende gave-, løftefrigivings- og overleveringskontroller. To valgfrie ekstra AI-nettlesertester ble bevisst hoppet over; de regnes ikke som bestått. Nettlesertesten spiller de to mottatte AI-planene deterministisk uten nye modellforespørsler. Eierskap, låneløfter, inspeksjon, journal og beskyttelse av andre lagringsplasser er kontrollert. TypeScript, ESLint og diff-kontroll består.

En første mobiltest brukte et for snevert eksakt knappnavn og ble rettet til knappens faktiske tilgjengelige navn. Skjermbilder venter nå på bildeinnlasting etter reload. Disse var testrettelser, ikke feil i eierskapsmotoren.

**Publisert:** `a70f583`, Vercel `dpl_4khtMwqhC6HAt37h91rQnYVZUyfE` / `delveworn-29rp6hkog-crypto-mickle.vercel.app`, bekreftet Ready og promotert til **delveworn.app**. Produksjonsbygg og begge offentlige Chromium/WebKit-etterkontroller består. [Gaveinspeksjonen på mobil](public-key-gift.png) er visuelt kontrollert. Rå syntetiske prøvesvar er bevart i [ownership-live.json](ownership-live.json).

## Gjenstående avgrenset arbeid

- Materiale → Milos holde-/henteoppgave → avbrudd → ny bruk av samme materiale. Følg faktisk plassering, tilgjengelighet og visning.
- Ventende rapport → conduit → Echo. Prøv et nytt engelsk forløp og kontroller at bare leverte hendelser gir kunnskap og mottiltak.

**AI-prøvebudsjett:** 2 av høyst 6 innledende primærforespørsler er brukt. 4 gjenstår for de to neste forløpene. Ingen ekstra feilreparasjonskall eller taleforespørsler brukt. Ekstra ekte kall skal være knyttet til en konkret dokumentert feil, ikke generell repetisjon.

Alle tester brukte syntetiske lagringer i ferske nettleserkontekster. Ingen brukerlagringer er åpnet eller endret. Marin, modeller og kvoter er uendret. Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og førstegangstestere er fortsatt uutført. Heartbeat er ACTIVE for de to gjenstående forløpene.
