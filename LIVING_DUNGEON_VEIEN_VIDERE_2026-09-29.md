# The Living Dungeon – veien videre

Dato: 29. september 2026. Status 30. september: **første åtteromsutvidelse under lokal implementering og kontroll; ikke publisert**. Utgangspunkt: publisert spillkode `a70f583`, med gjennomførte regresjonskontroller dokumentert til `1e6b3d6`.

Brukerens problem: Når spilleren har forstått hvordan spillet fungerer, er tre–fire rom for kort. Neste hovedprioritet er derfor en lengre, variert og sammenhengende reise. Den tidligere feilgjennomgangen er avsluttet; ferdige funksjoner skal gjenbrukes.

## Styrende prinsipp – bekreftet av brukeren 1. oktober 2026

**«Vi må passe på at spillerens kreativitet forblir sentral også.»**

Dette styrer videre utvikling og vurderingen av nye rom, mekanikker, AI-svar og grensesnitt. Flere rom eller flere ferdige forslag er verdifulle når de gir spillerens egne ideer større spillerom. Implementeringsloggen nederst angir faktisk leveransestatus; historiske prioriteringer om antall rom overstyrer ikke dette prinsippet.

- Spilleren skal kunne formulere et eget mål og forsøke en egen fremgangsmåte. Tilly skal tolke hensikten og bevare den gjennom spørsmål og rettelser.
- Forslag og tutorial skal hjelpe spilleren i gang og gjøre mulighetene forståelige. De skal være valgfrie, redigerbare eksempler, og ikke utvikle seg til en nødvendig oppskrift gjennom spillet.
- Prioriter gjenbrukbare egenskaper og samspill mellom materialer, personer og omgivelser. En uventet løsning som følger verdens regler skal kunne lykkes selv om den omgår den planlagte løsningen eller gjør reisen kortere.
- Egne ideer skal gi synlige, varige og forståelige virkninger i rommet og senere møter. Nye formuleringer av samme replikk er ikke alene større handlefrihet.
- Når en idé ikke kan utføres, skal spillet forklare den konkrete begrensningen og bevare spillerens mål i en mulig videre tilnærming. Ikke hevde at noe skjedde uten et faktisk spillutfall. Gjentatte rimelige ideer som motoren ikke støtter er grunnlag for å vurdere mekanikken på nytt.

**Kontrollspørsmål før en ny leveranse:** Hva kan spilleren nå finne på selv som gir en meningsfull forskjell? Kontroller vesentlig ulike fremgangsmåter og minst ett eget forsøk som ikke er hentet fra spillets startforslag. Dokumenter faktiske utfall og begrensninger; ikke likestill flere eksempelknapper med større kreativ frihet.

## 1. Målet

Bygg en kampanje med **11 håndlagde rom totalt**, der en direkte full gjennomspilling besøker **8 forskjellige rom**, og utforsking kan gi 9–11. Dagens korte avslutning beholdes som et legitimt valg. Spilleren skal kunne ta en pause og fortsette uten å starte med redningen av Milo igjen.

Første publiserbare utvidelse har **8 rom totalt**: dagens fire hovedrom, forsyningsnisjen og tre nye rom. En spiller som fortsetter etter Echo besøker minst seks forskjellige rom; nisjen og den andre grenen er valgfrie. Dette er første leveranse, ikke hele sluttmålet.

Målet for den ferdige kampanjen er 30–60 minutters aktiv førstegangsspilling, fordelt over én eller flere økter. Dette er et testmål, ikke målt spilletid eller et krav om å holde spilleren igjen. En god idé kan gi en raskere vei. Lengden skal komme fra interessante valg, oppdagelser og konsekvenser.

**Spillerløftet:** Du og Tilly kan forsøke egne løsninger. Verden husker det som faktisk skjedde, og tidligere valg gir nye muligheter eller problemer lenger nede.

## 2. Behold det som allerede virker

Dagens spill har fire hovedrom og Supply Alcove, frie tekst-/stemmeforsøk, fysisk samhandling, kamp, gjenbrukbare materialer, konstruksjoner, eierskap og avtaler. Milo kan hente, holde, følge og vente. Witness leverer faktiske rapporter, og Echo reagerer på leverte opplysninger. Gjenstander og endringer blir igjen på riktig sted, og tidligere rom kan besøkes på nytt.

Dette er fundamentet. Tilly, Marin-stemmen, den malte romstilen, fri gange og direkte utførelse av vanlige handlinger videreføres. All spillertekst, dialog og nye spilltester er på **engelsk**. Historiske lagringer skal bevares.

Nytt arbeid: kapittelprogresjon, flere faktiske veier, nye situasjoner og et lite antall gjenbrukbare mekanismer. Nye rom skal ikke alle bestå av en vakt foran en låst dør.

## 3. Kampanjens form

```mermaid
flowchart TD
    W[The Watch Room] --> K[Kevin’s Stores]
    K <--> S[The Supply Alcove · optional]
    K --> A[The Listening Archive]
    A --> E[Echo’s Threshold]
    E --> O[Reach the surface · finish]
    E --> F[The Flooded Works]
    E --> B[The Beast Pens]
    F --> L[The Old Lift]
    B --> L
    L --> R[Return to the surface · finish]
    L --> H[The Broken Foundry]
    L --> V[The Overseer’s Office]
    H --> D[The Dungeon Heart]
    V --> D
```

Pilene viser fremdrift, ikke automatisk enveis ferdsel. Returveier registreres eksplisitt der de er fysisk mulige. Spilleren kan utforske begge grener via et kjent knutepunkt, men trenger bare én. Overflaten er et avslutningsvalg, ikke et tolvte spillrom.

| Del | Rom | Hva spilleren gjør |
| --- | --- | --- |
| Kapittel 1: redningen | Watch Room, Kevin, valgfri Supply Alcove, Archive, Echo | Lærer friheten gjennom å redde Milo og finne en vei ut. |
| Kapittel 2: under porten | Flooded Works **eller** Beast Pens → Old Lift | Velger fysisk problemløsning eller samhandling med en skapning; tar konsekvensene med til heisen. |
| Kapittel 3: hvem styrer dungeon? | Broken Foundry **eller** Overseer’s Office → Dungeon Heart | Skaffer fysisk tilgang eller innsikt/avtaler og bestemmer hva som skal skje med stedet. |

Echo avslutter første kapittel. Milo peker på tegn på at flere fortsatt er fanget nedenfor; spilleren kan velge å undersøke og åpne en vei for dem. Dette er en motivasjon, ikke en tvungen redningsoppgave eller et krav om å være snill.

Etter Echo er «Reach the surface» en fullført kort reise. «Continue deeper» beholder skader, følget, materialer, eiere, aktive løfter og faktiske minner. Det må være tydelig hvilket mål spilleren velger å forfølge videre.

I første utgivelse slutter kapittel 2 ved en fungerende vei tilbake til overflaten. Det skal ikke vises en falsk, spillbar vei inn i rom som ennå ikke finnes. Kapittel 3 blir tilgjengelig først når hele det området er ferdig.

## 4. Første utvidelse: tre rom som henger sammen

Navn og fortelling nedenfor er arbeidsnavn. Funksjonen til hvert rom er styrende.

| Rom | Problem og synlig tilstand | Eksempler på egne løsninger | Varig konsekvens |
| --- | --- | --- | --- |
| **The Flooded Works** | Vannet dekker en passasje. En pumpe og en sluse påvirker både vannstanden her og mekanikken ved heisen. | Reparer pumpen med medbrakt verktøy; avled vann med en konstruksjon; få Milo til å holde en mekanisme mens du bruker en annen; finn en fysisk annen vei. | Vannet flytter seg synlig, en rute åpnes eller stenges, og heisen får eller mister drivkraft. Materialer som blir igjen som støtte er fortsatt opptatt. |
| **The Beast Pens** | En innestengt skapning forsvarer plassen sin. Den trenger en konkret grunn til å stole på deg eller flytte seg. | Undersøk behovet dens; tilby noe som faktisk overleveres; løsne fangenskapet; lokk den forbi en barriere; snik deg rundt eller kjemp. | Skapningen blir frigitt, hjelper i rommet, forblir fanget eller blir skadet. Spilleren kan hente en fysisk **Hauling Harness** som gir en manuell løsning ved heisen. |
| **The Old Lift** | Heisens tilstand avhenger av valgt vei og tidligere handlinger. Målet er å få følget trygt videre eller tilbake. | Bruk drivkraft fra pumpeverket; sett opp et manuelt trekk med Hauling Harness; gjenbruk tau og støtte; fordel en konkret oppgave mellom spilleren og Milo. | Heisen beveger seg, medbrakte ting følger med, og etterlatte ting blir igjen. Spilleren får en reell avslutning eller et senere kapittelvalg. |

