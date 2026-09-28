# Living Dungeon – Milo følger og venter

Dato: 28. september 2026. Spillkode: `cee3b1e`.

## Leveransen

Milo kan få en varig følge- eller venteordre gjennom Tilly eller inspeksjonen. Han går en kontrollert bane rundt rommets hindringer, holder kontaktavstand og endrer retning fra sin faktisk synlige posisjon. Gange og omdirigering er gratis. Ordren er ett trygt steg, uten en ekstra godkjenningsboks.

«Vent her» under en pågående vandring tar vare på de synlige posisjonene før ordren gjennomføres. Spilleren kan fortsette å gå mens Milo blir igjen. Ved en uframkommelig rute venter Milo med en tydelig forklaring. Han prøver igjen når spilleren går til et tilgjengelig sted. Venting overlever omlasting. En eksplisitt venteordre må oppheves før romskifte; en følgeavtale fortsetter gjennom rommene.

Nye hente-/holdeoppgaver avslutter følge/vent, og følge/vent avslutter en eksisterende arbeidsoppgave. Det som allerede ligger i Milos hender, forblir der. Kamp, manglende handleevne og en eksplisitt ny plassering avslutter den gamle avtalen. Fungerer sammen med eksisterende kort håndkontakt, uten å fremstille følging som vedvarende håndholding.

Rommet viser en kort status med én følge/vent-knapp. Et åpent rommål presiserer at Milo må hentes hvis han venter. Journalen får faktiske følge-/venteordrer; en replikk om at Milo vil følge er ikke nok til å starte det.

## Lagring og kontrollmodell

- V9 videreføres. Bare nye `help:follow`/`help:stay`-ordrer oppretter kompanjongtilstanden. Gamle handlinger får ikke nye bevegelser eller konsekvenser.
- Frie følgebevegelser lagrer den kontrollerte sluttposisjonen etter samme prinsipp som tidligere lagrede handlingsscener. De spilles ikke om etter senere endringer i romkunst. Retningsskifter bruker begge figurenes synlige posisjoner, også for hindringsberegningen.
- Påfølgende gåtrykk samles fortsatt til én posisjon mellom handlinger. Komprimert journal bevarer den nye posisjonen og blokkeringsstatusen. Ugyldige, uvedkommende eller ufullstendige følgeposisjoner avvises.
- Fri gange avanserer ikke ild, rapporter, løfter eller Milos tidsbaserte henteoppdrag. Sceneanimasjonen kan aldri utføre en ekstra handling.
- Brukerens hovedekspedisjon ble ikke lest eller endret under nettlesertestene. Testene har egen nettleserkontekst og en hovedlagringsmarkør som må forbli urørt.

## Kontrollbevis

- `unit.log`: 282/282 Journey-tester består, inklusive historiske replay-hasher og tale-/bufferregresjoner.
- `final-movement-unit.log`: 21/21 sluttkontroller består etter endringen for synlige føtter og gjenbruk av ruteberegningen. Dette er overlappende kontroller, med én ny avbruddstest: 283 ulike enhetstester totalt.
- `browser-final.log` + `company-browser-final.log`: 36 ulike lokale kombinasjoner i Chromium og iPhone-SE-WebKit godkjent. Dekker følge, avbrudd, omdirigering, redusert bevegelse, lasting, gamle hente-/holdeoppgaver, fri gange og talerekkefølge.
- Den første målrettede nettlesertesten valgte et punkt som allerede var innenfor Milos følgeavstand. Testen ble flyttet til et faktisk nytt mål. Et senere skrivebordsstopp var en tvetydig testselektor mellom inspeksjonsknappen og romknappen; testen velger nå eksplisitt romkontrollen. Sluttkontrollen av alle nye følgetester er grønn i begge nettlesere.
- `lint-final.log` og `build-final.log`: ESLint, TypeScript og produksjonsbygg består. Den første refimplementeringen ble erstattet med Reacts `useImperativeHandle` etter lintkontrollen.
- Følge- og ventevisningen er visuelt kontrollert på liten iPhone-layout, inklusive korte statustekster, synlige knapper og ingen horisontal overflyt.

## Publisering

Vercel-utgave: `https://delveworn-5azvv8xgj-crypto-mickle.vercel.app`, `dpl_Cs8vpSC9TT8QtayUm4PdcKUNUxw5`.

Bygget Ready og aktivert på `https://delveworn.app`. CLI-bevis: `deploy.log`, `promote.log`, `production-after.log`. Tidligere Ready-utgave var `https://delveworn-ovpatp6e7-crypto-mickle.vercel.app`, `dpl_FNHkB9AHgd2G2jVNbyJ29wug9RmX`.

`public.log`: **25/25 offentlige kontroller består** i Chromium og iPhone-WebKit. Én duplisert ekte-AI-prøve på skrivebord er bevisst utelatt; ekte AI prøves i én sammenhengende isolert iPhone-øving.

De to ekte svarene (`public/journey-milo-company-real--031c4-orders-in-isolated-practice-small-iphone-webkit/follow.json` og `stay.json`) bruker nøyaktig én `help`-effekt hver, med henholdsvis `name:follow` og `name:stay`, `risk:safe` og ingen tilleggseffekter. Mellom ordrene går spilleren gratis mens Milo følger. Hovedlagringsmarkøren forblir uendret.

Begge offentlige Marin-prøvene består med ekte syntese. De tester kontinuiteten i planlagte lydblokker fra den bufrede starten, replikkrekkefølge og avbrudd. Dette er ikke en fysisk, akustisk lyttetest på iPhone. Offentlig følge/ventevisning er også inspisert visuelt.

## Avgrensninger og neste steg

Dette er Milos frivillige følge/vent, ikke et universelt system for eskortering eller vilkårlige NPC-ordre. Han bruker eksisterende grafikk og bevegelseskomponenter. Bevegelsen er rutebasert; det er ingen ny kollisjonssimulering for flere figurer som går samtidig. Vedvarende håndholding gjenstår.

WebKit er en automatisert nettlesertest, ikke en fysisk iPhone-/VoiceOver-prøve. Nettverkssvikt og hele stemmekjedens faktiske ende-til-ende-latens er ikke ferdig kartlagt. Førstegangstesting gjenstår.

Neste avgrensede spillpakke i arbeidsplanen er mer presis plassering av faktiske løse gjenstander – eksempelvis en skjerm mellom personer eller en lydkilde ved et kjent anker – med ekte henting, bæring, nedsetting og bevarte eldre lagringer.
