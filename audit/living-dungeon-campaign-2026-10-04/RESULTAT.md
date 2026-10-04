# Living Dungeon — gjennomføring av den helhetlige arbeidsplanen

4. oktober 2026. **Publisert og offentlig kontrollert.** Runtime `ee8f824`, deployment `dpl_Hf4FJzNu5kzTWNwC87tsyRc3rAdh`. [Spill The promises we carry](https://delveworn.app/living-dungeon/campaign).

## Hva som er endret

Den valgfrie elleveromsreisen **The promises we carry** bruker `/living-dungeon/campaign` og en egen lagringsplass. Den starter fra første rom og gjør de eksisterende rutene til en sammenhengende historie: Milo vil hjem, men har selv lovet Thud en vei ut. Spilleren kan bry seg, spørre, avvise eller følge et helt annet mål. Løftet oppretter ingen spillergjeld.

Alle elleve rom har tilstandsavhengig situasjon, mål og valgfri hjelp. Faktisk frigjøring, reparasjon, gjensyn, kraft, eget verktøy, myndighet og avreise får korte personreaksjoner. Korte og lange avslutninger viser faktiske personer, handlinger og ting som står igjen. Ukjente personers skjebne blir ikke diktet inn. Et frivillig kort sluttvalg er fullverdig.

Archive har en fysisk datert oppføring; Lift har en fysisk ruteplate. Begge må faktisk leses lokalt mens de er intakte og lesbare. Gratis lesing bruker ingen kamp-, ild- eller rapporttur. Kunnskapen har kilde og dato/tur, følger journalen og Tillys kontekst, og åpner ikke en rute i seg selv. Nye opplysninger kan pause usendte ideer slik at spilleren kan ombestemme seg.

De to kildegjenstandene har ny malt Delveworn-grafikk. Dokumentet ligger på bordet; ruteplaten vises ved heisen med navn og tilgjengelig trykkflate. Ny start, gjenopptakelse og omstart bevarer de andre lagringsplassene. Den nye varianten er fortsatt et valgfritt valg; standardreisen endres ikke før menneskeprøver støtter det.

Et ekte AI-forsøk avdekket at planker mistet egenskapen som brekkstang når de ble pakket i stoff. Den nye varianten bevarer nå treverktøyets funksjon ut fra faktiske materialer og konstruksjon. Eget navn alene gir ingen evne. Bruk krever fortsatt risiko, kontakt og materialforbruk; en mislykket tvang kan knekke verktøyet. Gamle varianter beholder sin motor.

## Teknisk kontroll

- **22 unike grunnlags-, gren- og historietester:** hele reiser med kort slutt, manuell heis, Thud hjemme før Heart, vannkraft, Foundry/Office, retur og faktisk åpnet nødutgang. Ni historiske v1–v4-verdensfingeravtrykk og to fangede v16-verdens/minnefingeravtrykk er bevart. Alle 24 galleri-kontrollpunkter kan gjenlastes. Første Alcove-fixture manglet reell tillatelse; oppsettet er rettet, regelen er bevart.
- **21 fortellingstester, 5 uavhengige motortester, 4 kø-/reaksjonstester og 1 AI-grensetest** bestod. Ingen fjernkunnskap, fraværende taler, falsk slutt eller automatisk spillerforpliktelse.
- **12 kreative regresjoner** og **53 relaterte eksisterende tilfeller** bestod for treverktøy, faktisk forbruk, delvis feil, risiko og eldre motor.
- Bred journey-kjøring: **915 tilfeller, 913 bestod i første kjøring**. To forventningslister manglet den tilsiktede nye lagringsnøkkelen. Etter retting bestod **5/5 inngangstester**, inkludert eget fortsett-valg og gamle lagringsplasser. Første logg er bevart; dette er ikke presentert som en ny full kjøring.
- Lokale funksjonsprøver: **10/10 unike nettlesertilfeller** på desktop Chromium og iPhone WebKit-emulering. Den opprinnelige mobil-køtesten hadde en testhjelper-race; riktig hendelsesrekkefølge er kontrollert på begge profiler.
- Galleri: **24 tilstander × 2 profiler**, alle elleve rom og relevante før/ettertilstander. Første kjøring bestod 48/50 inkludert to timingtilfeller; begge Alcove-oppsettene er rettet. En etterkontroll på **14/14** dekker Alcove og endret kildegrafikk i Archive/Lift. To separate timingkontroller bestod.
- Lokal typekontroll og målrettet ESLint bestod. Kandidatene har bestått Next-produksjonsbygg. Siste publiserte identitet og offentlig kontroll dokumenteres nedenfor.

Se [PLAN_COVERAGE.md](PLAN_COVERAGE.md) for HD01–HD12 og konkret rom-/risikotabell, [TIMING.md](TIMING.md) for atskilte UI- og provider-målinger og [ARTWORK.md](ARTWORK.md) for bildefiler og endelige prompts.

## Faktiske AI-kall

Fire hovedforespørsler, fire providerforsøk, null TTS. Ingen endring i modeller, Marin eller kvoter. Alle brukte isolerte syntetiske lagringer.

1. Polstret brekkstang: faktisk avvist/avklart. Motorinkonsistensen er rettet med gratis regresjoner; samme betalte idé er ikke forsøkt på nytt for å produsere en suksess.
2. Datert kilde: faktisk lesing lagret kunnskap, uten tidsforbruk eller annen verdensendring.
3. Oppfølging med Milo: samtalen brukte kilden og hans tidligere utsagn, uten spillergjeld eller endring av Thud i et annet rom. Replikken la til ustøttet tidsrekkefølge og blandet dokumentfakta inn i eget minne. To generelle instruksjoner er strammet inn; det gamle svaret er bevart. Fire gratis gjenlastings-/instruksjonsprøver bestod, men ingen betalt omkjøring ble gjort. Se [semantisk vurdering](LIVE_SEMANTIC_REVIEW.md).
4. Informert kort slutt: spilleren og Milo brukte den fungerende heisen hjem; Heart og Thuds posisjon/hjemstatus forble uendret.

De tre siste mekaniske kontrollene bestod med faktiske tilfeldige kast og gjenlasting. Dette er ikke fire hele AI-gjennomspillinger og ikke fire vellykkede kreative forslag. [Kallbudsjettet](PAID_CHECK_BUDGET.md), `live-ai.json` og `live-ai-remaining.json` bevarer også avvisningen og alle tidsdata.

## Gjennomføringsgrense

Betinget ny Witness-agenda, et nytt kamptrekk, startvarianter og ekstra atmosfærelyd er uttrykkelig ikke valgt uten observasjoner som begrunner dem. Eksisterende kamp, motspill og snarveier består. Ingen nye rom, valutaer eller generelle regissørsystemer er lagt til.

**Uutført:** mennesker som vurderer interesse og innlevelse, fysisk iPhone, mikrofon, hørbar Marin og VoiceOver. [HUMAN_PLAYTEST.md](HUMAN_PLAYTEST.md) inneholder nøytral prøveprotokoll og tomme resultatfelt. Førstegangsspillere, erfarne spillere og styrte delprøver skal ikke blandes sammen som samme bevis.

Den tekniske varianten kan leveres. Påstanden om at hele spillet er blitt spennende og gripende krever disse menneskeprøvene.

## Publisering og siste kontroll

`ee8f824` er publisert på [delveworn.app/living-dungeon/campaign](https://delveworn.app/living-dungeon/campaign). Kandidatens [bygg](final-deploy.log), [promotering](promote.log) og [offentlig HTML-identitet](PUBLIC_RELEASE.json) viser samme deployment `dpl_Hf4FJzNu5kzTWNwC87tsyRc3rAdh` / `delveworn-7ifjcf0i2-crypto-mickle.vercel.app`.

[Offentlig funksjonskontroll](public.log): **22/22**, fordelt på desktop Chromium og liten iPhone WebKit-emulering. Den omfatter ny kilde/journal/reload, egen start/omstart, kansellert tolkning, køpause, personlig slutt, gammel inngang/øving/modusruter og syntetisk lyd-buffer/rekkefølge/avbrudd. [Offentlig heisplatekontroll](public-lift.log): **2/2**, inkludert trykkbar kilde, navn, bilder som lastes og ingen sidefeil. All API-tolkning/opplesning i disse kontrollene er avskåret eller simulert; ingen ekstra betalende kall ble brukt.

Den publiserte inngangssiden og ferske åpningen ble også visuelt gjennomgått i nettleseren. Standardknappen peker fortsatt på `/living-dungeon/heart`; den nye reisen ligger som eget valg. Ingen handling ble sendt i brukerens ekspedisjon.

Visuell gjennomgang omfatter [begge kontaktarkene](visual-review/README.md). Thud-målet kunne ses fullt med vanlig videre rulling; bildet med overlapp dokumenterer ikke utilgjengelig innhold. Kort sceneavspilling og syntetisk talerekkefølge er kontrollert; fysisk lyd er fortsatt uutført.

Gjennomførbare tekniske deler av de tolv pakkene er ferdig. Neste beslutningsgrunnlag er menneskeprøvene og de konkrete fysiske kontrollene, ikke en ny automatisk utvidelse av innholdet.