Begge hovedgrener skal være selvstendige veier videre. Hauling Harness fra Beast Pens gir en manuell løsning, mens pumpeverket kan gi drivkraft. Heisen har dessuten en langsommere lokal reparasjonsmulighet med faktiske rester og en tydelig kostnad. Det krever ikke at spilleren beholdt tauet fra første rom, og skaper ikke nye materialer fra ingenting. Heisen må aldri kreve én nøkkeldel fra hver gren.

For skapningen velges en passende figur fra Delveworns eksisterende monstergrafikk, med eget navn, motiv og nærbilde. Første leveranse bruker hjelp i det aktuelle rommet; et tredje permanent gruppemedlem er ikke nødvendig. En enkelt hyggelig replikk skal ikke automatisk gi varig lojalitet. Skapningen får få, synlige tilstander — frightened, wary, calm og hostile — med konkrete årsaker. Fjernet trussel, faktisk overlevert mat/vann eller løsnet vondt bånd kan hjelpe; ny vold eller støy kan gjøre den redd igjen. Evne til menneskelig tale bestemmes av figuren, ikke av at spilleren ber den snakke.

**Avgrenset mekanikk i første omgang:**

1. Betjene og holde en mekanisme med en registrert tilstand: pumpe, sluse eller trekk. Milo gjenbruker sitt eksisterende oppgavesystem; avbrudd slipper faktisk grepet.
2. En avgrenset miljøtilstand som påvirker sikt, fremkommelighet og en koblet maskin: for eksempel tørt, grunt eller oversvømt. Ingen generell væskefysikk er nødvendig.
3. Skapningens lokale reaksjonstilstand, knyttet til fysisk behandling og de eksisterende reglene for kontakt, mat, lyd og kamp. Ingen generell ny følgesvenn-AI.

Frie formuleringer kan kombinere disse med eksisterende flytting, støtte, bygging, handel, lyd, kamp og samtale. Et rom skal støtte minst tre vesentlig forskjellige fremgangsmåter, dokumentert med faktiske motorutfall.

## 5. Konsekvenser på tvers av rom

Disse kjedene er konkrete design- og testkrav:

- Kevins hammer lånes eller gis → brukes til pumpen → eier og returplikt er fortsatt riktige → avslutningen skiller et oppfylt løfte fra et brutt løfte.
- Milo holder slusen → spilleren endrer mening → grepet og vannstanden endres → samme tau kan hentes og brukes ved heisen, men aldri samtidig begge steder.
- Skapningen får mat eller blir frigitt → faktisk tilgang/hjelp åpnes → Hauling Harness bæres videre → heisen kan repareres uten å måtte løse pumpeverket også.
- Vann ledes mot maskineriet → heisen blir drevet, men en alternativ returpassasje kan bli oversvømt → den endringen vises og huskes ved gjenbesøk.
- Et råd fra Tilly blir korrigert → neste plan tar hensyn til rettelsen og den faktiske tilgjengelige utrustningen. Hun forklarer relevante tidligere hendelser når spilleren spør.

Milo kan ikke holde et trekk, hente en gjenstand og sitte i heisen samtidig. En manuell løsning trenger en lås/støtte eller en annen faktisk bemanning før reisen.

Endringer skal komme fra utførte handlinger. AI-dialog alene kan ikke gi bort en gjenstand, helbrede en person, åpne en rute eller gjøre en skapning vennlig.

## 6. Andre utvidelse: tre rom til og en større avslutning

Denne delen starter først etter at den første forgreningen fungerer som et helt spillforløp.

| Rom | Egen rolle | Hva det gir til avslutningen |
| --- | --- | --- |
| **The Broken Foundry** | Et ødelagt anlegg hvor spilleren kan reparere, bygge om eller sabotere en konkret funksjon. Eksisterende materialer og verktøy får nye bruksområder. | Lag ett nyttig verktøy av endelige ressurser, eksempelvis Heat Guard eller Heavy Pry Bar, med en implementert funksjon ved Heart. Drivkraft/kjøling fra pumpeverket påvirker arbeidet. Lånt hammer brukes som redskap uten å bli forbrukt som materiale. |
| **The Overseer’s Office** | Motstridende interesser, dokumenterte løfter og informasjon om anlegget. Samtale, avtale, bedrag, tyveri eller makt kan gi ulike utfall. | En faktisk Control Seal, en registrert ordre eller endret kontrollmekanisme gir en annen vei til Heart. En påstand teller ikke som bevis. |
| **The Dungeon Heart** | Et sted spilleren kan forandre med det som faktisk er oppnådd. Ingen obligatorisk større versjon av Gary ved en port. | Velg å åpne fluktveier, stanse en del av anlegget eller forlate stedet med det du har sikret. Hvilke muligheter som finnes følger forløpet. |

En fysisk Foundry-rute og en sosial/informasjonsbasert Office-rute skal begge kunne føre til et fullverdig utfall. Spilleren trenger ikke gjøre begge. Slutten viser konsekvenser for personer, skapninger, gjenstander og dungeon, med ord og romtilstand som stemmer overens. Office og Heart kjenner ikke automatisk Witness-rapportene: nye mottakere må ha en faktisk rapportvei, et fysisk dokument eller en registrert beskjed. En rapport levert til Echo gjør ikke alle senere personer allvitende.

## 7. Progresjon som passer det frie spillet

Progresjon betyr først og fremst flere muligheter: nyttig utstyr, gjenbrukbare konstruksjoner, personer som faktisk vil hjelpe, nye forbindelser og kunnskap om hvordan verden virker. Utstyret fra første kapittel skal fortsatt være nyttig senere.

Tilly får bedre grunnlag gjennom spillerens erfaringer og rettelser. Nye mekaniske evner må være tydelig registrert og demonstrert; hun skal ikke bare påstå at hun har lært en kraft. Milo får mer krevende bruk av eksisterende hjelp, med synlig oppgave, posisjon og avbrudd.

Helse, begrenset behandling og forbruksvarer må balanseres for en lengre reise. Kevin har allerede begrenset behandling; ikke legg på flere obligatoriske kamper uten å prøve et sammenhengende forløp fra lav helse. Flukt, forhandling og omveier må være reelle. Ingen automatisk full helbredelse eller nytt utstyr bare fordi et kapittel starter.

Pause og gjenopptak skal være lett. Et tryggere hvilested kan være et godt stoppunkt, men det skal ikke innføre gjentatt ressursproduksjon. Skill et **lagret stoppunkt** fra helbredelse, tilbakespoling eller en optimalisering av journalen.

Gjenbesøk bevarer endringer. Vanlig mislykket eksperimentering skal gi forståelige alternativer eller retrett; dersom spilleren bevisst ødelegger alle muligheter, må et eventuelt nederlag være tydelig og journalen bevares.

## 8. Teknisk grunnlag før flere rom

Dette er et nødvendig, avgrenset forarbeid, ikke en omskriving av hele spillet.

