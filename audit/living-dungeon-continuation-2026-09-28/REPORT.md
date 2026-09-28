# Living Dungeon – fortsettelse etter avbrudd, 28. september 2026

Kilde: `2bc5d3e`. Publisert og bekreftet **Ready** på https://delveworn.app.

Utgave: `https://delveworn-h0b7ecwc1-crypto-mickle.vercel.app`, ID `dpl_2ej5TvrV7dz2wwuzK5tYVrr6Xecp`. Forrige utgave for eventuell tilbakeføring: `https://delveworn-gupjjscmr-crypto-mickle.vercel.app`, ID `dpl_F6AhA12t1rxnxGTu8Z6E6ALf8Ws6`. Domenet ble flyttet først etter lokale kontroller og den fulle kandidattesten med ekte AI.

## Feilen og endringen

En ekte AI-prøve på forrige produksjonsutgave avdekket en konkret feil: Etter vellykket bygging av en bjellefelle, mislykket plassering og ugjort utløsning ble «Fortsett.» tolket som reise til Kevin. Det var en mekanisk gyldig handling, men feil videreføring av spillerens plan. Prøven «Ring den.» etter mislykket utløsning i arkivet fungerte allerede. Begge svarene er bevart i `baseline.json`.

Tilly får nå de tre siste handlingsforsøkene fra validert gjenavspilling, med fullførte, mislykkede og ikke forsøkte steg. En vellykket konstruksjon peker på sin faktiske ID; en mislykket konstruksjon får ingen oppdiktet gjenstand. Senere ugjorte steg knyttes til det faktisk bygde objektet. Fysisk utførelse før sluttreplikker, grupperte samtaler og eldre atomiske handlinger holdes adskilt.

Dette er historikk, ikke en kø som utfører gamle handlinger automatisk. Ny beskjed blir et nytt forslag, kontrollert mot nåværende rom. Rettelser erstatter den gamle resten. Fullførte steg skal ikke gjentas, og brukte materialer eller ting i et annet rom blir ikke tilgjengelige fordi historikken nevner dem. Fri gange, inspeksjon, preferanser og reload utfører ingen gammel rest.

Ingen motorregel, lagringsversjon, produksjonslagring, taleinnstilling eller kvote er endret. Historikken beregnes under den eksisterende ene gjenavspillingen, uten ekstra replay eller ekstra modellkall.

## Kontrollgrunnlag

- `unit.log`: **321/321 enhetstester** bestått, inkludert ni nye kasus. Kontrollerer faktiske konstruksjoner, tre typer avbrudd, rettelse, konsumering, romskifte, arkiv/reload, bounds, ikke fremførte replikker og avvisning av klientoppdiktet fortsettelse. Eksisterende tester bekrefter historiske verdenshasher og talerekkefølge.
- `local.log`: **10 beståtte nettleserkombinasjoner**, seks tilsiktede live-skips. Fire kontroller av videreføring/rettelse og seks kontroller av buffer, rekkefølge og avbrutt tale, fordelt på Chromium og 320-pikslers iPhone-WebKit.
- Lokale rombilder er visuelt sett på desktop og mobil. Samme felle er synlig etter plassering, rettelse, replay og reload; ingen ombygging eller dobbel lagring.
- `build-final.log`: produksjonsbygg og typekontroll godkjent. ESLint godkjent for endrede kilder/tester; `manual-lint.log` bekrefter det endelige evalueringsskriptet.
- Første lokale testkjøring hadde én feil i en gang-fixture, og første bygg av evalueringsskriptet hadde en TypeScript-feil. Begge ble rettet før godkjente sluttkontroller; opprinnelige logger beholdes.

## Ekte AI og offentlig etterkontroll

`candidate-ai.json` / `candidate-ai.log`: **5/5 faktiske AI-prøver** består før publisering: «Fortsett.» etter mislykket plassering; «Nei, sett den ved Milo først. Ikke ring den ennå.»; «Ring den.» etter reload med Witness markert; en oppbrukt felle; en felle etterlatt i forrige rom. De siste to gir avklaring uten fysiske effekter. Samme laget gjenstand brukes i de tre første.

