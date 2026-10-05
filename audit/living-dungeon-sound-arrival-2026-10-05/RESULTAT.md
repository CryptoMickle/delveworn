# Living Dungeon: romlyd, åpning og riktig aktør

Kontrollnotat 5. oktober 2026. **Endelig kodeversjon `bb51e99` er publisert og Ready på delveworn.app.** Den første leveransen `f6695f2` besto 72/72 offentlige nettlesertilfeller. Etter en liten visuell retting besto `bb51e99` 24/24 offentlige etterkontroller. Kjøringene overlapper og er ikke 96 unike tester. Produksjonsbygg og promotering er bekreftet; fysiske og menneskelige kontroller er fortsatt uutført.

## Implementert

- Kampanjen åpner i rommet: Milo prøver å kalle spilleren inspektør, og Gary spør hva som skal inspiseres. En kort Tilly-linje inviterer spilleren til å spille med, fortelle sannheten eller finne på noe annet. Forklaringen av spillet er fortsatt tilgjengelig i Help. Åpningen bruker ingen tur, innfører ingen tvungen rolle eller nedtelling og endrer ingen lagret verdensdata.
- AI-konteksten får de samme åpningsreplikkene. Kontroller med en simulert modell dekker «the locks», ærlig avvisning av inspektørrollen og et fysisk forsøk med planker. Dette beviser kontrakten mellom scene og tolkning, ikke kvaliteten på en ny virkelig modellrespons.
- Gary kan faktisk låse opp Milos opprinnelige lenke med nøkkelen han selv bærer. Samarbeid må være oppnådd; et usikkert forsøk kan avslås. Gary går til Milo, spilleren blir stående, lenken fjernes og Gary beholder nøkkelen. Journal og synlig hendelse bruker riktig aktør. En sperret vei, annen binding, manglende nøkkel eller utilgjengelig person kan ikke omgås gjennom replikktekst.
- En ny presentasjonshendelse skiller sverdsving fra faktisk treff. Bom kan ha svinglyd uten trefflyd; brannskade utløser ikke metallisk sverdtreff. Hendelsene beskriver bekreftet spillutfall og skriver ikke om lagringen.
- En første lokal, prosedyregenerert lydpalett inneholder **17 hendelseslyder og fire romteksturer**: blant annet skritt, klokke, lås/lenke, dører, overlevering, kamp, treverk, vann, ild og maskineri. Lyd følger de viste hendelsene; avklaring spiller ikke en oppdiktet suksess. Pause, skjult vindu, mute, neste hendelse og slutt rydder lydkøen. Reload spiller ikke historiske hendelser på nytt.
- Romlyd har egne nivåer. Tale demper romlyd; aktiv mikrofon stanser den. I kontinuerlig talemodus er romtekstur og skritt stille, slik at gjentatte skritt ikke sperrer «Stop» gjennom hele vandringen. Korte handlingslyder beholdes. Den faktiske Web Audio-kilden sperrer syntetisk mikrofoninput synkront og lar samme opptak fortsette etterpå.
- En blokkert reise viser forklaringen i Journey og bevarer en allerede skrevet, urelatert idé.

## Lagringer og kompatibilitet

Gary-handlingen bruker en tidligere ugyldig `operate`-kombinasjon med Gary, Milo og Iron key. Ingen historisk gyldig handling får ny betydning. Tester sammenligner ni faste eldre verdenshasher og kontrollerer nøyaktig replay, komprimering, aktørposisjoner, nøkkelbesittelse og redningsforfatter. Nye åpningsreplikker er bare presentasjon. Testene bruker syntetiske lagringer; brukerens faktiske lagringer er ikke åpnet eller endret.

Samlet regresjonskjøring fant også en faktisk presentasjonsfeil: generell tekst om frigjort Thud skjulte hvor selen var montert eller at den var brukt opp, og om en vei hjem var tilgjengelig. `restraintDescription` bruker nå den eksisterende, tilstandsbaserte kapittelbeskrivelsen for frigjort Thud. Beskrivelsen av låst lenke/jernklemme og historisk lagret tekst er uendret. De to opprinnelige feilene er bevart i [reproduksjonsloggen](evidence/chapter-description-reproduced-failure.log); [kontroll etter retting besto 2/2](evidence/chapter-description-fixed-2.log), inkludert at visning og AI bruker samme oppdaterte beskrivelse.