| Arbeid | Hvorfor det trengs | Ferdig når |
| --- | --- | --- |
| **Versjonert romkart og eksplisitte utganger** | Dagens motor bruker `ROOMS.length` som fluktmål, nummer 4 betyr overflaten i historiske reiser, og Supply Alcove har nummer 5. Flere rader i den samme romlisten kan endre gamle utfall. | Nye scenarier har egne rom/ruter/utganger. Gamle startverdener, reiser og verdenshasher er identiske. Romnummer i UI er uavhengig av lagrede ID-er. |
| **Kapittelgrense** | `won` avslutter nå handlinger og behandler løfter som ved slutten av hele reisen. | Echo kan fullføres uten at reisen avsluttes. Bare faktisk avslutning vurderer løfter som gjelder hele reisen; nye løfter kan ha en tydelig hendelsesfrist. |
| **Trygg fortsettelse av eksisterende reise** | Erfarne spillere skal kunne nå det nye innholdet uten å miste historien eller tvinges gjennom alt på nytt. | En eksplisitt fortsettelseskopi gjenspiller kildens historikk med gamle regler og starter en dokumentert ny etappe. Originalsave beholdes. Allerede avgjorte løfter fra en historisk avslutning vekkes ikke til live igjen. |
| **Nye personer og gjenstander** | Bærere, NPC-er, grafikk, kontakt, motiver og kamp har registreringer knyttet til dagens personer. | Ny figur kan inspiseres, reagere, eie/motta ting og eventuelt kjempe med riktige mål og bilder. Ingen usynlig gjenstandsoverføring eller tomt portrett. |
| **AI og minner** | Instruksjoner beskriver fortsatt fire rom og kjenner dagens slutt. | AI får autoritative ruter, kapittel, lokale ting og relevante faktiske minner. Gamle personer kan ikke snakke fra et annet rom. Nye løsninger bruker implementerte handlinger. |
| **Lengre journal** | Moderne Living-reiser har allerede fri turlengde, men 10 000 hendelser, bytegrenser og kostnaden ved full replay finnes fortsatt. | Representative reiser på 120, 500 og 1000 handlinger er målt på nytt, og måltelefon prøves separat. Eldre viktige løfter og gjenstander huskes; reload og sending stopper ikke opp. Ingen validering fjernes for å få bedre måletall. |

Utvidelsen får egen scenario-/lagringsversjon. Eksakt nummer bestemmes ved implementering. Etablerte lagringsnøkler, aktive reiser, separate øvinger og avsluttede historiske ekspedisjoner overskrives aldri automatisk.

En fullføring i den gamle versjonen forblir fullført. Hvis den brukes som opphav til en ny etappe, må etappens start forklares som en fortsettelse etter den registrerte avslutningen. Ikke omskriv historien til at spilleren aldri var ute.

Kapitler skal kunne fortsettes uten stor rekonstruksjon i hodet: kort faktisk oppsummering, aktuelt mål og synlige ruter. Før eventuell teknisk checkpoint-cache må vi dokumentere integritet og replay. Mer omfattende lagringsoptimalisering legges bare inn hvis målte representative reiser trenger det.

## 9. Leveranserekkefølge

| Leveranse | Konkret innhold | Kontroll før neste steg |
| --- | --- | --- |
| **A. Ruter og fortsettelse** | Versjonert romkart, kapittel/avslutning, beskyttet lagring og fortsettelseskopi. Ny mål- og rutevisning. | Identisk historisk replay, samme gamle slutt, ingen berørte brukerlagringer, reload ved kapittelgrensen. |
| **B. Første spillbare nye rom** | Flooded Works, pumpe/sluse, Milos holdeoppgave og en synlig konsekvens ved den fremtidige heisen. | Tre forskjellige metoder, faktiske tilstander, avbrudd/gjenbruk og retur. Arbeidsversjon, ikke en offentlig blindvei. |
| **C. Hele kapittel 2** | Beast Pens, Old Lift, begge ruter, kort slutt, romkunst, dialog, kamp/balanse og mobil. | Komplett åtteromsinnhold fra en ny reise og en eksisterende fortsettelse. Begge grener fører videre uten å kreve den andre. **Første offentlige utvidelse.** |
| **D. Gjennomspilling og justering** | Egne ideer fra erfarne og nye spillere; rett faktiske brudd i sammenheng, vanskelig forståelige utfall og uheldig ressursbalanse. | Ingen alvorlige progresjons-/lagringsfeil. Dokumenter faktisk spilltid og hvordan veivalgene oppfattes. |
| **E. Hele kapittel 3** | Foundry, Office og Heart, ett nytt veivalg og en avslutning med konsekvenser fra hele reisen. | To fullverdige veier gjennom det nye området og flere ulike sluttutfall. **Andre offentlige utvidelse: 11 rom.** |

Arbeidet deles i små kontrollerbare endringer, men publisering skal gi hele spillbare forløp. Ikke bruk første utvidelse på en stor ny motor, et tredje permanent gruppemedlem, prosedyregenerering eller et nytt nivå-/loot-system.

## 10. Kontrollkrav og aksept

- **Ruter:** Ny lang reise, kort avslutning ved Echo, begge kapittel-2-grener, begge senere grener, retur, gjenbesøk, lagret fortsettelse og kapittelavslutning testes. Ingen rute peker til et rom som ikke finnes.
- **Frihet:** Minst tre vesentlig forskjellige metoder i hvert nytt utfordringsrom. Et tydelig sosialt, et konstruksjonsbasert og et kamp-/omgåelsesbasert forløp skal kunne nå et sluttpunkt uten én fasitsetning.
- **Sammenheng:** Minst én konkret tidligere handling påvirker hvert nytt rom. Åpning, skade, avtale og overlevering er synlige og har riktig årsak. Test avbrudd, endret mening og gjenbruk etter hvert større steg.
- **Feil og retrett:** Test tom vannbeholder, brukt bandasje, bundet/ødelagt verktøy, Milo opptatt eller ventende, fiendtlig skapning og mislykket risikoforsøk. Hver ikke-avsluttet, normal spilltilstand må ha en forståelig vei videre eller tilbake. Kjør også deterministiske feilkast og delvise utfall; suksesskast alene dokumenterer ikke balanse.
- **Ingen dobbeltbruk:** Materialer, lånte ting og hjelpearbeid har én fysisk tilstand. Samme reservedel, tau eller bandasje kan ikke brukes to ganger gjennom romskifte eller reload.
- **Lagring:** Historiske fixtures gir identiske verdener; ny fortsettelse berører ikke kilden. Annen fane, korrupt data, blokkerte writes og kapasitetsgrenser testes relevant for endringen.
- **AI:** Test engelske frie formuleringer, referanser som «use that here instead», rettelser og råd uten handling. Skill gyldig JSON fra faktisk måloppnåelse. Fang mottatte planer og gjenbruk dem i regresjoner.
- **API-budsjett:** Ingen betalte prøver i planarbeidet. Ved implementering lages et nytt, avgrenset prøvebudsjett per leveranse; start med inntil seks primærforespørsler for kapittel 2 etter deterministiske kontroller. Sett i tillegg et tak på **12 provider-kall inkludert eventuelle interne reparasjonsforsøk** for denne første prøverunden, og tell begge nivåer. Seks spillerforespørsler er ikke nødvendigvis seks betalende modellkall. Feilundersøkelser må passe innen det førte budsjettet; videre prøver krever et nytt dokumentert kontrollbehov. Marin, modeller og kvoter beholdes.
- **Mobil:** 320/390 stående, 844/932 liggende og større tekst. Kartet åpnes ved behov og viser kjente ruter; ukjente forbindelser røpes ikke som fasit. Nye rom får egne gangflater, figurproporsjoner, kontaktpunkter og ikke-overlappende etiketter. Siste viktige utfall er forståelig uten journalen.
- **Lyd:** Relevante regresjoner for rekkefølge, oppstart og avbrudd når kapittel-/resultatvisning endres. Ingen nye stemmeinnstillinger som del av romutvidelsen.
- **Menneskelig kontroll:** Erfarne spillere starter fra Echo, førstegangsspillere fra starten. Undersøk når de blir nysgjerrige, hva de velger, og om det fortsatt er interessant etter at de mestrer kontrollene. Fysisk iPhone, mikrofon, hørbar tale og VoiceOver må merkes uutført inntil de faktisk er prøvd.

Foreløpig kvalitativt mål: fire av fem førstegangstestere forstår et nytt utfall og velger neste handling uten muntlig fasit; minst tre erfarne spillere prøver fortsettelsen og kan beskrive et meningsfullt veivalg og en konsekvens fra et tidligere rom. Små utvalg gir designinnsikt, ikke statistisk bevis. Ingen testere kontaktes automatisk.

## 11. Første konkrete arbeidsøkt når implementeringen starter

1. Fang representative nåværende v13-lagringer ved Echo, ferdig avslutning og forsyningsnisje; fastslå forventede verdenstilstander.
2. Skill scenarioets romkart og avslutninger fra `ROOMS.length`, og skriv regresjoner for de gamle reisene før nytt innhold legges til.
3. Definer tilstandene og tre spillbare løsninger i Flooded Works. Bygg den minste sammenhengende kjeden: Milo holder slusen → spilleren bruker pumpen → ny vannstand → riktig senere heistilstand.

