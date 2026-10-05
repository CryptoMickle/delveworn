# Samhandling som vises i rommet

Dato: 5. oktober 2026. Utgangspunkt: publisert spillkode `75abc84`, dokumentert i `94306df`. Status: spillkode `dc78d68` publisert og offentlig etterkontroll bestått.

## Hva som er endret

Den eksisterende bevegelsen frem til en person eller ting er videreført. Selve handlingen får nå et presentasjonsgrunnlag med faktisk utfører, deltaker, verktøy og posisjoner etter den godkjente tilnærmingen. Dette gjelder utførte hendelser; et AI-forslag, utelatt steg eller avvist handling får ingen falsk fullføringsbevegelse.

- Samtaler skiller taler fra lytter. Figurer vender seg mot den de samhandler med. Tillys refleksjon gjennom portrettet gjør ikke spilleren til taler.
- Overlevering viser den virkelige gjenstanden mellom giverens og mottakerens hender. En oppplukking starter ved gjenstanden og ender i mottakerens hånd. Å ta uten tillatelse skiller seg fra en gave: eieren får ingen frivillig tilbybevegelse.
- Gary går fortsatt selv til Milo og bruker sin egen nøkkel. Spilleren får ingen feil verktøybevegelse. Gary beholder nøkkelen.
- Kannen vippes i hånden; vann følger en synlig strøm til målet. En enkelt hellehandling gjentas ikke for hver tilstand som endres. Det faktiske stoffet bæres til og dekker flammen ved slukking.
- Reparasjon viser både den valgte delen og beholdt verktøy. Milo har en støttebevegelse ved det faktiske arbeidsstedet og fortsetter å arbeide gjennom den felles reparasjonen. Arbeid vises før en ferdig reparert port åpner.
- Bygging viser de valgte materialene og så det faktiske nye byggverket. Mat/brukt gjenstand holdes ved hånden og ansiktet.
- Et mistet sverd faller fra den faktiske holderen; det vises ikke som en frivillig gave. Gulvrekvisitten er skjult under flyttingen, og animasjonen lander med samme mål, størrelse og orientering som den endelige grafikken.
- Pause fryser kropp, ben, rekvisitter og avspilling. Fartsbytte bevarer synlig fase og posisjon; gangrytmen følger også 2×. Done, Replay og reload utfører ingen handling på nytt. Redusert bevegelse beholder forståelige statiske signaler.

Ingen nye pakker eller eksterne grafikkressurser er lagt til. Den eksisterende malte grafikken brukes. Valgbare figurer, navn og helse ligger utenfor kroppens lille bevegelse, slik at trykkmål og faktiske føtter blir stående.

## Kontrollgrunnlag

- [221/221 relevante enhetsprøver](evidence/unit-final.log) består: faktiske roller/materialer, avbrudd, NPC-operasjoner, kontakt, Milo, reparasjon, eierskap og eksisterende lydgrunnlag. Etter den siste landingsrettingen består også de [7/7 berørte ankertestene](evidence/landing-unit.log). De inngår i gruppen på 221 og skal ikke legges til som nye tester.
- Den brede lokale nettlesergruppen ga først [66/68 bestått](final-local.log). To eldre timingtester målte første div, som nå var en ny beholder i stedet for den animerte gjenstanden. De er rettet til å kontrollere selve materialet og består [2/2 ved etterkontroll](preparation-final.log). Ingen spillretting er basert på å fjerne denne kontrollen.
- Ni syntetiske samhandlingsforløp prøves på desktop Chromium og smal iPhone WebKit. De dekker Garys nøkkel, Kevins overlevering, vann og stoff, felles reparasjon, bygging, redusert bevegelse, samtale, oppplukking/tyveri og sverdets fall. Den [siste gruppen etter landingsrettingen består 18/18](local/browser-18-release.log). Samlet lokal dekning i denne leveransen er 72 unike nettlesertilfeller; overlappende gjentakelser skal ikke summeres. Landingen er også [kontrollert 2/2](local/browser-landing-final.log) med sammenligning av sprite-mål og senter før/etter Done.
- Typekontroll, lint av endrede filer og differansekontroll består. [Produksjonsbygg](evidence/build-local.log) og [24/24 offentlige nettlesertilfeller](evidence/public-browser.log) består. Offentlige prøver gjentar berørte lokale forløp og skal ikke legges til som nye unike tilfeller.

