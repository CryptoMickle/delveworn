# Mikrofonstart og kort hjelp i rommet

Dato: 5. oktober 2026. Utgangspunkt: publisert samhandlingskode `dc78d68`, dokumentert i `352b7ce`. Status: spillkode `f3bf5cb` er publisert, domenet bekreftet READY/production og offentlig nettleseretterkontroll bestått.

## Det påviste problemet

Brukeren fikk mikrofonavslag uten noen tillatelsesboks i Chrome. Skjermbildet viste samtidig full taleveiledning og en historisk lagringsmelding i rommets høyrespalte. Den offentlige hovedreisen og øvingssiden svarer HTTP 200 og tillater mikrofon for eget domene: `microphone=(self)`. Serverpolicyen er ikke endret. [Headerbevis før retting](evidence/headers-before-root.txt).

Koden kalte tidligere enhver `NotAllowedError` fra hele lydoppstarten et mikrofonavslag. Lydkontekst, avspilling eller worklet kunne dermed gi feil forklaring selv om nettleseren aldri kom til mikrofonforespørselen. Dette er en bekreftet feil i kodebanen; det er ikke bevis på hva som skjedde i brukerens konkrete Chrome-økt. Et faktisk avslag kan også skyldes nettstedsinnstillinger, systemtillatelse eller en overordnet nettleserpolicy.

## Endringer

- Oppstarten skiller mikrofontillatelse fra lydoppstart, manglende mikrofon, utilgjengelig enhet, lydinnstillinger, begrenset nettleser, avbrudd og ukjent feil. Feilteksten viser ingen private diagnostikkdata.
- Rommet viser en kort melding med Try again, Microphone help og Write instead. Et forsøk starter først ved et nytt eksplisitt klikk. Tillatelse som kommer etter avbrudd kan ikke aktivere en gammel økt.
- Microphone help åpner relevant veiledning øverst i Help. Chrome får et eget punkt når tillatelsesboksen uteblir. Lydfeil påstår ikke at mikrofon allerede var hentet; de kan oppstå tidligere.
- Hele veiledningen om talestyring, transkripsjon og AI-stemme ligger i Help. Kortteksten ved Start voice play sier Pause to send · AI voice. Meldingen om tidligere lagringer ligger også i Help med lenke til Saved games, og blir ikke lagt over aktuelle utfall i rommet.
- Skriving etter avslag beholder utkastet. Lukking, avbrudd og mislykket oppstart frigjør allerede hentede spor og lydressurser. Retry av en beholdt transkripsjon er fortsatt separat og følger samme ventetid/kvote som før.

## Kontrollgrunnlag

41/41 relevante enhetsprøver består: oppstartsfeil, faktisk feiltrinn, ressursopprydding, eksplisitt retry, avbrudd, taleoppstart og ordnet lydavspilling. [Enhetslogg](evidence/unit.log). Typekontroll og avgrenset lint består. [Typekontroll](evidence/types.log), [lint](evidence/lint.log).

Seks unike nye nettlesertilfeller er kontrollert i desktop Chromium og simulert iPhone WebKit: kompakt avslag og tilgjengelig hjelp, eksplisitt nytt forsøk etter syntetisk tillatelse, samt skriving med bevart utkast. Første gruppe hadde en feil i testens Help-lokator; den rettede gruppen består 6/6. Hjelpeplasseringen ble forbedret etter visuell gjennomgang, og de to berørte tilfellene består igjen. Dette er overlappende etterkontroll, ikke åtte unike tester. [Seks bestått](evidence/browser-checked.log), [hjelpen først](evidence/browser-help-first.log).

Den bredere tale-/romregresjonen ga først 37/38 bestått. Én mobilkameratest forventet aktiv gange etter at tastetrykket allerede hadde tatt 760 ms, mens den korte gåanimasjonen var 180 ms; spilleren stod ved faktisk godkjent mål. Den uendrede kameratesten består 2/2 ved avgrenset gjentakelse. Testens pause ved keyup gjøres stabil ved den faktiske animasjonsstarten, med uendrede kontroller av føtter, ombestemmelse, Stop og lagring. [Regresjonslogg](evidence/browser-regression.log), [avgrenset gjentakelse](evidence/camera-check.log). Den stabile kameratesten består 6/6 gjentakelser (tre per nettleser) med uendrede krav. Ingen produksjonsbevegelse er endret. Samlet lokal dekning er 44 unike nettlesertilfeller, med overlappende etterkontroller som ikke summeres. [Siste kamerakontroll](evidence/camera-harness-final.log), [spor og forklaring](evidence/camera-harness-note.md). [Produksjonsbygg](evidence/build-local.log) består. Alle nettleserprøver bruker separate testkontekster, syntetiske lagringsverdier og avskårne eller simulerte spill- og taleendepunkter. Ingen betalte AI-, TTS- eller transkripsjonskall og ingen eksisterende brukerlagringer brukes.