Planleggingen gjenaktiverer ikke den avsluttede natt-automatiseringen. Ingen spillkode, brukerlagring, modell, kvote eller publisert utgave er endret av dette dokumentet.

## Kodegrunnlag for planen

- `frontend/app/living-dungeon/journey/rooms.ts`: fire hovedrom, Supply Alcove og startgjenstander.
- `frontend/app/living-dungeon/journey/side-trip.ts`: gjeldende scenarier, ruter og nisjeregler.
- `frontend/app/living-dungeon/journey/engine.ts`: reise, avslutning, validering og historisk replay.
- `frontend/app/living-dungeon/journey/save-keys.ts`, `save-archive.ts`, `save-commit.ts`: separate lagringer og kapasitetsvern.
- `frontend/app/living-dungeon/journey/client.tsx`, `ending.ts`, `ai.server.ts`: inngang, slutt, progresjon og AI-beskrivelse.
- [Tidligere arbeidsplan og fullførte pakker](LIVING_DUNGEON_ARBEIDSPLAN_2026-09-23.md).
- [Eksisterende manuell prøveplan](audit/living-dungeon-completion-2026-09-29/MANUELL_PROVEPLAN.md).

## Implementeringslogg 30. september 2026

**Pågående lokal leveranse C, ennå ikke publisert.** Nytt scenario `journey-deeper-v1` (save v14) har egen lagringsnøkkel og stabilt romkart. Originale fire rom og alcove beholder lagrede ID-er. Eksisterende v11/v13-reiser som er ved Echo, også en allerede avsluttet reise, kan kopieres til en ny lang reise; originalen røres ikke. Echo tilbyr direkte overflate eller Flooded Works/Beast Pens, som begge fører til Old Lift. Nye bakgrunner, Thud fra Delveworns monstergrafikk, egne maskinillustrasjoner, fysisk utstyr og tilstand for vannkraft/heis er lagt inn. Tilly får scenarioavhengige ruter og maskinregler. Ingen endring av stemme, modell eller kvoter.

**Kontroll hittil:** Eksakt v13-verdenshash ved alcove, Echo og kort slutt er identisk med isolert HEAD-baseline; ny og kopiert v14 replay, ruter, begge grener, finite reservedeler og avbrutt Milo-hold består enhetstester. Playwright på desktop og liten WebKit-mobil gjennomfører Echo-kopi, Flooded Works → Old Lift og Beast Pens → Old Lift. En mobilfeil der kopibekreftelsen bare lå i skjult panel ble rettet og testen kjørt på nytt. Visuell kontroll viste maskiner delvis bak arbeidsbenken; de er flyttet. Å ta ut en montert reservedel stopper maskinen igjen. Lastmåling på syntetisk ny v14-reise: 120/500/1000 turer gir replay ca. 0,27/0,65/1,40 s, journal 0,18/0,68/1,77 s og lagringskontroll 0,16/0,66/1,23 s på utviklingsmaskinen; alle tre godtas av kapasitetssperren. Dette er ikke en måling på fysisk telefon.

**AI-budsjett:** Tre virkelige primærforespørsler og tre provider-kall brukt i separate syntetiske reiser; ingen brukerlagring ble rørt. Flooded Works ga reparasjon med faktisk tømmer, Beast Pens ga en handling med Thud og dialog, og Old Lift ga én gyldig reparasjon med lokal salvage. Grense fra planen: høyst seks primærforespørsler og tolv provider-kall inkludert reparasjonsforsøk. Mock-provider-kontroll viser riktig rutebeskrivelse uten den gamle fire-romsbegrensningen.

**Siste lokal kontroll:** Alle **1021/1021** enhetstester består etter retting av en historisk v8-hash: en gammel Milo-journalsetning hadde fått ordet «mechanism» i stedet for «gate». Eldre porter bruker nå eksakt gammel ordlyd. TypeScript, målrettet lint og produksjonsbygg består. Seks nye Playwright-forløp består på desktop Chrome og liten iPhone WebKit: kopiering av avsluttet Echo-save med urørt original, komplett Works → Lift og komplett Pens → Lift. Eksisterende inngangstest avslørte at ny knappetekst også var gitt til gammel avslutning; gamle reiser har fått tilbake «Leave for the surface», mens den nye har den tydeligere teksten. Eldre sosial avslutning og full journal består deretter på både desktop Chrome og liten iPhone WebKit. Skjermbilder er kontrollert på begge skjermtyper; pumpen, slusen, Thud, heisen og etikettene er synlige og uten horisontal overflyt. Neste konkrete oppgave: publisering av kapittel 2 og offentlig kontroll, så gjennomspilling og balansearbeid før kapittel 3. Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og eksterne førstegangstestere er ikke utført her.

**Publisert leveranse C:** commit `6853424`, Vercel deployment `dpl_DYRkxWkwB8k9kcjAK48gctv9Hcnc`, promotert til `https://delveworn.app/living-dungeon/deeper` 30. september. Forrige offentlige deployment `dpl_4khtMwqhC6HAt37h91rQnYVZUyfE` er registrert som mulig tilbakeføring. På offentlig domene består alle seks nye Playwright-forløp på desktop Chrome og liten iPhone WebKit, inkludert urørt kilde-save og begge veier til heisen. En ekte forespørsel på produksjons-API med separat syntetisk Flooded Works-save ga HTTP 200, `source: ai` og gyldig `repair(works-pump)`; server-timing viste ett provider-kall. Totalt AI-budsjett for C: **4 primærforespørsler / 4 provider-kall**, av grensen 6/12. Beskyttet staging-URL kunne ikke åpnes av usignert Playwright; offentlig test ble derfor kjørt etter promotering. Ingen brukerlagring ble brukt i kontrollene.

**Neste konkrete oppgave (D før E):** en sammenhengende syntetisk gjennomspilling av både sosial og fysisk rute fra tidlig del, med lav helse, feilforsøk, retrett, avbrutt Milo-oppgave, tappet ressurs og omlagt plan. Rett bare påviste progresjons-, tidslinje- og mobilutfallsfeil. Deretter versjoner kapittel 3 med Foundry, Office og Heart slik at v14-reiser og avslutninger forblir uendret; bygg begge nye grener som komplette spillbare forløp før neste publisering.

**D-gjennomspilling, pågående lokalt:** En faktisk avsluttet kamp-reise med 17/24 helse ble kopiert til den nye etappen. Mislykket seletyveri ved Thud viste seg å gi bare standard mistanke, selv om han var vitne. Ny versjonsavgrenset reaksjon registrerer at han oppdaget forsøket og vil gjøre motstand dersom han blir frigitt. Sammenhengende save-replay tester deretter virkelig skade (12/24), retrett uten helbredelse, ombestemmelse via Echo, reparert vannverk og fullført heis. Den opprinnelige avsluttede lagringen er uendret. Responsiv kontroll ved 320/390 px portrett og 844/932 px landskap består uten horisontal overflyt; skjermbilder er inspisert. Målrettet lint, typesjekk og produksjonsbygg består. Denne rettingen er ennå ikke publisert. Neste steg: fullfør gamle hash-/kapitteltester, publiser den lille konsekvensrettingen, så start E uten å åpne uferdige ruter.


**D publisert og kontrollert:** commit `ebda581`, deployment `dpl_2jkCbwr2Y5GJPHnzsUR84hX14EZK`, promotert til delveworn.app. Den offentlige WebKit-kontrollen av Beast Pens og 320/390-portrett + 844/932-landskap består (`/tmp/delveworn-public-playwright-results/.last-run.json`: passed). Det tidligere utsagnet om upublisert D er historisk. Fysisk telefon og eksterne testere er fortsatt uutført.

**E i arbeid med GPT-6.1 Sol:** separat save v15 `journey-heart-v1`, med egen `/living-dungeon/heart` og lagringsnøkkel. v14 kan kopieres eksplisitt fra Old Lift, også etter en tidligere slutt; kilde og kildeopphav beholder sine replay-regler. Nye ruter: Lift → Foundry/Office → Heart → surface, med retur. Finite forge-materialer, faktisk kjøling, Heat Guard / Heavy Pry Bar med kontrollerte funksjoner, Overseer og fysisk Control Seal, wired register samt reversible/permanente Heart-valg er under implementering. Egen romkunst og tilstandsavhengige maskinillustrasjoner er lagt inn lokalt. Ingen endring i Marin, modeller eller kvoter.

