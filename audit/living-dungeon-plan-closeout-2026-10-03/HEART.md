# LD13 romgjennomgang og LD14: en faktisk vei hjem for Thud

Dato: 3. oktober 2026. Dette dokumentet beskriver kode og kontrollgrunnlag. Publisert kilde, nettleserkontroll og deployment registreres av hovedleveransen; lokal implementering er ikke publiseringsbevis.

## Hva romgjennomgangen faktisk fant

| Romgruppe | Eksisterende spillbar forskjell | Beslutning |
| --- | --- | --- |
| Works / Pens / Lift | Reell pumpe, sluice og vedvarende støtte; en sikkerhetsline kan krysse flommen uten pumpekraft. Thud eier seletøyet; frihet eller mat kan gi grunn til tillit, men eierskap krever avtale. Heisen kan få vannkraft eller reparert manuell vinsj. Fleksibelt materiale og metall med verktøy er alternative vinsjreparasjoner. | Ingen ny maskin eller obligatorisk oppskrift. Vannet stiger ikke med en uimplementert timer; gjeldende visningsveiledning er rettet separat fra den eksakte teksten i historiske reiseminner. |
| Foundry / Office | Vannverket eller én virkelig vannmåling kjøler smia. Del og verktøy må finnes; et valgt navn gir ikke funksjon. En varmbeskytter eller tung brekkstang lages med kontrollerte materialer. Alternativ Office-gren gir reell, avgrenset myndighet fra fysisk segl eller montert register. | Ingen ombygging nødvendig. Begge grener og kort avreise forblir gyldige. |
| Heart | Manifolden åpner faktiske utganger fra Works, Pens, Foundry og Office. Governor kan stanses, startes igjen eller ødelegges permanent. | Governor styrer ikke vannkraft, heis eller kjøling. Denne leveransen finner ikke på en ny slik sammenheng. Den gir den eksisterende manifolden en personlig anvendelse. |

Gjennomgangen kjørte 24/24 eksisterende tester i `journey-deeper`, `journey-heart`, `journey-heart-clarity`, `journey-creative-materials-live` og `journey-ending`. Lokal logg: `/tmp/ld13-heart-readonly-checks.log`. Den innfangede seks-forespørselsprøven for kreative materialer ble spilt av gratis. Den er tidligere ekte AI med kontrollerte kast og faktisk journal, ikke en ny blind menneskelig prøve.

Kontroll av dens checkpoint `heart-stopped`, tur 43, viste `heartStopped=true`, `worksPowered=true`, `liftReady=true`, `foundryCooled=true`, mens den manuelle vinsjen fortsatt var ødelagt. Governor og vannverket var altså uavhengige allerede før denne leveransen. Det beholdes. Å legge til et heisstopp ville kreve en uttrykkelig ny regelvariant og ville alene tilføre en straff, ikke nødvendigvis et interessant valg.

## Den nye personlige årsakskjeden

Thud vil være fri og få en faktisk vei til overflaten. Spilleren møter dette ønsket i den lokale motivkonteksten. Når Thud er kjent fra et faktisk besøk, beskriver manifoldens inspeksjon hva en åpning kan bety for ham. Den røper ikke en ukjent Thud før spilleren har vært i pens.

1. Spilleren åpner den eksisterende manifolden med reell myndighet, beskyttelse eller kjøling.
2. Pens får den eksisterende direkte nødutgangen. Thud blir ikke frigjort eller flyttet av denne fjernhandlingen.
3. Spilleren kan komme tilbake, åpne hans faktiske lenke og invitere ham til å dra. Rekkefølgen kan også være frigjøring først.
4. Den nye handlingen `help(target:thud,name:home)` kontrollerer hans tilstand og fysiske rute, viser at han går til utgangen og registrerer at han nådde overflaten. Spilleren blir værende og kan fortsette.
5. Sluttøyeblikket sier hvilken vei Thud faktisk tok. Fri av lenken, fortsatt lenket, beseiret og faktisk ute er forskjellige tilstander.

Invitasjonen er et frivillig, avgrenset tilbud om veien han ønsker seg. Den gir ikke spilleren vennskap, eierskap, en ny gave, helbredelse eller et arbeidsløfte. Den er ingen obligatorisk oppgave for å avslutte spillet.

## Fysiske alternativer og begrensninger

Et reelt undersøkt Old Lift, åpen vei fra pens og åpen heisutgang kan også få Thud hjem. En reparert manuell vinsj er et alternativ uten å endre Heart. En heis med faktisk vannkraft er også gyldig; en fungerende alternativ idé avvises ikke for å tvinge frem én løsning. Manifolden prioriteres når dens lokale vei er fri; hvis den er fysisk blokkert, prøves den gyldige heisveien.