Root har visuelt vurdert ferdig lastet rom, kort avslag og Help på desktop og mobil. [Kort desktopfeil](screenshots/local-desktop-chromium-microphone-denied-compact.png), [kort mobilfeil](screenshots/local-small-iphone-webkit-microphone-denied-compact.png), [hjelp først på mobil](screenshots/local-small-iphone-webkit-microphone-help-open.png), [Chrome-instruksjoner](screenshots/local-small-iphone-webkit-chrome-microphone-help.png).

## Chrome og manuell kontroll

I Chrome: Settings → Privacy and security → Site settings → Microphone. Tillat delveworn.app, last spillet på nytt og velg Start voice play. Dersom Chrome mangler tilgang i systemets personverninnstillinger, må den gis der også. Bare mikrofontillatelsen skal endres; nettstedets lagringsdata skal ikke slettes. Spillet kan ikke endre en blokkert tillatelse eller garantere at Chrome viser en ny dialog.

Kilde: [Chromes offisielle mikrofonhjelp](https://support.google.com/chrome/answer/2693767?hl=en). [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) forklarer forskjellen mellom avslått tilgang og enhetsfeil; [mikrofonpolicy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/microphone) beskriver serverbegrensningen som er kontrollert her.

Fysisk Chrome-/systemtillatelse på brukerens maskin, fysisk mikrofon, hørbar tale, fysisk iPhone, VoiceOver og menneskelig førstegangsprøve er uutført. Simulert tillatelse er ikke bevis på at brukerens innstillinger er rettet. Modeller, Marin, kvoter, spillregler og lagringsformater er uendret. Nattutviklingsautomasjonen er fortsatt PAUSED.

## Publisering og neste oppgave

Spillkode `f3bf5cb` ble bygget som en beskyttet produksjonskandidat. Kandidaten er bekreftet READY og svarer HTTP 200 med The Living Dungeon som sidetittel. Etter promotering er [delveworn.app/living-dungeon](https://delveworn.app/living-dungeon) bekreftet READY/production til `delveworn-1hzjytlcf-crypto-mickle.vercel.app`, `dpl_6qJopV6pz4WDoJfQwcLYyc6AB1Vr`. Offentlig etterkontroll består 20/20: seks nye mikrofonforløp og 14 eksisterende forløp for worklet, kamerastopp, stemmens reise-/hjelperknapper, skjult side, innføring, bevart utkast og forståelig romutfall. Dette gjentar en del av den lokale dekningen og skal ikke legges til som nye unike tilfeller. [6/6 mikrofonforløp](evidence/public-recovery.log), [14/14 regresjoner](evidence/public-regression.log).

Root og kontrollagent har visuelt vurdert ferdig lastede offentlige bilder: [kort desktopavslag](screenshots/public-desktop-denial.png), [mobilhjelp med feilsøking først](screenshots/public-mobile-help.png) og [Listening etter eksplisitt nytt forsøk](screenshots/public-desktop-listening.png). Den siste bruker derfor ikke gammel feil eller lang veiledning som status.

Utgivelse: production, READY, spillkode `f3bf5cb`, Next.js 16.3.3, fjernbygg 40 sekunder. Tilgjengelighet, publisert mikrofonpolicy og nettleserforløp er kontrollert; generell runtime-loggskanning og fysisk utstyr er ikke kontrollert i denne klientrettingen.

[Bygg og utgivelse](evidence/deploy.log), [kandidatstatus](evidence/candidate-inspect.log), [HTTP-kontroll](evidence/candidate-http.log), [promotering](evidence/promote.log) og [produksjonsstatus](evidence/production-inspect.log). [Den offentlige mikrofonpolicyen](evidence/headers-public.txt) er fortsatt `microphone=(self)` og siden svarer HTTP 200. Neste avgrensede manuelle kontroll er den faktiske Chrome-oppstarten på brukerens maskin; øvrige eksisterende menneske-/utstyrsprøver står ved lag.