**E-kontroll hittil:** eksakte v14 start/Echo/slutt-hasher består. Den første nye motorprøven avdekket at craft-grenen hoppet over registreringen av nytt utstyrs funksjon; dette er rettet og ny kjøring pågår. Office-ruten, ren retrett/avslutning, avmontering av patch og kapasitet på nested origin består i første kjøring. Ny versjon er **ikke publisert**.

**Avgrenset AI-prøvebudsjett for E:** etter deterministiske kontroller og nettleserforløp, inntil 6 primærforespørsler og høyst 12 provider-kall, inklusive interne reparasjoner. Tell begge. Foreløpig **1 primærforespørsel / 2 provider-kall brukt**. Første faktiske Foundry-prøve ga en avvist tolkning med manglende portable/tool-egenskap; ingen spillhandling ble utført. Oppskriften og korrigeringsmeldingen er presisert, med lokal regresjon før ny betalende prøve. Konkret kontrollbehov: Foundry-crafting, Office-forhandling med faktisk overlevering, Heart-valg og en referanse til gjenbruk/ombestemmelse. Ingen behov for flere stemmeprøver; eksisterende lydregresjoner dekker denne endringen.

**Neste konkrete oppgave:** fullfør E-testene, oppdag og rett faktiske brudd, kontroller begge grener visuelt ved mobil/desktop, prøv avgrenset ekte AI, og publiser først hele kapittel 3 når alle kontroller er bestått. Bevar den offentlige D-versjonen som rollback-punkt. Ingen ny ønskeliste.

**E ferdig kontrollert lokalt:** full enhetskjøring bestod med **1030/1030** tester; etterpå er sju ekstra kontroller bestått for nødutganger, mislykket smiing/tyveri, AI-regler, tolkningsreparasjon og gjenspilling av tre faktisk mottatte AI-planer. Seks komplette nye nettleserforløp består i desktop Chrome og liten iPhone WebKit. I tillegg består sju WebKit-kontroller av innganger/gamle slots og alle tre nye rom ved 320/390 portrett, 844/932 landskap og 200 % tekst. Nye skjermbilder er inspisert. Typekontroll, lint på endrede filer, diff-kontroll og produksjonsbygg består. En feil i AI-oppskriftens portable/tool-egenskaper ble rettet før ny faktisk prøve; test-fixturens giverfelt ble også rettet før godkjent bygg. Begge grener kan fullføres uten den andre. Nødutgangene er faktiske nye reiseruter og kan lukkes igjen. Governor kan stanses, startes eller ødelegges permanent; dette frigjør ikke automatisk bundne personer.

**E AI-budsjett, oppdatert:** **4 primærforespørsler / 5 provider-kall brukt**. Etter første avviste tolkning bestod faktisk smiing med beholdt hammer, forhandling med fysisk overlevert segl, og åpning av nødutganger + reversibel stans. Mottatte planer er lagret i `frontend/tests/fixtures/journey-heart-live.json` og gjenspilles i regresjoner, inklusive feilutfall og ombestemmelse. Maksimum er fortsatt 6/12; neste prøve er én konkret ombestemmelse på produksjons-API etter publisering. Marin, modeller og kvoter er uendret.

**Neste konkrete oppgave:** publiser ferdig E, kontroller den offentlige inngangen, begge grener og gjenopptak, og prøv én faktisk produksjonsforespørsel i en isolert syntetisk reise. Registrer faktisk deployment, siste budsjett og kontrollbevis. Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og eksterne testere er fortsatt uutført.

**E publisert og kontrollert:** deployment `dpl_3qMdcw9LRuCqeMvGUkrv3r4Zvx4R`, bygget på `https://delveworn-c5vvubtjm-crypto-mickle.vercel.app` og promotert til `https://delveworn.app/living-dungeon/heart` 30. september 2026. Beskyttet deployment svarte HTTP 200 før promotering. Forrige offentlige D-deployment `dpl_2jkCbwr2Y5GJPHnzsUR84hX14EZK` beholdes som tilbakeføringspunkt. **20/20 offentlige Playwright-kontroller består** på desktop Chrome og liten iPhone WebKit: innganger med og uten gamle lagringer, eksplisitt kopiering av avsluttet Old Lift-reise med urørt kilde, alle tre rom i portrett/landskap/større tekst og komplette Foundry-/Office-forløp. Resultatfilen `/tmp/delveworn-public-playwright-results/.last-run.json` viser passed; logg `/tmp/delveworn-heart-public-e2e.log`. Offentlige skjermbilder av faktisk Heart-utfall og Overseer-portrett er også inspisert.

**Siste faktiske AI-kontroll:** produksjons-API svarte HTTP 200, `source: ai`, gyldig plan og ett provider-kall på «Actually, restart the machinery, but keep the emergency escape routes open. Use the same heat guard. Do not break anything.» Den mottatte planen opererer bare governor; motoren bekrefter running, fortsatt åpne escape routes og ingen skade. Ingen brukerlagring ble benyttet. Denne fjerde mottatte planen er bevart i live-fixturen og består separat gratis replay-regresjon. Sluttbudsjett for E: **5 primærforespørsler / 6 provider-kall**, under taket 6/12. Ingen flere betalende forsøk er nødvendige for denne leveransen.

**Gjeldende pakkestatus og neste konkrete oppgave:** A–E er implementert og de gjennomførbare tekniske kontrollene er fullført. Nye reiser åpner nå elleveromsversjonen. Gamle reiser beholder egne innganger, lagringer og historiske regler; en v14-reise ved Old Lift kan fortsettes med en eksplisitt kopi. Den avgrensede romutvidelsen er levert. Neste vurdering trenger faktisk menneskelig spilling: fysisk iPhone, mikrofon/hørbar Marin, VoiceOver og førstegangs-/erfarne spillere etter prøveplanen. Disse er **uutført**, og automatiske tester er ikke erstatning for dem. Ikke start nye rom, ny motor, modeller eller kvoter som en udokumentert fortsettelse av denne pakken. Ingen automatikk er gjenaktivert.

**Ny avgrenset oppfølging F etter «Vi fortsetter»:** Retter påviste presentasjonsproblemer i den ferdige utvidelsen. Foundry-metallplater og tenger får gjenkjennelig grafikk. Faktiske åpne nødutganger vises direkte ved rommet og bruker samme avreisevalidering, løftevarsler og lagringsvern som rutemenyen. En lukket heisutgang forklares før veivalget, og permanent stans skilles fra reversibel stans. Ingen nye regler, rom eller lagringsversjon; Marin, modeller og kvoter beholdes. Betalte API-prøver for F: **0**, siden endringen kan kontrolleres deterministisk. Neste konkrete oppgave: regresjoner for åpen/lukket/blokkert nødutgang, varslede løfter og urørte gamle slots; mobil/desktop, større tekst, visuell kontroll og publisering etter bestått kontroll. Manuelle kontroller over er fortsatt uutført.

**F ferdig kontrollert lokalt:** 20/20 målrettede regresjoner består for reiseruter, løfter, gamle verdenshasher og begge Heart-grenene. Alle ti nye nettleserkontroller er bestått på desktop Chrome og liten iPhone WebKit, med korrigert materialmeny-kontroll og ny kjøring etter siste layoutjustering. Løfter som brytes står over avreiseknappen; Milo som venter og pågående/pauset romavspilling sperrer snarveien. Avreise bruker én tur, lukket manifold fjerner ruten, reload beholder utfallet og de gamle slottene er urørte. 320/390-portrett, 844/932-landskap og 200 % tekst er kontrollert uten horisontal overflyt. Det fulle løftevarslet kan rulles frem uten å skjules av handlingslinjen; skjermbilder av dette, plate, blank og tang er inspisert. Typekontroll, målrettet lint, diff-kontroll og produksjonsbygg består. Bevis: `/tmp/delveworn-heart-clarity-unit.log`, `/tmp/delveworn-heart-clarity-visual.log`, `/tmp/delveworn-heart-clarity-final.log`, `/tmp/delveworn-heart-clarity-build.log`. Neste konkrete oppgave: publiser F med E som tilbakeføringspunkt, og kontroller den offentlige versjonen i separate syntetiske lagringer.

