# Living Dungeon – mindre skrolling på iPhone

Status: implementert, kontrollert og publisert på delveworn.app 22. september 2026. Bestilt og godkjent av brukeren.

## Mål

Spilleren skal kunne se rommet, undersøke noe, fortelle Rook en idé, vurdere forslaget og se utfallet uten å lete opp og ned på en lang side. Rommet beholder tydelige figurer og proporsjoner. Fri tekst og Rooks tolkning skal være hovedmåten å forsøke noe på.

Første leveranse gjelder den nåværende hovedekspedisjonen `/living-dungeon` og den delte læringsmodusen `/living-dungeon/learn`. Den eldre femdelte tutorialen på `/living-dungeon/tutorial` trenger en egen oppfølging med samme prinsipper. PC beholder rom og handlinger ved siden av hverandre.

## Hva som gir skrolling i dag

Gjennomgått dagens `journey/client.tsx`, `scene.tsx`, mobilstilene og eksisterende WebKit-skjermbilder fra siste kontroll.

- Navigasjon, stor overskrift, historie, introduksjon, fire romnavn og veiledningsknapp står over rommet.
- På mobil ligger rom, inspeksjon, alle gjenstandskort og først deretter Rooks handlingspanel etter hverandre.
- Den nye valglisten og gjenstandskortene gir to synlige innganger til mye av samme innhold.
- Resultater, forslag, reisevalg, rapporter og løfter bygger videre på den lange siden.
- Læringsmodusen legger en stor veiledningsblokk og fire instruksjonspunkter over rommet.
- Fokus flyttes til handlingspanelet ved forslag og utfall. Når panelet ligger langt unna rommet, kan dette flytte spilleren vekk fra det som endret seg.

Eksisterende fullsidebilder fra emulert iPhone SE er 640 × 6530 piksler i vaktrommet, 640 × 7964 hos Kevin og 640 × 7486 i læringsmodusen. Med pikselfaktor 2 og visningsflate 320 × 568 tilsvarer det omtrent 5,7, 7,0 og 6,6 skjermhøyder. Bildene viser ulike spilltilstander; tallene er en referanse, ikke en måling på en fysisk iPhone med Safari-verktøylinjer.

## Anbefalt mobiloppsett

### Rommet er startpunktet

En kompakt topp viser romnavn, «1 av 4», mål og aktuell mistanke. Historien er tilgjengelig ved å åpne rominformasjonen. Rommet vises med full bredde allerede når spillet åpnes. Hjelp, eldre spillversjoner og omstart samles under en meny.

Nederst ligger en lett tilgjengelig handlingsrad med en tydelig **mikrofonknapp for å diktere til Rook**, **Ting** og **Journal**. Rooks ansikt og navn gjør hovedhandlingen lett å kjenne igjen. **Skriv i stedet** er tilgjengelig i Rook-panelet. Romoversikten åpnes fra «1 av 4» eller utgangen.

Det åpnes bare ett panel om gangen. Panelet kommer fra bunnen og kan lukkes med en synlig knapp. En eventuell dra-bevegelse er et tillegg, aldri et krav. Å lukke panelet returnerer til samme romutsnitt.

### Diktasjon som enkel inngang

Tillegg etter brukerens forslag: la spilleren fortelle ideen med stemmen mens rommet er synlig. Tastaturet åpnes først når spilleren velger å skrive eller rette teksten.

Flyt: **trykk mikrofon → snakk → stopp → se teksten → send til Rook**. Mikrofonknappen åpner Rook-panelet og starter opptak etter nødvendig mikrofontillatelse. Panelet viser tydelig at det lytter og har store knapper for stopp og avbryt. Trykk for å starte og stoppe; det skal ikke kreves at spilleren holder knappen inne.