Tre andre regresjoner i samlet testkjøring viste at den nye aktørkontrollen blandet setningsledd: «I unlock Milo ... ask Gary to open the gate» ble feilaktig lest som om Gary skulle frigjøre Milo. Kontrollen krever nå at Gary og frigjøringen står i samme eksplisitte forespørsel. Negerte, hypotetiske og sammensatte handlinger er dekket, og den tidligere kontrollen for en utelatt sluttport beholdes. [Siste kontroll besto 41/41](evidence/gary-operator-fixed-41.log), inklusive de tre feilene og lagrede historiske verdenshasher. Ingen endring i spillmotorens replay var nødvendig.

## Kontrollbevis

Tallene nedenfor gjelder utførte kjøringer og overlapper delvis. De skal ikke summeres til et antall unike tester.

| Kontroll | Faktisk resultat | Kilde |
| --- | --- | --- |
| Gary, kamp, eierskap, gamle verdener, romhendelser og plassering | 110/110 bestått | [Logg](evidence/gary-regressions-110.log) |
| Siste Gary-/kamp-/åpningskontroll, inklusive tre simulerte tolkinger | 29/29 bestått | [Logg](evidence/gary-combat-arrival-29.log) |
| Lydmotor, lyd fra scene og kontinuerlig tale | 44/44 bestått | [Logg](evidence/sound-handsfree-unit-44.log) |
| Åpning, Garys frigjøring, blokkert reise og romlyd i Chromium og smal WebKit-visning | 20/20 bestått | [Logg](evidence/world-sound-arrival-travel-20.log) |
| Pågående talehandling gjennom Things/Journal/Inspect og opplesningsretry uten dobbel handling | 8/8 bestått | [Logg](evidence/voice-continuity-8.log) |
| Kontinuerlig tale: 20 ytringer, handlingslyd, ekte AudioWorklet og gå/stopp | Fire desktoptilfeller bestått; fire WebKit-tilfeller bestått etter én rettet testselektor | [Desktop](evidence/handsfree-desktop-4.log), [WebKit første kjøring: tre bestått og én testfeil](evidence/handsfree-webkit-partial.log), [worklet begge nettlesere etter retting](evidence/handsfree-worklet-final-2.log) |
| Bevisst ombestemmelse under planlegging og avbrudd av opplesning | To desktoptilfeller bestått | [Logg](evidence/handsfree-interruption-2.log) |
| Eksisterende rom-/desktopkontroll | 18/20 bestått i første kjøring; begge Old Lift-tilfellene besto separat etter navigasjonstimeout under tung samtidig testlast. Alle 20 tilfeller er dermed kontrollert, fordelt på to kjøringer | [Første kjøring](evidence/room-voice-first-42.log), [Old Lift 2/2](evidence/old-lift-final-2.log) |
| Første samlede `npm test` | 1679/1684 bestått; fem feil identifisert, rettet og etterkontrollert i de to radene nedenfor | [Opprinnelig full logg](evidence/all-unit-first-1684.log) |
| Etterkontroll av frigjort Thud, sele og oppdatert AI/inspeksjon | 2/2 bestått | [Logg](evidence/chapter-description-fixed-2.log) |
| Etterkontroll av aktør, sammensatt portforespørsel og Gary-tjeneste | 41/41 bestått; inkluderer de tre resterende opprinnelige feilene | [Logg](evidence/gary-operator-fixed-41.log) |
| Siste kontroll av synlig åpningsdialog | 2/2 bestått i Chromium og smal WebKit-visning | [Logg](evidence/arrival-visible-final-2.log) |
| Produksjonsbygg etter regresjonsrettingene | Bestått, inklusive TypeScript og alle genererte sider | [Bygg](evidence/production-build-f6695f2.log) |
| Offentlig nettleserkontroll av `f6695f2` | 72/72 bestått på 8,3 minutter; seks testfiler i Chromium og smal WebKit-visning | [Full logg](evidence/public-f6695f2-72.log) |
| Lokal etterkontroll av tekstoverlapp, `bb51e99` | 18/18 lyd- og åpningstilfeller samt 6/6 tale-/avbruddstilfeller bestått | [18 tilfeller](evidence/caption-local-bb51e99-18.log), [6 tilfeller](evidence/caption-speech-bb51e99-6.log) |
| Bygg og lint av `bb51e99` | Bestått; ingen spillmotorendring | [Bygg](evidence/caption-build-bb51e99.log), [lint](evidence/caption-lint-bb51e99.log) |
| Offentlig etterkontroll av endelig `bb51e99` | 24/24 bestått på 1,4 minutter: åpning, Garys frigjøring, tale, avbrudd og romlyd i to nettlesere | [Full logg](evidence/public-bb51e99-24.log) |

