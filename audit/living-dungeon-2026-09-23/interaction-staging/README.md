# Living Dungeon: fysisk nærhet og samhandling

Kilde: `6ea8c14`. Arbeidet gjelder den frie hovedekspedisjonen og den delte læringsmodusen. Alle nettlesersjekker bruker isolert lagring; brukerens ekspedisjon er ikke åpnet.

## Endringer

- Godkjente samtaler viser spilleren som går til samtaleavstand før første replikk. Figurene vender seg mot hverandre. Uttrykkelig roping kan skje på avstand.
- Overleveringer og forespørsler om nærkontakt bruker kortere avstand. Kevin gir hammeren først når mottakeren er fremme. Den som mottar kan også være Milo. Personene går rundt arbeidsbenken, og nærkontakt tillates ikke visuelt gjennom bordplaten.
- Løse ting hentes på stedet. Bygging oppsøker materialene og arbeidsbenken; et ferdig byggverk bæres deretter til målet.
- Frigjøring, binding, vann, fakler, porter, kamp og avvæpning får tilnærming før sin synlige virkning. En bundet figur går ikke rundt før frigjøring.
- En vakt går til lydkilden og tilbake til posten når distraksjonen er over. Ved rombytte går spilleren og frigjorte Milo mot utgangen først.
- Hver visuell hendelse har sin egen romtilstand. Figurer, eierbytte, bindinger og dører vises i riktig trinn, fremfor å vise sluttresultatet under hele avspillingen.
- Spillerens eksisterende ganggrafikk følger hver sving. Andre figurer har en lett gangbevegelse og følger den beregnede ruten. Pause, fortsett, neste, ferdig, gjenta og redusert bevegelse støttes.
- Et nytt gulvtrykk under automatisk gange starter fra den synlige posisjonen. Godkjent handling brukes ikke om igjen. Vanlig gåing bruker fortsatt ingen tur eller AI-kall.
- Nye handlinger lagrer sluttposisjonene som avgrenset presentasjonsdata i versjon 3. V1/V2-historikk omberegnes ikke med ny koreografi. Posisjonene beholdes ved oppfriskning, og ukjente figur-ID-er/ugyldige koordinater avvises.
- Inspeksjon beskriver hvor en flyttet figur faktisk står, og etiketten for overlevering ligger under figurene slik at møtet er synlig.

Dette er ingen ny fysikkmotor eller hånd-/armrigg. Nærkontakt uttrykkes med plassering og retning; eksisterende spilleregler avgjør fortsatt hvilke handlinger som faktisk lykkes. Figurene vandrer ved relevante handlinger, uten tilfeldige bakgrunnsturer. Stemmelesningen av utfallet er fortsatt én samlet opplesning.

## Kontroll

- 81 enhetstester bestått, inkludert stier rundt benken, avstander, feilslått handel/kamp, bunden Milo, lydreaksjon, romreise, gamle lagringer og V3-gjenoppretting: `all-unit-final.log`.
- 64 unike lokale nettlesertilfeller på Chromium og iPhone WebKit: 12 samhandling, 6 romhendelser, 12 fri gåing, 12 figurbevegelse, 22 stemme. De 24 tidligere gå-/figurtilfellene bestod i `browser-regression.log`; samhandling/rom/stemme har siste kontroll i `browser-visual-final.log` (40/40).
- Første WebKit-kontroll avdekket en gammel CSS-overgang som fortsatte å gli under neste replikk. Overgangen ble fjernet, og animasjonsoppsett/rydding ble flyttet til layout-effekt. Kontrollert på nytt.
- To eldre redningstester ventet på en åpen port før de lette etter frigjøringen. De ble oppdatert til den faktiske nye rekkefølgen: tilnærming → fri Milo → senere åpen port. Begge passerer.
- Typekontroll, ESLint, `git diff --check` og produksjonsbygg bestått. Se loggene.
- Visuell kontroll: `local-screens/` viser blant annet samtale og tett overlevering hos Kevin, Witness, Gary ved lyd, frigjøring og bygging. Fysisk iPhone er ikke brukt; mobilkontrollen kjører WebKit med iPhone-visning.

## Publisering

Publisert og promotert til **delveworn.app** fra `6ea8c14`:

- Deployment `dpl_DqSKjm7HMqSAcVpjCDrKvqEAg7k1`, [produksjonsbygg](https://delveworn-40c023gd9-crypto-mickle.vercel.app). Vercel bekreftet READY før promotering; `deployment.log` og `promotion.log`.
- Ekte AI på dette bygget mottok en syntetisk V3-journal og foreslo å gi Kevins faktiske hammer. Forslaget ble validert, gjennomført i isolert tilstand, koreografert til kontaktavstand og lagret/gjenopprettet. `live-input.json`, `live-reply.json`, `live-verification.json`. Ingen brukerlagring eller mikrofondata inngår.
- Alle 12 offentlige samhandlingstilfeller er kontrollert på desktop/iPhone WebKit. Første kjøring ga 11/12: pausetesten leste posisjonen før Web Animations hadde fullført sin asynkrone pause. Testen venter nå på `Animation.ready` før den krever helt uendret posisjon. Begge nettlesere passerte ny kontroll uten produktendring; `public-browser.log` og `public-pause-check.log`.
- Offentlig visuell kontroll av Kevin-overlevering og Witness-nærkontakt er lagret i `public-screens/`. Pause og samtale før nærmere overlevering er også dokumentert.

Eksisterende ekspedisjon kan fortsette etter oppfriskning av siden. Ingen nye AI-kall, turer eller tilfeldige utfall legges til for gange, pause eller gjentatt avspilling.