**F publisert og kontrollert:** spillkode i commit `cc22850`, deployment `dpl_FQjwM1XJAibChYpGvvWvdBiMdWMj`, bygget på `https://delveworn-cxqfu0ps4-crypto-mickle.vercel.app` og promotert til delveworn.app. Beskyttet deployment svarte HTTP 200 før promotering. E-deployment `dpl_3qMdcw9LRuCqeMvGUkrv3r4Zvx4R` beholdes som tilbakeføringspunkt. **10/10 offentlige nettleserkontroller består** på desktop Chrome og liten iPhone WebKit. Etter at ett kontrollbilde fanget en uferdig lasting, ble bildetesten presisert til å vente på dekodet bakgrunn og karakterbilder. Begge faktiske bildeforløp består deretter også, og ferdig lastede produksjonsbilder er inspisert på begge skjermtypene. Dette krevde kun endring i kontrollen, ingen ny spillendring. Bevis: `/tmp/delveworn-heart-clarity-public.log`, `/tmp/delveworn-heart-clarity-public-art.log` og tilhørende `.last-run.json` i output-mappene viser passed. Typekontroll og lint består også etter presiseringen. Betalte AI-/taleforsøk for F: **0**; ingen brukerlagring er benyttet eller endret.

**Gjeldende status etter F:** den avgrensede utvidelsen og denne oppfølgingen er levert. Neste konkrete kvalitetsvurdering er menneskelig gjennomspilling etter eksisterende prøveplan: hvordan veivalg, materialer og konsekvenser forstås etter at spilleren mestrer kontrollene. Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og førstegangs-/erfarne eksterne testere er fortsatt **uutført**. Automatiske kontroller erstatter ikke dette. Ingen automatikk er gjenaktivert og ingen nye rom, modeller eller kvoter er lagt til.

**Grafikkretning etter brukerens presisering 30. september:** alle interaktive gjenstander skal etter hvert få ekte, malt Delveworn-grafikk som passer figurene og rommene. Nåværende skjematiske SVG-maskiner og materialer er midlertidige. Prioriter utskiftbare illustrasjoner gjennom den eksisterende felles gjenstandsvisningen, med samme identitet i rom, inspeksjon, bæring og handlingsanimasjoner. Åpen/lukket, tent/slukket og hel/ødelagt tilstand skal være gjenkjennelig. Nye bilder må ikke endre lagrede posisjoner, gangflater, klikkmål, regler eller gamle reiser. Ikke produser stadig flere midlertidige skjematiske tegninger før denne kunstpasseringen.

**Avgrenset oppfølging G etter «Fortsett»:** retter påviste foreldede beskrivelser ved gjenbesøk. Frigitt Thud skal ikke presenteres som fange med en sele som allerede er montert i heisen. En faktisk gave, et segl på bordet og en montert reservedel må beskrives forskjellig. Reparert/senere avmontert pumpe, vinsj og smie, brukt kjølevann og Heart-kontrollenes faktiske tilstand skal stemme i inspeksjon, romtekst, mål og Tillys faktagrunnlag. Felles lesende presentasjonsfunksjoner; historiske startverdener og save-versjoner beholdes. Feilen «Held open by» på reparerte maskiner rettes til «Fitted with». Neste konkrete oppgave: kontroller sammenhengende handlinger/reload og gamle hasher, mobil/desktop, visuell kontroll og publisering. Betalte AI-/taleforsøk: **0 planlagt**; dette faktagrunnlaget kan kontrolleres uten provider-kall. Marin, modeller, kvoter og brukerlagringer beholdes.


**G kontrollert lokalt:** 55 ulike målrettede regresjoner består, fordelt på historiske verdenshasher, begge nye kapitler, faktisk gave/eierskap, oppbrukte/flyttede materialer og AI-kontekst. Etter siste presisering av NPC-kunnskap består alle 18 relevante beskrivelses-/motivtester på nytt: Tilly kan kjenne selens plassering fra reisen uten at Thud automatisk har sett en fjern reparasjon. Seks sammenhengende nettleserforløp består på desktop Chrome og liten iPhone WebKit, med gjenbesøk, reparasjon/avmontering, gave/registrering/nedtaking av segl, reload og urørte andre slots. Inspeksjon gjennom gjenstandslisten er kontrollert; direkte klikk på smia var tildekket av spilleren etter nærkontakt, og plassering/klikkflate bør vurderes i kommende grafikkpass. En typeangivelse i bildetesten ble korrigert før endelig typesjekk og produksjonsbygg. Målrettet lint og diff-kontroll består. Skjermbilder er inspisert; offentlig kontroll tar hele mobilskjermen for å unngå avkuttet elementbilde i det rullbare panelet. Bevis: `/tmp/delveworn-chapter-state-unit.log`, `-context.log`, `-existing.log`, `-final-unit.log`, `-final-browser.log`, `-types.log`, `-lint.log` og `-build.log` med samme filprefiks. Ingen betalte AI-/talekall. Neste konkrete oppgave: publiser G med F som tilbakeføringspunkt, kontroller offentlig versjon og oppdater faktisk deployment. Fysisk telefon, mikrofon, hørbar tale, VoiceOver og eksterne spilltestere er fortsatt uutført.


**G publisert og kontrollert:** spillkode i `0e22ceb`, med siste eierskapspresisering og instruksjonsregresjon i `ed3a5e0`. Endelig deployment `dpl_9GcbXqE2uXpKqZnb1AEtu9eQufjo`, bygget på `https://delveworn-mqf9o9fyd-crypto-mickle.vercel.app` og promotert til delveworn.app 30. september 2026. Deployment svarte HTTP 200 før promotering, og Vercels endelige produksjonsbygg bestod. F-deployment `dpl_FQjwM1XJAibChYpGvvWvdBiMdWMj` beholdes som tilbakeføringspunkt. **6/6 offentlige nettleserforløp består**, på desktop Chrome og liten iPhone WebKit, med ny inspeksjon, reelle spillhandlinger, reload og urørte andre lagringsnøkler. Fullstendige mobilskjermbilder med lastede portretter er inspisert for Thud, reparert smie og Overseer etter gave/nedtaking/plassering av seglet. Bevis: `/tmp/delveworn-chapter-state-public.log`, `/tmp/delveworn-chapter-state-public/.last-run.json` (passed), bildene i samme mappe og `/tmp/delveworn-chapter-state-final-deploy.log`. Den siste lokale kontrollen av faktisk utsendt AI-instruksjon står i `/tmp/delveworn-chapter-state-ownership-prompt.log`; tyveri endrer besittelse, ikke eierskap. Betalte AI-/talekall for G: **0**. Ingen brukerlagring ble åpnet eller brukt.

**Gjeldende status og neste avgrensede oppgave etter G:** beskrivelsene og denne oppfølgingen er levert. Ett konkret observert grensesnittproblem gjenstår: spilleren kan dekke maskinens klikkflate etter nærkontakt. Gjenstandslisten fungerer som alternativ, men direkte valg i rommet bør kontrolleres og forbedres uten å endre lagrede gangbaner. Behold dette som et avgrenset kontrollpunkt for neste kode-/grafikkpass. Brukerens kommende bestilling av ekte Delveworn-grafikk til alle gjenstander er registrert ovenfor; ingen nye skjematiske illustrasjoner er produsert i G. Menneskelig gjennomspilling, fysisk iPhone, mikrofon, hørbar Marin og VoiceOver er fortsatt **uutført**. Modeller, kvoter og lagringsversjoner er uendret; ingen automatisering er aktivert.

## Oppfølging 1. oktober 2026

**Avgrenset leveranse H, pågående:** retter direkte inspeksjon når en figur dekker en gjenstand etter nærkontakt. Faktiske overlappende trykkmål gir et lite valg i rommet; entydige treff og tastaturaktivering åpner fortsatt inspeksjon direkte. Avbryt og Escape koster ingenting, og trykk på fri gulvflate fortsetter vanlig gåing. Nettleserens viste klikkflater brukes, så senere malt Delveworn-grafikk kan erstatte illustrasjonene uten nye lagrede posisjoner. Ingen nye bilder, spillregler, lagringsversjoner, modeller, Marin-innstillinger eller kvoter. Betalte AI-/talekall: **0**. Neste konkrete kontroll: faktisk reparert smie med spilleren foran, mobil/desktop og liggende skjerm, tastatur, fri gåing, tau/rampe og bevarte lagringer; publiser først etter bestått kontroll.