De ti unike talemodustilfellene fordeler seg på seks desktoptilfeller og fire WebKit-tilfeller. Worklet-retesten inneholder ett allerede bestått desktoptilfelle og teller ikke som et ellevte unikt tilfelle. Typessjekk, avgrenset lint og `git diff --check` er bestått, og siste produksjonsbygg etter regresjonsrettingene er bestått. Den opprinnelige fulle enhetstestkjøringen hadde 1684 tester med fem feil; de fem ble rettet og kontrollert separat. En helt ny grønn kjøring av alle 1684 er ikke dokumentert.

Sporede testfiler under `frontend/tests/`: `journey-gary-release.test.ts`, `journey-combat-receipts.test.ts`, `journey-player-service-claims.test.ts`, `journey-npc-operation.test.ts`, `journey-world-rules.test.ts`, `journey-combat.test.ts`, `journey-room-events.test.ts`, `journey-interaction-staging.test.ts`, `journey-sound-engine.test.ts`, `journey-sound-scene.test.ts`, `journey-handsfree.test.ts`, `journey-chapter-description.test.ts` og `journey-opening-gate-sequence.test.ts`. Nettleserbevis ligger i `tests/e2e/journey-arrival-gary-release.spec.ts`, `journey-blocked-travel-draft.spec.ts`, `journey-world-sound.spec.ts`, `journey-voice-continuity.spec.ts`, `journey-handsfree-flow.spec.ts` og `journey-desktop-room.spec.ts`.

Sentrale regresjoner heter blant annet «a blocked path cannot unlock Milo at a distance», «the saved result, actor positions and rescue author survive exact replay and compaction», «arrival context supports honest-role-rejection without forcing the inspector role», «a clarification never plays a success cue or changes the world» og «a real action cue holds synthetic mic input before React updates, then the same mic accepts fresh speech».

### Etterfølgende visuell retting

Visuell gjennomgang etter 72/72 avdekket at en gjentatt handlingsetikett i selve rommet kunne dekke Milo akkurat når Gary frigjorde ham. `bb51e99` skjuler bare denne ekstra etiketten ved fysiske handlinger. Handlingsbeskrivelsen blir stående i de synlige avspillingskontrollene; replikk- og avbruddstekst er fortsatt synlig i rommet. En ekstra nettleserassert kontrollerer frigjøring uten denne overlappingen. Ingen spillregel, lagring eller AI-forespørsel er endret.

[Desktop etter rettingen](evidence/screenshots/caption-bb51e99-desktop-gary-unlocks.png), [smal WebKit etter rettingen](evidence/screenshots/caption-bb51e99-iphone-gary-unlocks.png) og [avbruddsforklaring med stor tekst](evidence/screenshots/caption-bb51e99-iphone-interruption.png) er bevart uendret. Lokale kontroller besto 18 + 6 tilfeller, og offentlig etterkontroll av `bb51e99` besto 24/24. De tidligere 72 offentlige tilfellene gjelder `f6695f2`; de skal ikke tilskrives den etterfølgende rettingen.

### Arkiverte signal- og bildebevis

[Den maskinlesbare 20-testers rapporten](evidence/world-sound-arrival-travel-20.json) inneholder ti vedlegg fra faktiske Web Audio-kilder: klokke, lås/port, skritt, slukket ild og pause ved tap av fokus i to nettlesere. De er også dekodet under `evidence/native-sound/`; dette er kildetidspunkt og avspillingsstatus, ikke en hørbar kvalitetsvurdering. [Manifestet](evidence/release-evidence-manifest.json) angir opprinnelig fil, størrelse og SHA-256.

Fem uendrede skjermbilder fra lokale kontroller er bevart under `evidence/screenshots/`: [Milos åpning](evidence/screenshots/local-iphone-arrival-milo.png), [Garys spørsmål](evidence/screenshots/local-iphone-arrival-gary.png), [Gary går til Milo](evidence/screenshots/local-iphone-gary-approaches.png), [Gary låser opp](evidence/screenshots/local-iphone-gary-unlocks.png) og [lydinnstillinger](evidence/screenshots/local-iphone-sound-settings.png). De dokumenterer den lokale WebKit-visningen i testmiljøet, ikke en fysisk iPhone. De fem bildene er fra før den etterfølgende tekstoverlapprettingen; de tre nyere bildene over dokumenterer denne rettingen.