Det ferdige diktatet blir et vanlig, redigerbart tekstutkast i det samme panelet. Spilleren kan sende det direkte videre eller rette navn og ord først. Å stoppe opptaket sender ikke ideen til Rook og utfører ingen spillhandling. Rooks forslag gjennomgås og godkjennes som ellers.

- Rommet beholder plassen sin under diktasjon; ingen automatisk åpning av skjermtastaturet.
- Diktering må ikke overskrive et eksisterende utkast uten et tydelig valg. Ny tale kan legges til teksten.
- «Skriv i stedet» er tilgjengelig også ved avslått mikrofontillatelse, støy eller feil i transkripsjonen.
- Opptak skjer bare etter et bevisst trykk på mikrofonen og stopper når spilleren avbryter eller forlater opptaksvisningen. Ingen bakgrunnslytting.
- Første bruk forklarer kort hvordan stemmen blir til tekst og om lyd sendes til en tjeneste. Rålyd skal ikke legges i spilljournalen.
- Valg av transkripsjonsløsning må verifiseres på fysisk iPhone/Safari før dette loves som standard. En synlig knapp må ikke være avhengig av en uprøvd nettleserfunksjon.

### Hele forsøket skjer på ett sted

Rooks panel har tydelige tilstander for opptak/tekstutkast, venting, vurdering og utfall. Det bytter innhold i stedet for å legge stadig nye blokker nedover siden.

- Skrive: et kort felt som vokser med teksten, med plass til helt egne ideer. Eksempler åpnes ved behov. Ingen ferdigmeny skal erstatte fri tekst.
- Vente: ideen beholdes, med synlig mulighet til å avbryte ventingen. Vanlig inspeksjon skal ikke nullstille et utkast eller utløse et nytt AI-kall.
- Vurdere: hensikt, viktig antakelse, kostnad, risiko og eventuelle løfter presenteres først. De faktiske følgene ved suksess og feil er tilgjengelige i samme panel. Ingen viktige avtaler eller advarsler skjules bak en generell informasjonsknapp.
- Handle: tydelige valg for å endre ideen eller godkjenne forsøket. Bare godkjenning utfører handlingen.
- Utfall: kort oppsummering av de faktiske endringene, med tilgang til hele hendelsen. Et eksplisitt valg tar spilleren tilbake til rommet eller videre til neste idé. Viktige resultater skal ikke forsvinne automatisk.

Når tastaturet er lukket, beholdes et lesbart utsnitt av rommet over et normalt panel. Lange forslag kan utvides. På svært små skjermer eller med tastaturet åpent får tekst og knapper nødvendig plass; rommet skal ikke presses til en ubrukelig miniatyr.

### Inspeksjon og ting hentes frem ved behov

Et trykk på Milo, Gary eller en gjenstand åpner et kompakt inspeksjonspanel med portrett, navn, sted og aktuell tilstand. «Bruk i ideen» kan legge referansen inn i et bevart tekstutkast. Det utfører ingen handling og sender ingen forespørsel alene.

«Ting» åpner én samlet oversikt over det som finnes i rommet og det som bæres. Den beholder tydelig eierskap, plassering, vannmengde og festede materialer. Den tilgjengelige listevelgeren flyttes hit, slik at vi slipper både listevelger og alle gjenstandskort permanent under rommet. Små eller overlappende ting skal fortsatt kunne velges uten presise trykk på grafikken.

### Konsekvenser vises når de er relevante

- Nye rapporter og frister vises som korte, trykkbare statusmeldinger ved rommet. Detaljene ligger i Journal. «Rapport om 1 tur» må fortsatt være synlig før et valg som lar den bli levert.
- Løfter vises ved aktuelle valg: å forlate Garys rom skal gjøre en utestående nøkkel tydelig. Full oversikt ligger i Journal.
- Reise startes fra utgangen eller romoversikten og gjennomgås i samme beslutningspanel som andre handlinger.
- Rooks minner og tidligere hendelser samles i Journal med nyeste hendelse først. Spilleren kan lese historikken uten å miste sin nåværende idé.
- Personverninformasjonen får en kort synlig forklaring ved Rooks felt og en utvidbar full forklaring. Hva som sendes og lagres skal fortsatt være forståelig før første forespørsel.