Thud må være lokalt til stede, i live, fri av lenken, uten ild eller tether og uten pågående konflikt. Begge etappene gjennom heisen kontrolleres på faktiske romobjekter og ganghindringer i en kopi; spilleren og Milo flyttes ikke til heisen for å gjøre sjekken. Det er én eksplisitt avreisehandling og én tur, ikke en ny usynlig NPC-timer. Bare avreisen i spillerens nåværende rom animeres; neste rom er kontrollert, ikke vist som en påstått sett animasjon.

Thud tar med det han fortsatt eier og bærer. Lånte eller andre eieres gjenstander blir lagt på gulvet før avreise; eierskap og løfter endres ikke. Et seletøy montert i vinsjen blir sittende. En lånt utkledningsdel kobles faktisk fra når den legges ned, slik at den ikke blir hengende på en figur i et annet rom. En gave Thud allerede har gitt, blir ikke tatt tilbake.

## Lagring og sann avslutning

Den nye effekten med `target:thud` og `name:home` ble avvist før. Derfor kan den journalføres som en uttrykkelig ny handling uten å gi en gammel gyldig handling nye følger. `World.thudHome` oppstår bare etter denne handlingen og lagrer versjon 1, rom, tur, faktisk rute og eventuell type heiskraft. Det innføres ingen migrering, automatisk frigjøring eller automatisk reise ved gammel manifold-operasjon. Opphavsjournalen forblir identisk. Reload, historiske prefikser og arkivering kontrolleres.

`ending-view` hevdet tidligere ubetinget at Milo foldet ut kartet ved spillerens side, også når han ventet i dungeon eller allerede hadde reist hjem. Innledningen skiller nå disse tre faktiske situasjonene. Thuds faktiske utfall vises før detaljjournalen. Ingen ikke-besøkt Thud får en oppdiktet avslutning.

## Fokuserte kontroller

Den fokuserte filen `frontend/tests/journey-heart-personal.test.ts` dekker reell lokalt invitert avreise, ingen automatisk frigjøring/teleportering, fysisk utgang før fravær i avspillingen, manuelt og vannkraftdrevet alternativ, ugyldige person-/rute-/hindringstilstander, alternativ når nødutgangen er blokkert, eierskap og monterte deler, lånt utkledning, faktisk journal/reload/arkivering/retur og før-/etter-veiledning.

Fokusert sluttkontroll består **13/13** på 50,1 sekunder, inkludert ekte arkivkomprimering og lånt utkledning. Målrettet lint for alle eide kilde-/testfiler består uten feil eller advarsler. Se `heart-personal-tests.log`, `heart-personal-lint.log` og `heart-room-baseline.log`. En tidligere kontroll avdekket feil testgrunnlag for gangtype/initialisert kamp og hindringens side; disse er rettet. TypeScript fant tre nullable lokale ID-referanser etter alternativ-rute-endringen; de er rettet til de kontrollerte objekt-ID-ene. Endelig samlet TypeScript og integrert kontroll tilhører hovedleveransen og må bestå før publisering. Nettleserfixture `frontend/tests/fixtures/thud-home.ts` bygger begge ruter med faktiske kontrollerte journalhandlinger; ingen brukerlagring brukes.

Det er brukt **0 nye betalte AI-/provider-/TTS-kall** i denne deloppgaven. Ingen modell, Marin-innstilling eller kvote er endret. Dette er kilde-, motor- og simulerte nettleserkontroller. Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og menneskelige spillprøver er fortsatt uutført her. Romgjennomgangen eller nye automatiske tester beviser ikke menneskelig engasjement.


## Integrasjonsfunn og retting 4. oktober

Samlet regresjon fant at ny `currentGoal`-veiledning for en tilgjengelig Thud-avreise hadde utelatt den faktiske plasseringen til hans monterte seletøy. Den eksisterende regresjonen var riktig: frigjort Thud, den ferdige vinsjen og seletøyets plassering skal fortsatt fortelles sammen. Én visningslinje er rettet til å beholde `chapterItemLocation` før invitasjonen. Ingen forventninger, lagrede verdensverdier eller historiske hasher er endret.

Hele eksisterende `journey-chapter-description.test.ts` består deretter **8/8**, inkludert nøyaktig den tidligere sviktende testen, på 203,3 sekunder. Målrettet lint består. Se `heart-chapter-description-final.log` og `heart-chapter-description-lint.log`.