**H kontrollert lokalt:** **26/26 nettleserforløp består** på desktop Chrome og liten iPhone WebKit. Seks nye kontroller dekker den faktisk tildekkede, reparerte smia, valg av både smie og spiller, direkte entydig inspeksjon, Escape/fokus, avbryt, fri gulvflate, reload og urørte andre lagringsnøkler. Valgboksens overskrift sender ikke klikk videre til gulvet. 320/390-portrett og 844/932-landskap er kontrollert med fullt synlige knapper på minst 44 px og uten horisontal overflyt. Tjue eksisterende kontroller dekker blant annet tau, rampe, materialliste, figurnavn under bevegelse, avbrutt/omlagt gange, ventende AI-svar og rapporter. Typekontroll, målrettet lint, diff-kontroll og produksjonsbygg består. Lastede skjermbilder er inspisert på begge nettlesertypene. Bevis: `/tmp/delveworn-overlap-final-browser.log`, `/tmp/delveworn-overlap-final-local/`, `/tmp/delveworn-overlap-types.log`, `/tmp/delveworn-overlap-lint.log` og `/tmp/delveworn-overlap-build.log`. Ingen betalte AI-/talekall; fysiske telefoner, mikrofon, hørbar tale og VoiceOver er fortsatt uutført. Neste konkrete oppgave: publiser H med G-deployment `dpl_9GcbXqE2uXpKqZnb1AEtu9eQufjo` som tilbakeføringspunkt, og kontroller den offentlige versjonen i isolerte syntetiske reiser.

**H publisert og kontrollert:** spillkode i `a625233`, deployment `dpl_EgTdPN8NN9RkLWQnkzZkvpb7uRrd`, bygget på `https://delveworn-cxmu9u1wn-crypto-mickle.vercel.app` og promotert til delveworn.app 1. oktober 2026. Beskyttet deployment svarte HTTP 200 før promotering. **6/6 offentlige nettleserforløp består**, på desktop Chrome og liten iPhone WebKit, inkludert stående/liggende skjerm, inspeksjon, vanlig gåing, reload og urørte andre lagringsnøkler. Offentlige skjermbilder er inspisert. Bevis: `/tmp/delveworn-overlap-public.log`, `/tmp/delveworn-overlap-public/.last-run.json` (passed), bildene i samme mappe, `/tmp/delveworn-overlap-deploy.log` og `/tmp/delveworn-overlap-promote.log`. G beholdes som tilbakeføringspunkt. Betalte AI-/talekall for H: **0**; brukerens faktiske lagringer er ikke åpnet eller benyttet.

**Gjeldende status etter H:** det dokumenterte problemet med tildekket maskininspeksjon er rettet og offentlig kontrollert. Den avgrensede tekniske oppfølgingen er levert. Neste konkrete vurdering er menneskelig gjennomspilling og den allerede dokumenterte grafikkpasseringen når den bestilles: malt Delveworn-grafikk med gjenkjennelig identitet og tilstander i rom, inspeksjon og handlinger. Eksisterende skjematiske objekter regnes fortsatt som midlertidige. Ingen nye rom eller udokumentert ønskeliste er startet. Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og eksterne førstegangstestere er fortsatt **uutført**. Ingen automatisering er aktivert.

**Avgrenset oppfølging I etter nytt «fortsett»:** påviste foreldede startforslag foreslår fortsatt reparasjon etter ferdig smie, forhandling etter faktisk gave og bruk av allerede oppbrukte materialer. Startforslagene i de nye kapitlene følger nå tilgjengelige ting, faktisk reparasjon/kjøling, gjenbruk, fri Thud, heis, segl og Heart-kontroller. Samme aktuelle eksempel brukes i skrivefeltet, eksempelknappene og Tillys faktagrunnlag. Valg av forslag fyller bare et redigerbart utkast; ingen automatisk forespørsel eller tur. På mobil rulles det valgte utkastet frem uten å sette tastaturfokus. Et relatert måltekst-avvik rettes: en intakt smie som mister vannkraft, trenger kjøling, ikke en ny reparasjon. Ingen nye bilder, regler, lagringsversjoner, modeller, kvoter eller Marin-endringer. Betalte AI-/talekall: **0 planlagt**, fordi denne presentasjonsendringen kontrolleres med faktisk replay og mock-provider. Neste konkrete oppgave: sammenhengende handlinger og gjenbesøk, historiske verdener, mobil/desktop, visuell kontroll og publisering med H som tilbakeføringspunkt.

**I kontrollert lokalt:** **23/23 enhetstester** består, inkludert faktisk gjenbesøk etter stanset vannkraft, brukte/flyttede/tilkoblede materialer, gave/montering/nedtaking av segl, reversible og ødelagte Heart-kontroller, identisk historisk v14-verden og begge komplette kapittel-3-grener. **10/10 nettleserforløp** består på desktop Chrome og liten iPhone WebKit: seks nye forløp samt fire eksisterende kontroller av øving og eldre moduser. Valg av forslag sender ingen forespørsel og endrer ikke lagringen; egen tekst beholdes ved panelbytte. Faktiske utførte handlinger oppdaterer forslagene, og reload bevarer dem og andre lagringsnøkler. Tillys utsendte konteksteksempel kontrolleres mot det samme aktuelle forslaget. Mobile og desktop-skjermbilder er inspisert. Typekontroll, målrettet lint, diff-kontroll og produksjonsbygg består. Bevis: `/tmp/delveworn-current-ideas-final-unit.log`, `-browser.log`, `-legacy.log`, `-types.log`, `-lint.log`, `-build.log` og skjermbilder i `/tmp/delveworn-current-ideas-local/`. Betalte AI-/talekall: **0**. Neste konkrete oppgave: publiser I med H (`dpl_EgTdPN8NN9RkLWQnkzZkvpb7uRrd`) som tilbakeføringspunkt og kontroller offentlig domene med syntetiske lagringer. Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og eksterne spilltestere er fortsatt uutført.

**I publisert og kontrollert:** spillkode i `a7632c4`, deployment `dpl_7wa9jJRay6cJnes6N4hLryKvHNNQ`, bygget på `https://delveworn-cnbtttn6h-crypto-mickle.vercel.app` og promotert til delveworn.app 1. oktober 2026. Beskyttet deployment svarte HTTP 200 før promotering. **6/6 offentlige nettleserforløp består** på desktop Chromium og liten iPhone WebKit: smiing med forbrukte materialer, seglets faktiske gave/montering/nedtaking/plassering og stopp/omstart av Heart. Reload og andre lagringsnøkler er kontrollert. Fire av disse forløpene er deretter kjørt på nytt med eksplisitt venting på ferdig lastet romkunst før skjermbilder; alle fire består. Dette rettet tidspunktet for testbildene, ikke publisert spillkode. Lastede mobil- og desktop-bilder er visuelt inspisert. Endelig typekontroll, målrettet lint og diff-kontroll består. Bevis: `/tmp/delveworn-current-ideas-public.log`, `/tmp/delveworn-current-ideas-public/.last-run.json` (passed), `/tmp/delveworn-current-ideas-public-art.log`, `/tmp/delveworn-current-ideas-public-art/.last-run.json` (passed), bildene i samme mappe, `/tmp/delveworn-current-ideas-deploy.log` og `/tmp/delveworn-current-ideas-promote.log`. H-deployment `dpl_EgTdPN8NN9RkLWQnkzZkvpb7uRrd` beholdes som tilbakeføringspunkt. Betalte AI-/talekall for I: **0**. Bare isolerte syntetiske reiser er brukt; brukerens faktiske lagringer er ikke åpnet eller benyttet.

**Gjeldende status etter I:** denne avgrensede oppfølgingen av foreldede forslag og smias måltekst er levert og offentlig kontrollert. Neste dokumenterte kontroll er menneskelig gjennomspilling av de nye kapitlene. Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og eksterne førstegangstestere er fortsatt **uutført**. Brukerens kommende krav om malt Delveworn-grafikk til alle gjenstander beholdes; eksisterende skjematiske objekter er midlertidige, og ingen ny kunst er produsert i I. Ingen nye spillregler, lagringsversjoner, modeller, kvoter eller automatiseringer er innført.