### Læringsmodusen bruker samme betjening

Vis én aktuell instruksjon tett på handlingen: undersøk, beskriv, vurder eller prøv. Veiledningen skal ikke gjenta hele fremgangsmåten over rommet i hvert steg. Alle tips kan åpnes igjen. En liten fast merking gjør det tydelig at dette er separat øving.

## Rekkefølge for utvikling

| Trinn | Leveranse | Godkjenningskriterium |
| --- | --- | --- |
| 1 – hovedflyten | Kompakt topp, rom på startskjermen, handlingsrad og ett felles panel for Rook/inspeksjon/ting. Verifiser diktasjon tidlig og koble den til det samme tekstutkastet; behold skriving som alternativ. | Se → undersøk → dikter eller skriv egen idé → vurder → godkjenn → utfall fungerer uten skrolling i bakgrunnssiden. |
| 2 – informasjon i riktig øyeblikk | Journal, rapportvarsler, relevante løfter, reise fra utgangen og kortere læringsveiledning. | Spilleren ser kommende konsekvenser før godkjenning og finner detaljene med ett trykk. |
| 3 – iPhone-kontroll og finpuss | Tastatur, Safari-felter, hjemindikator, skjermrotasjon, forstørret tekst, fokus og skjermleser. | Ingen skjulte felt eller knapper, tapt tekst, utilsiktede handlinger eller nye lagringsfeil. |

Start med en sammenhengende mobilversjon av hovedflyten i vaktrommet. Kontroller deretter hele reisen til Echo og læringsmodusen før publisering. Dette bygger videre på de eksisterende planene om ett beslutningsområde og rommet som hovedflate.

## Konkrete mål for kontroll

1. Ved åpning i stående mobilformat er rommet og «Fortell Rook» synlige uten skrolling, ved normal tekststørrelse.
2. Diktasjon til Rook startes med ett trykk fra rommet etter første mikrofontillatelse. Ting og journal nås også med ett trykk. Skriving og retting er enkle, tydelige alternativer.
3. Normal spillflyt krever ingen skrolling frem og tilbake mellom rom og handlingspanel. Lange forslag og historikk kan rulle inne i det åpne panelet.
4. Inspeksjon lukket → samme romutsnitt. Utkast og et gyldig forslag beholdes når spilleren ser på en gjenstand og kommer tilbake.
5. Minst 44 × 44 CSS-piksler for viktige trykkmål og minst 16 piksler i skrivefeltet. Lesbarheten skal ikke ofres for å få plass til mer.
6. Åpne/lukke tastatur, rotere telefonen eller minimere et panel skal ikke miste ideen eller utføre den. Sending skal ikke gi dobbelt forespørsel.
7. Kostnad, løfter, relevant rapportfrist og viktige følger er tydelige før godkjenning. Å lukke et forslag er aldri det samme som å godkjenne det.
8. Oppsettet prøves ved 320, 375, 390 og 430 CSS-pikslers bredde, på WebKit og på fysisk iPhone/Safari når tilgjengelig. Emulering alene dokumenterer ikke oppførselen til det faktiske skjermtastaturet og nettleserfeltene.
9. Ved stor tekst eller lite tilgjengelig høyde tillates nødvendig skrolling fremfor avkuttet innhold. Bare ett panel skal ha aktiv rulling om gangen.
10. Eksisterende lagring, gamle ekspedisjoner, romplasseringer, AI-svar som kommer sent og vern mot endring fra en annen fane kontrolleres etter omleggingen.
11. Diktasjon prøves med norsk og engelsk, navnene Rook/Milo/Gary, pauser, avbrudd, avslått tillatelse og nettverksfeil. Tale skal aldri sendes til planlegging eller bli en spillhandling ved et uhell. Et eksisterende tekstutkast overlever feil og avbrudd.

