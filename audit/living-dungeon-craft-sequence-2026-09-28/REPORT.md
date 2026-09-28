# Living Dungeon: bygg og bruk i samme forsøk

Dato: 28. september 2026. Spillendring: `20dc26b`. Avgrenset videreføring av E/F i arbeidsplanen.

## Hva spilleren får

- Ett ønske kan bygge en skjerm og sette den mellom spilleren og vakten, eller lage en bjelle med trekksnor, plassere den ved døren og utløse den. AI kan også bruke et faktisk byggeresultat som materiale i neste konstruksjon i samme forespørsel.
- Hvert steg bruker resultatet som faktisk ble laget, med ekte materialforbruk, henting, bæring, plassering og reaksjon. Byggingen blir synlig før gjenstanden brukes. Spørsmål/bekreftelser om hvert turforbruk er ikke lagt til.
- «Meg/her» beholder spillerens plass ved forespørselen mens materialene hentes og bygges. En uttrykkelig senere flytting av spilleren etablerer et nytt utgangspunkt. Skjermen bæres til riktig side; den gir bare reell dekning og følger ikke spilleren når hen går videre.
- Ved feil avbrytes resten. Et ferdig bygget objekt blir beholdt i sekken eller på sitt faktiske gulvpunkt. En mislykket utløsning lager verken lyd, vaktreaksjon eller replikk som påstår at det ringte.
- Tillys korte oppsummering prioriterer utført plassering/lyd og forklaringen på avbrudd. Generell tekst om hva konstruksjonen kan brukes til ligger fortsatt i detaljene. Utvalgte setninger leses i samme rekkefølge som hendelsene.
- Vitnet har én kontrollert reaksjonsrute i de nye sekvensene, også med en uavlevert rapport. Den grove soneendringen og rapportens rute får ikke hver sin motstridende animasjon. Rapportbæreren går et avgrenset stykke; hen blir ikke teleportert helt frem til lyden.

## Regler og bevaring

`$craft:1` viser til første fullførte `craft` i samme forespørsel, `$craft:2` til andre. Dette er interne referanser i mål-/materialfelt, ikke navn som skal vises spilleren. Motoren binder dem mot den faktiske nye gjenstanden etter at steget lykkes. Fremoverreferanser, selvreferanser, gjenbruk etter forbruk og referanser fra en tidligere forespørsel avvises. En på forhånd umulig viderehandling avvises før materialene brukes.

Vanlige regler for eierskap, reserverte materialer, funksjoner, risiko og rekkevidde gjelder fortsatt. Et navn på en «magisk lydfelle» gir ingen ekstra funksjon. Reise, minneendringer og kamp beholdes som separate forsøk; opplegget er fremdeles begrenset til seks effekter. Dette er ikke generell fysikk, vilkårlig møbelbygging, stabling eller ubegrenset skripting.

Kun forslag som uttrykkelig bruker de nye referansene aktiverer sekvensbinding, stabilt spilleranker og samlet vitnereaksjon. Eksisterende gyldige handlinger endrer ikke verdensresultat. Ingen ny lagringsversjon, rå verdensdump eller omskriving av tidligere journaler. Gjenspilling og journalpakking gjenskaper referansene fra utførte hendelser. Presentasjon og faktajournal bruker ekte gjenstands-ID-er.

## Kontrollbevis