**Avgrenset leveranse J – kreativ materialbruk, 1. oktober:** påvist vilkårlig materialbegrensning: åpen port/sluse godtar treverk, men ikke en sterk fleksibel line. Utvider den eksisterende brace-handlingen med en faktisk taubinding. Linjen blir sittende i riktig rom, har synlig og klikkbar forbindelse, holder uten Milo og må løsnes før gjenbruk. Fjerning eller skade tar bort støtten og gir de eksisterende konsekvensene for port, vann og kraft. Tidligere gyldige handlinger beholder utfall og ordlyd; ingen nye lagringsversjoner eller konstruerte ressurser. Tilly skal bevare valgt fremgangsmåte og materialvalg. Ingen nye oppskriftsknapper eller rom. Nye spillertekster og tester er engelske.

**J kontroll og prøvebudsjett:** test port → løsne → gjenbruk til fjernstyrt bjelle, og sluse → heis → retur → løsne → alternativ oversvømt kryssing → manuell heis. Kontroller opptatte/fjerne/ødelagte materialer, historiske hasher, faktisk samlet/gjenbrukt materiale, mobil/desktop og reload med urørte andre lagringsnøkler. Inntil **2 primære AI-forespørsler / 4 provider-kall**, inklusive reparasjonsforsøk, er avsatt til ekte engelsk tolkning av taubinding og ombestemmelse i isolert syntetisk spill. Foreløpig **0/0 brukt**. Ingen taleprøver, endret Marin-oppsett, modell eller kvote. Publiser bare etter bestått kontroll; I-deployment `dpl_7wa9jJRay6cJnes6N4hLryKvHNNQ` er tilbakeføringspunkt.


**J kontrollert lokalt:** **85/85 målrettede regresjoner** består, med eksakte historiske v13-/v14-hasher, begge kapittel-3-grener, eksisterende materialer og nye taubindinger. Etter siste presisering om at en sikkerhetsline over Works-flommen ikke er en bundet port, består de fem nye mekanikk-/AI-kontraktstestene igjen. **8/8 nettleserforløp** består på desktop Chromium og liten iPhone WebKit: fire nye forløp samt fire eksisterende kontroller av tau, Milo, trestøtte og vannkraft. Skjermbilder av port, tilkoblet line, inspeksjon og flom etter gjenbruk er inspisert. Typesjekk, målrettet lint, diff-kontroll og produksjonsbygg består. Bevis: `/tmp/delveworn-tied-support-regression.log`, `-final-unit.log`, `-browser.log`, `-existing.log`, `-final-types.log`, `-lint.log`, `-build.log` og skjermbilder i `/tmp/delveworn-tied-support-local/`. Første testutkast antok feil navn på tauet og at vanlig tau var brennbart; testen bruker nå det faktiske navnet og en virkelig bygget line med tørt stoff. Ingen spillregel ble endret for å få den testen til å passe. Ekte AI-prøver er ennå ikke kjørt. Neste: beskyttet deployment, avgrenset reell tolkning, promotering og offentlig kontroll. Fysisk telefon og hørbar tale er uutført.


**J publisert og kontrollert:** spillkode `2e8e79c`, deployment `dpl_5gjRSNpsgLg9P3RgXUxhyNN5UVcE`, bygget på `https://delveworn-ny38vxne8-crypto-mickle.vercel.app` og promotert til delveworn.app 1. oktober 2026. Før promotering ble to ekte engelske AI-forespørsler kjørt på denne beskyttede, uendrede deploymenten med en syntetisk Works-reise: bind den dreide slusen med spare-cord og behold treverket; ombestem deg og ta linen tilbake uten trestøtte eller Milo. Begge svarte HTTP 200 og `source: ai`, med én gyldig handling hver (`brace`, deretter `detach`). Faktisk motorutfall holdt slusen og vannkraften i gang, og stoppet dem ved gjenbruk. Treverket forble løst, linen fantes nøyaktig én gang, og kildereisen var uendret. **AI-budsjett J brukt: 2 primærforespørsler / 2 provider-kall**, dokumentert i Server-Timing. Ingen ekstra betalende forsøk eller taleprøver. Bevis: `/tmp/delveworn-tied-support-live.log` og `/tmp/delveworn-tied-support-real/evidence.json`.

**Offentlig kontroll J:** **4/4 nettleserforløp** består på desktop Chromium og liten iPhone WebKit, inkludert synlig og klikkbar line, frakobling, bjelle-gjenbruk, vannkraftens faktiske tilstand, reload og urørte andre slots. Lastede offentlige kontrollbilder er inspisert, også mobilbildet av slusen uten inspeksjonspanelet foran. Bevis: `/tmp/delveworn-tied-support-public.log`, `/tmp/delveworn-tied-support-public/.last-run.json` (passed), bildene i samme mappe, `-deploy.log` og `-promote.log` med samme filprefiks. I-deployment `dpl_7wa9jJRay6cJnes6N4hLryKvHNNQ` beholdes som tilbakeføringspunkt. Ingen faktiske brukerlagringer er brukt.

**Gjeldende status etter J:** den avgrensede mekanikkutvidelsen er levert. Spillerens eget materialvalg kan nå spare treverk og endre senere muligheter; det er en konkret utvidelse, ikke bevis for generell ubegrenset kreativitet. Fortsatt utvikling skal vurderes mot det styrende kreativitetsspørsmålet øverst, med faktiske sammenhengende forløp. Ingen nye rom, ferdige oppskriftsknapper eller automatiseringer er opprettet. Eksisterende grafikk brukes; midlertidig objektkunst skal fortsatt erstattes ved den dokumenterte Delveworn-grafikkpasseringen. Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og eksterne spilltestere er **uutført**.


**Avgrenset leveranse K – spillerens egne smidde gjenstander, pågående:** påvist navnelås: identiske egnede materialer ved fungerende smie gir bare spesialfunksjon hvis navnet er nøyaktig «Heat guard» eller «Heavy pry bar». Nye eksplisitte smioperasjoner skiller funksjonen fra spillerens eget navn/design, bruker de faktiske komponentene og lar arbeidsverktøyet bli igjen. Spilleren går til smia; samme bygging kan etterfølges av plassering/gjenbruk gjennom eksisterende konstruksjonsreferanser. Historiske craft-handlinger beholder nøyaktig tolkning, og arkivformat/lagringsversjon er uendret. Ingen nye rom, oppskriftsknapper eller kunst. Kontroller egne navn, materialbruk, fysisk arbeid, funksjon i Heart, ombestemmelse, pakkede lagringer og historiske hasher. Inntil **2 primære AI-forespørsler / 4 provider-kall** er satt av for reell engelsk tolkning og oppfølging på isolert syntetisk reise; **0/0 brukt**. Ingen taleprøve eller endret modell/kvote. J-deployment `dpl_5gjRSNpsgLg9P3RgXUxhyNN5UVcE` er tilbakeføringspunkt.

**K kontrollert lokalt:** **59/59 regresjonstester** består, med faktisk smiing under egne navn, separat arbeidsverktøy, fysisk arbeid ved smia, brukt/ubrukte komponenter, videre plassering, funksjon i Heart, fralagt/opplukket utstyr, permanent og reversibel stans, samt arkivering/reload og eksakte historiske verdener. **4/4 nye nettleserforløp** er kontrollert på desktop Chromium og liten iPhone WebKit. De to brekkjernforløpene ble kjørt på nytt etter at testens feilaktige forventning om «permanently stopped» i den korte statuslinjen ble rettet til den faktiske «stopped»; permanent skade er kontrollert i motoren. Ingen spillregel ble endret for dette. Inspeksjonsbilder på mobil/desktop og Heart-utfall er visuelt inspisert. Typesjekk, målrettet lint, diff-kontroll og produksjonsbygg består. Bevis: `/tmp/delveworn-forged-names-regression.log`, `-browser.log`, `-browser-pry.log`, `-types.log`, `-lint.log`, `-build.log`, `/tmp/delveworn-forged-names-local/` og `/tmp/delveworn-forged-names-local-pry/`. Neste konkrete oppgave: beskyttet deployment, to avgrensede ekte AI-kontroller av spillerdesignet utstyr og faktisk bruk i et senere rom, deretter promotering og offentlig kontroll. Fysisk iPhone, mikrofon, hørbar tale og VoiceOver er fortsatt uutført.