## Teknisk avgrensning

Endringen ligger i presentasjon og navigasjon rundt dagens spillmotor. Diktasjon er en egen inngang som leverer tekst til den eksisterende idéflyten; den må ikke kunne kalle spillmotoren direkte. Del opp den lange klientvisningen i gjenbrukbare paneler med én felles valgt paneltilstand, og behold `save`, tekstutkast, forslag, forespørselsvern og valgt objekt uavhengig av hvilket panel som er åpent. Unngå egne mobilkopier av spilltilstanden.

Bruk tilgjengelig skjermhøyde og sikker avstand til Safari-/systemfelter. Reserver plass til handlingsraden; en fast rad må ikke legges over innholdet. Tastaturhåndtering og fokus må kontrolleres i praksis. Spilleregler og lagringsformat beholdes. Selve oppsettet krever ingen nye AI-kall; eventuell tjeneste for tale-til-tekst vurderes separat med hensyn til iPhone-støtte, svartid, behandling av lyd og kostnad.

## Implementering 22. september

Hovedekspedisjonen og læringsmodusen har nå kompakt mobilvisning, fast handlingsrad og ett felles panel for Rook, inspeksjon, ting, journal, reise og hjelp. PC beholder rom og beslutninger ved siden av hverandre. Rooks tekst, forespørsel og godkjente forhåndsvisning beholdes ved inspeksjon. Resultater erstatter skrivefeltet på mobil til spilleren velger neste idé.

Mikrofonen forklares ved første bruk og krever et eget starttrykk der. Senere starter mikrofonknappen ved rommet opptaket direkte når det ikke finnes et forslag eller utfall som bør leses først. Opptaket blir et tekstutkast; ingen automatisk AI-planlegging eller spillhandling. «Skriv i stedet» fungerer også ved avslag eller feil. Opptak stopper ved lukking, fane skjult eller navigasjon. Lengdegrense 60 sekunder, lydgrense 2 MB. Eksisterende tekst beholdes; et for langt samlet utkast tilbyr et eksplisitt valg.

Lyd går via egen serverrute til OpenAI `gpt-4o-mini-transcribe`. Nettstedets tidligere mikrofonblokkering er opphevet bare på Living Dungeon-sidene. API-nøkkel forblir på serveren. Endepunktet bruker eksisterende ratebegrensning, opphavskontroll, tidsgrenser og grense for forespørsel/svar. Lyd lagres ikke i spilljournal eller i appens logger.

Kontroll: 70 unike nettlesertilfeller i Chromium/WebKit består etter korrigering av testforutsetningen om Chromiums reserverte rullefelt. 23 motor-, dialog- og transkripsjonstester består. 320/375/390/430 px viser rom og handlingsrad uten sideskrolling i normale starttilstander; landskap og større tekst har tilgjengelig panelrulling. Ekte nettleseropptak er prøvd med syntetisk lyd. Fysisk iPhone med faktiske mikrofontillatelser, tastatur og Safari-felter er fortsatt ikke verifisert.

Bevis og publisering: `audit/living-dungeon-2026-09-22/mobile-dictation/`.

Gjenstår som separat oppfølging: overføre samme betjening til den eldre femdelte `/living-dungeon/tutorial`; fysisk iPhone-kontroll; eventuelt flere visuelle forbedringer basert på faktisk bruk.

Publisert kilde: `23c4cd6`, deployment `dpl_2pqZQXWE8TizxB3UVm31ALvDgP9R`. Offentlig kontroll: startrom og paneler på emulert iPhone, ingen nettleserfeil, riktig mikrofontillatelse og ekte OpenAI-transkripsjon av syntetiske norske og engelske setninger (200, cirka 3,1 og 1,8 sekunder). Se `public-live.json` og `public-ui.json`.