Offentlige bilder fra endelig `bb51e99`: [Gary frigjør Milo](evidence/screenshots/public-bb51e99-iphone-gary-unlocks.png) og [lydinnstillinger](evidence/screenshots/public-bb51e99-iphone-sound-settings.png), begge i smal WebKit-visning. Hovedoppgaven gjennomgikk disse visuelt. Fra forrige offentlige versjon `f6695f2` er også [desktopfrigjøringen før etikettjustering](evidence/screenshots/public-f6695f2-desktop-gary-unlocks.png) og [Old Lift på bred skjerm](evidence/screenshots/public-f6695f2-desktop-old-lift.png) bevart. Endelig desktopfrigjøring ble visuelt kontrollert lokalt i bildet over. Ingen av disse bildene stammer fra en fysisk iPhone.

## Lydprøve og grenser for beviset

[24 sekunders WAV-prøve](sound-sample.wav) bruker den faktiske lokale PCM-paletten. [Maskinell kontroll](sound-sample-verification.json) viser gyldig mono WAV, 24 kHz, 16 bit, 576 000 prøver, ingen klippede prøver og toppnivå omtrent −12,86 dBFS. [Tidslinjen](sound-sample-timeline.txt) identifiserer lydene. Dette er format- og signalbevis, **ikke en vurdering av om lydene oppleves gode**.

Klokken varer 0,82 sekunder; med 0,15 sekunders lydhale kan mikrofonpausen for denne lyden være omtrent 0,97 sekunder. Andre lyder og sekvenser kan vare lenger. Dette er ikke en global maksimal responstid. Skritt er undertrykt i kontinuerlig talemodus nettopp for å bevare muligheten til å stoppe vandringen med stemmen.

**Uutført:** fysisk iPhone/Safari, virkelig mikrofon og høyttaler, hørbar kvalitetsvurdering, akustisk ekko, VoiceOver og observasjon av en faktisk førstegangsspiller. WebKit i testmiljøet og syntetiske lydprøver erstatter ikke dette. Vi har derfor ikke dokumentert at spillet nå oppleves gripende for mennesker.

## API-forbruk og publiseringsstatus

Ingen nye betalende AI-, transkripsjons- eller talekall ble gjort i denne pakken. Marin-oppsett, modeller og kvoter er beholdt. Den eksisterende [forbruksloggen](../living-dungeon-flow-2026-10-04/PAID_CHECK_BUDGET.json) har fortsatt `known: false`: ni hovedforespørsler er sendt, åtte providerforsøk er kjent, og antallet providerforsøk for den siste observerte UI-forespørselen er ukjent. Tidligere registrert tale/transkripsjon er ett forsøk av hver. Usikkerheten skal ikke omtales som et bekreftet totalforbruk.

**Endelig publisert versjon:** `bb51e992aa1e5630f44cae3cc343add7335ecc79`, deployment `dpl_BcFNCuKJ3rMczCw7MNZPfUBntrXq`, produksjonsadresse `https://delveworn-ikzeht4y8-crypto-mickle.vercel.app`, publisert på [delveworn.app](https://delveworn.app/living-dungeon/campaign). [Deploymentloggen](evidence/production-deploy-bb51e99.log), [promoteringen](evidence/production-promote-bb51e99.log), [oppslaget av delveworn.app](evidence/production-inspect-bb51e99.log) og [kandidatens HTTP 200](evidence/production-candidate-bb51e99.log) dokumenterer publiseringen. Offentlig etterkontroll besto **24/24**.

Forrige leveranse `f6695f207996373d34956144c7d71ee23312a756` brukte deployment `dpl_HNsoKb6EkTJ3TQkzLTAWYgHQuNFE` og besto **72/72** offentlige nettlesertilfeller. [Deployment](evidence/production-deploy-f6695f2.log), [promotering](evidence/production-promote-f6695f2.log) og [oppslag](evidence/production-inspect-f6695f2.log) er beholdt som historiske bevis. Byggene fullførte med eksisterende avhengighetsvarsler. Resultatene 72 og 24 gjelder to kodeversjoner med overlappende dekning; de skal ikke summeres som unike tester.

Alle planlagte automatiske kontroller omtalt i publiseringsdelen er avsluttet. Fysiske og menneskelige kontroller over er fortsatt uutført; dette er ikke en bekreftelse på opplevd lydkvalitet eller hvor gripende spillet er.