Nettleserprøvene kontrollerer faktisk materialgrafikk, pose, avspillingsklokker, Pause/2× og nøyaktige lagringsbytes. Done, Replay og reload bruker én allerede utført handling. Andre lagringsplasser har beskyttede syntetiske testverdier. Alle spill-/taleendepunkter er avskåret eller simulert; det er ingen betalende AI-, TTS- eller transkripsjonsprøver. Dette er avgrenset regresjonskontroll, ikke en ny full kjøring av prosjektets brede enhetspakke.

Visuell kontroll av lastet rom- og rekvisittgrafikk fant bjellens atlas som lekket utenfor bildet; SVG-beskjæringen er rettet. Den fant også et skalaskifte ved sverdets landing; sluttgrafikken samsvarer nå med den statiske gulvproppen. Resterende forskyvning av etiketten er rommets eksisterende lesbarhetsplassering, ikke en flytting av sverdet eller lagringen.

Utvalgte lastede kontrollbilder: [Garys egen nøkkel](screenshots/gary-key-unlock-desktop-chromium.png), [overlevering på mobil](screenshots/kevin-hammer-handover-small-iphone-webkit.png), [vann på stoff](screenshots/jug-water-on-cloth-small-iphone-webkit.png), [slukking](screenshots/cloth-smothers-flame-small-iphone-webkit.png), [felles reparasjon](screenshots/player-repairs-ramp-desktop-chromium.png), [bygget skjerm](screenshots/crafted-screen-desktop-chromium.png), [bjelle til hånden](screenshots/bell-picked-up-at-hand-small-iphone-webkit.png), [landing](screenshots/gary-sword-on-floor-desktop-chromium.png) og [endelig gulvprop](screenshots/gary-sword-final-floor-prop-desktop-chromium.png).

## Publisering

Spillkode `dc78d68` er bygget og publisert som en beskyttet kandidat. Kandidaten ga HTTP 200 med riktig hovedreise; deretter er den promotert til [delveworn.app/living-dungeon](https://delveworn.app/living-dungeon). Domenet er bekreftet READY/production til `delveworn-7j94om8df-crypto-mickle.vercel.app`, `dpl_3FLwLHZakdoRHEy4hU2pYvebBPj9`.

[Utgivelseslogg](evidence/deploy.log), [kandidatstatus](evidence/candidate-inspect.log), [kandidatens HTTP-svar](evidence/candidate-http.log), [promotering](evidence/promote.log) og [produksjonsstatus](evidence/production-inspect.log). Offentlig kontroll består 24/24: ni samhandlingsforløp, bevaring av gang-/benfase ved Pause/2× og eksisterende Watch Room-/Gary-ankomst, hver i desktop Chromium og iPhone WebKit. Alle endepunkter for spill og tale er avskåret eller simulert i nye nettleserkontekster. Den siste testendringen legger samme sperre på kontinuitetsprøven; dette endrer ikke den publiserte spillkoden. [Lint av offentlige tester](evidence/public-browser-lint.log) består.

Lastede offentlige bilder er visuelt gjennomgått av root og kontrollagent: [Gary bruker nøkkelen](screenshots/public-gary-key-unlock-desktop-chromium.png), [Kevin overleverer hammeren](screenshots/public-kevin-hammer-handover-small-iphone-webkit.png) og [Milo/spilleren reparerer rampen](screenshots/public-player-repairs-ramp-small-iphone-webkit.png). Ingen ny grafikklekkasje eller landingshopp ble funnet. Loggene er beholdt med kun normalisert linje-/sluttblanktegn.

## Begrensninger

Dette er kroppsstillinger og bevegelse av eksisterende rekvisitter, ikke full hånd-/armrigging for hver figur eller generell fysikk. Det er ikke dokumentasjon på at menneskelige spillere blir mer oppslukt. Fysisk iPhone, mikrofon, hørbar Marin/romlyd, akustisk ekko, VoiceOver og førstegangsspillere er fortsatt uutført. Spillregler, alle lagringer, Marin-oppsett, modeller og kvoter er bevart. Nattutviklingsautomasjonen er fortsatt PAUSED.

Neste avgrensede oppgave er de eksisterende menneske-/utstyrsprøvene i denne ene reisen. Ingen ny ønskeliste eller parallell journey er opprettet.