Den første kandidatkjøringen hadde en for streng test som krevde fjernutløsning også for den åpne formuleringen «ring den». Modellen valgte gyldig direkte ringing av riktig gjenstand. Testen er rettet til å tillate begge metodene for denne formuleringen; «fortsett» krever fortsatt de faktiske opprinnelige ugjorte stegene. `candidate-ai-first.json` bevarer observasjonen. Ingen spillkode ble endret for å få testen til å godta den.

`public.log`: **13 bestått, 1 feilet, 2 tilsiktede skips**. Alle spill- og AI-kontrollene består, også tre nye faktiske AI-forespørsler gjennom mobilgrensesnittet. Fire scenarioer demonstrerer videreføring/rettelse uten ny bygging, riktig turbruk, replay og reload. Hovedlagringen er en separat kontrollverdi som aldri endres. Seks talekontroller med simulerte lydpakker består. Ekte Marin på WebKit består med sammenhengende lydklokke.

Den ekte Marin-prøven på Chromium fikk HTTP 503 `voice_timeout` etter omtrent 20 sekunder, uten første lydblokk. Én ny nettleserprøve feilet på samme måte (`voice-recheck.log`); dette er ikke hakkete bufferavspilling, fordi lyden aldri startet. En separat sammenligning av **samme faste øvingsreplikk** via API mot både gammel og ny utgave ga 200 og full PCM-respons (henholdsvis 3,90 og 2,36 sekunder målt av curl). Årsaken er fortsatt uavklart; vi har ikke endret talekoden, tidsgrensen, Marin-profilen eller kvotene. Sammenligningen er ikke i seg selv bevis for fungerende nettleseravspilling. Siste Chromium-prøve **består** (`voice-after-comparison.log`, 9,6 sekunder for scenarioet) og bekrefter sammenhengende lydklokke fra bufferstart. Dermed er alle **14 distinkte offentlige kontroller** demonstrert bestått, men de to tidligere tidsavbruddene er reelle og står fortsatt som et åpent driftsproblem. De er ikke fjernet fra rapporteringen eller erklært reparert.

En separat romfeil ble oppdaget under den visuelle sluttkontrollen: etter uavhengig utløsning av en plassert felle kan Witness sin vanlige tilnærming bli fulgt av rapportkurérens tilbakestilling. Figuren ender på samme punkt, selv om rapporten faktisk forsinkes. `witness-followup-probe.json` viser både den planlagte bevegelsen og feil sluttposisjon. Dette lå allerede i v9-motoren og ble ikke endret i denne pakken. En rettelse trenger historisk regelgrense, ikke bare nye animasjoner. Den står først i neste arbeidsoppgave.

## Begrensninger og videre arbeid

Dette er et avgrenset forbedret samtalegrunnlag, ikke en garanti for at alle formuleringer blir forstått. Tre nylige handlingsforsøk suppleres av tidligere faktaminne og samtaleråd. Gamle avbrudd som ikke lenger er aktuelle skal ikke vekkes til live automatisk. Ingen ny persistent planlegger eller fortsettelse utover journalgrensen er innført.

Den visuelle kontrollen avdekket videre arbeid: bjellefellen tegnes fortsatt mest som en tauring; en undersøkende Gary kan overlappe spilleren; rapportkortet tar mye vertikal plass på 320-bredde. Etter Witness-/stemmekontroll bør neste visuelle pakke prioritere gjenkjennelig konstruksjonsgrafikk basert på faktiske funksjoner/materialer, deretter skille figurer ved sluttposisjon og stramme inn rapportstatus på mobil. Ikke endre historiske utfall for å rette presentasjonen.

Fysisk iPhone/VoiceOver, akustisk lytting på telefon, førstegangstestere og hele stemmekjedens brukeropplevde ventetid gjenstår.