- `unit.log`: de 299 eksisterende Journey-tilfellene besto. Første kjøring av 310 tilfeller avdekket én feil i den nye vitnekontrollen, som ble undersøkt og rettet.
- `final-unit.log`: 50 relevante kontroller for nye sekvenser, gamle plasseringer, rapporter og tale besto etter rutefiksen.
- `sequence-voice-final.log`: 52 sekvens-/AI-/stemme-/verdensregler besto etter oppsummeringsrettelsen.
- `sequence-final.log`: alle 13 nye tilfeller besto på endelig kode, inkludert én fysisk vitnerute i både motor og animasjon. Til sammen er **312 ulike enhetstesttilfeller** dekket av de ovennevnte kjøringene; overlapp er ikke telt to ganger.
- Nye scenarier dekker bygg+plassering og bygg+utløsning i rom 1 og 3, feil i første/andre/tredje steg, faktajournal, riktig opplesningsrekkefølge, materialgjenbruk, ugyldige referanser, AI-reparasjon, retur til rom og komprimert lagring.
- `sequence-browser-final.log`: åtte lokale spillkombinasjoner besto i Chromium og iPhone SE WebKit. `witness-final.log`: de to berørte vitnekombinasjonene besto på endelig kode. Seks eksisterende lokale stemmekontroller besto også i `browser.log`: buffering, avbrudd og dialogrekkefølge. Totalt **14 ulike lokale nettleserkombinasjoner**.
- TypeScript, ESLint, `git diff --check` og endelig produksjonsbygg besto. `build-final.log` bekrefter kompilering og typekontroll.
- Visuell kontroll av skjermbygging/plassering og vitnets bevegelse i både skrivebords- og telefonformat. Ny test krever uttrykkelig «follows the sound» og én faktisk reaksjonsrute, slik at den tidligere ekstra «approaches the worktable»-bevegelsen fanges.

- `public.log`: **24 offentlige nettleserkombinasjoner besto**, med to tilsiktede hopp over duplikate AI-scenarioer på skrivebord. Nye sekvenser, tidligere gulvplassering og alle fire taleprøver ble kontrollert i Chromium og iPhone SE WebKit.
- Ekte AI i én separat arkivøving: «Build a portable screen … between me and the Witness» ga `craft → place` og faktisk skjerming. Den påfølgende «Make a remotely triggered bell lure … then ring it» ga `craft → place → trigger`, fysisk lydkilde og forsinket vitnerapport. Begge var `source: ai`, `status: ready`; svarene ligger i `public/journey-craft-sequence-rea-581fa-re-in-the-same-request-each-small-iphone-webkit/{screen,lure}.json`. Ytterligere to ekte forespørsler kontrollerte tidligere plassering i en egen øving.
- Ekte Marin-opplesning besto på begge plattformer. Prøvene kontrollerer nettverksbuffer og sammenhengende lydklokke, ikke subjektiv lydkvalitet på en fysisk iPhone. Stemmen og avspillingsparametrene er beholdt.
- Alle offentlige prøver brukte isolerte nettleserkontekster. Hovedlagringsmarkøren var urørt; brukerens egen ekspedisjon og nettleserprofil ble ikke åpnet eller endret.

## Publisering

- Ny utgave: `https://delveworn-gupjjscmr-crypto-mickle.vercel.app`, `dpl_F6AhA12t1rxnxGTu8Z6E6ALf8Ws6`.
- `deploy.log`, `promote.log` og `production-final.log` dokumenterer ferdig bygg, flytting av domenet og Ready-status.
- Forrige utgave for eventuell tilbakeføring: `https://delveworn-5g9krduel-crypto-mickle.vercel.app`, `dpl_J7TZodQZfp2pTgzwjKvK9BcVJQvv`.

## Gjenstående arbeid

- Test samtalefortsettelse etter avbrudd: «fortsett», «bruk den», «nei, sett den ved døren først» skal gjenbruke faktisk bygget ting og ikke forsøke å bygge den om igjen. Lag et lite sammenhengende AI-evalueringssett gjennom to rom, med korrigering og gjenopplasting.
- Bedre, gjenkjennelig romgrafikk for ulike konstruerte gjenstander. Denne pakken gjenbruker eksisterende grafikk; motorstøtte betyr ikke at hver mulig konstruksjon allerede har egen illustrasjon.
- Individuelle NPC-motiver, større variasjon mellom rom og én sidegren gjenstår. Varig håndholding er fortsatt utsatt.
- Fysisk iPhone, mikrofon/VoiceOver, førstegangstestere og måling av hele taleveien er ikke erstattet av automatiserte nettleserkontroller.
