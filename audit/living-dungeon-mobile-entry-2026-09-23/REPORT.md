# Living Dungeon – liggende mobil og inngang til dagens spill

Dato: 23. september 2026. Pakke 5 fra arbeidsplanen, F14/F15. Kode: `c2e4bea`.

## Endringer

- Liggende telefon bruker fortsatt mobilens spilloppsett. Rommet beholder proporsjonene til illustrasjonen på venstre side; status, utfall og materialer ligger i høyre kolonne. De faste handlingsknappene og Tilly er tilgjengelige uten å rulle forbi en desktopintroduksjon.
- Utkast, inspeksjon, opptak og opplesning beholdes når telefonen roteres. Paneler følger synlig skjermhøyde. Avsluttede utfall rulles i sidekolonnen uten å flytte selve rommet.
- Den minste stående visningen bruker mindre innvendig luft og rommets naturlige proporsjoner, så den nye øvingshjelpen også får plass ved 320×568.
- Forside, metadata og veiledning forklarer direkte forsøk: sending starter handlingen; en avklaring utfører ingenting. Veiledningen følger hvor spilleren er, beskriver egne ideer og åpner øverst i hjelpepanelet. Forsiden har en direkte lenke til separat øving.
- Den tidligere taktiske opplæringen, de to eldre ekspedisjonene og ettromsspillet er merket som tidligere versjoner, med tydelig vei til dagens spill og øving. De gamle rutene og lagringene beholdes.

## Kontroll

- 176 enhetstester bestått. Ingen endring i motor, regler, saves eller historisk replay.
- 41 nettleserscenarioer i Chromium og iPhone WebKit: 82 kombinasjoner bestått. Omfatter 320/375/390/430 stående, 667×320/844×390/932×430 liggende, materiallisten, inspeksjon, fri gange/omdirigering, tilnærming, romutfall, opplæring, større tekst og lagringsvern.
- Ny rotasjonstest verifiserer ett vedvarende opptak, én opplesning, én utført tur og urørt hovedlagring. API-svar og taleinnhold er simulert; nettleserens lydavspilling kjøres. Eksisterende syntetisk opptakstest kontrollerer også nettleserens faktiske lydkoder.
- Simulerte `visualViewport`-hendelser verifiserer at send/lukk kan nås når skjermarealet reduseres av tastatur. Dette er ikke en test av et fysisk iPhone-tastatur.
- TypeScript, målrettet ESLint og produksjonsbygg er godkjent. Skjermbilder av liggende rom, tale, redusert skjermareal, stående 320-visning, øvingshjelp og tidligere tutorial er visuelt kontrollert.
- Første samlede kontroll fant at hjelpeteksten gjorde 320-visningen for høy. Dette er rettet og kontrollert på begge nettlesere i `recheck/`. De øvrige 52 kontrollene i `final/` bestod. `verified/` inneholder 46 beståtte kontroller, inkludert nye tastaturprober og regresjonskontroll av rommet.

## Publisering

Publisert og promotert til **https://delveworn.app** med kode `c2e4bea`.

- Utgave: `dpl_6dwYQKTed2EjXVwokmo1WUnTFeAJ` – `https://delveworn-h2qy9you1-crypto-mickle.vercel.app`.
- Lokalt produksjonsbygg og Vercel-bygg er godkjent. `vercel inspect https://delveworn.app` bekrefter denne utgaven som **Ready**.
- 16/16 offentlige nettleserkontroller bestått, fordelt på Chromium og iPhone WebKit: liggende 844/932, materialer/inspeksjon, utkast under rotasjon, opptak/opplesning under rotasjon, simulert tastaturareal, inngang fra forsiden, øvingshjelp og alle fire eldre ruter.
- Offentlig skjermbilde av liggende rom er visuelt kontrollert. Kontrollene bruker isolerte nettlesere og testlagringer; brukerens ekspedisjon er ikke åpnet eller endret.
- Logg: `public.log` og `production-inspect.log`. Skjermbilder: `public/`.

## Gjenstående arbeid

Fysisk iPhone med ekte mikrofon, Safari-tastatur, trygg skjermkant, skjermlås og VoiceOver gjenstår. Førstegangstestere må fortsatt bekrefte at veiledningen er forståelig. Ingen ny ekte AI- eller Marin-kvalitetsmåling inngår i denne grensesnittpakken.

Neste motorpakke bør gjøre kontakt og framkommelighet til en faktisk forutsetning før overlevering, håndkontakt og nærkamp, med eksplisitt regelversjonering og historiske lagringstester. NPC-kunnskap, flere gjenbrukbare handlinger og romforgreninger er fortsatt videre arbeid i D–H.
