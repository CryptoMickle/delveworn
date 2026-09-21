# The Living Dungeon — vurdering og plan for videreutvikling

**Dato:** 21. september 2026  
**Grunnlag:** Kode til og med `1d235e1`; publisert spillkode `88b119b`.  
**Status:** Anbefalt retning og arbeidsplan. Ingen spillkode eller produksjon er endret i denne vurderingen.

**Oppfølging:** Første spillbare referanserom er nå implementert. Se [leveranse og kontroller](LIVING_DUNGEON_ROMPROTOTYPE_2026-09-21.md). Brukertesten med fem nye spillere gjenstår før retningen kan regnes som validert.

## Anbefalingen

**Bygg videre på Living Dungeon, men gi det en ny romvisning med Delveworns malte 2D-stil. Behold det firkantede rutenettet som usynlig grunnlag for spillreglene.**

Spilleren bør oppleve et rom med personer, hindringer og muligheter. Ruter, rekkevidder og rapportveier skal hjelpe når spilleren undersøker eller planlegger. De skal ikke dominere hele rommet hele tiden.

Dette er en betydelig endring av presentasjon, kamera og betjening, men trenger ikke starte med en ny spillmotor. Ren isometri, sekskanter og fri kontinuerlig bevegelse er mindre attraktive neste steg: de gir mer ombygging uten å løse de viktigste problemene i spillflyten.

Den overordnede produktretningen:

> Et taktisk eventyr der du og Rook legger planer, mens fienden lærer av det vitnene forteller.

Vi bør bruke den neste utviklingsperioden på å gjøre den opplevelsen sterk i en kort ekspedisjon. En større verden blir verdifull når den første ekspedisjonen fungerer.

## Hva spillet har, og hva som fortsatt mangler

Dette er en produktvurdering basert på faktisk grensesnitt, kode og tidligere kontrollresultater. Det er ikke en ny brukertest, ytelsesmåling eller dokumentasjon på at spillet er morsomt for nye spillere.

| Område | Vurdering | Konsekvens for prioriteringen |
|---|---|---|
| Kjerneidé | Samarbeidet med Rook og forskjellen mellom hendelser, vitner og fiendens kunnskap gir et tydelig særpreg. | Behold dette som hovedidé. |
| Pålitelighet | Planberegning, kilder til rapporter, kontrollert AI-tolkning og rekonstruerbare lagringer gir et godt teknisk grunnlag. | Gjenbruk kjernen; endre presentasjonen først. Beståtte tester sier ikke om spilleren forstår valgene. |
| Spillerens eierskap | Egne ord, objektvalg og lagrede manøvrer finnes, men ferdige forslag og «neste steg» er svært fremtredende. | La spilleren formulere et mål eller velge en avveining før hele løsningen vises. |
| Romfølelse | Figurer og portretter har blitt tydeligere. Rommet oppleves fortsatt som en oversikt over et system. | Ny romvisning og sterkere visuelle handlinger. |
| Taktisk variasjon | Flere rom har andre vegger og objektnavn, men nesten samme grunnoppsett og gjentatt redning. | Varier selve problemet og utfallet, ikke bare bakgrunn og navn. |
| Rook | Hun har en identitet, men blir ofte en forklarer eller en forslagsknapp. | La en konkret erfaring endre et senere forslag eller valg. Vis hva hun husket. |
| Rapportering og boss | Systemet finnes, men sammenhengen kan komme sent og kreve mye lesing. | Første synlige rapport og senere reaksjon må komme tidligere og være lette å knytte sammen. |
| Mobil | Inspeksjoner er rettet, men rom, forklaring, valg og resultat ligger fortsatt langt fra hverandre. | Rom og aktuell beslutning må kunne brukes uten å bla mellom flere store kort. |
| Videre progresjon | Ekspedisjon, manøvrer, tjenester og Echo finnes. Retningen er større enn det den første spillopplevelsen ennå bærer. | En kort, sammenhengende ekspedisjon før kampanje, stor by og mange nye systemer. |

### Konkrete funn bak vurderingen

1. **Det er allerede et logisk rutenett.** Rommet er 11 × 9 celler med fire bevegelsesretninger, cellebasert avstand og sikt som blokkeres av vegger. Dette er spillregler, ikke bare grafikk.
2. **Sjakkbrettpreget kommer fra flere lag.** En malt bakgrunn strekkes under et separat rutenett, synlige firkantede veggblokker, store amberfargede siktområder, øyesymboler og mange etiketter. Å skjule rutelinjene alene er utilstrekkelig.
3. **Kartets perspektiv og illustrasjonens perspektiv er ikke samme rommodell.** Figurer, vegger og gulvmarkeringer følger en felles enkel transform, mens bakgrunnen er en ferdig romillustrasjon. Det kan gi et påklistret inntrykk.
4. **Standard-Delveworn har en bedre romlig presentasjon å hente fra.** Den vanlige romvisningen bruker større figurer, bevegelse, dybdesortering og en tydelig scene. Den er imidlertid bygget rundt en annen kamp- og bevegelsesmodell; den kan ikke overta Living Dungeons regler direkte.
5. **Grensesnittet konkurrerer med rommet.** I den undersøkte gjenopptatte hovedspillrunden startet kartet omtrent 906 CSS-piksler ned på siden, i et vindu på 1280 × 720. Hele siden var 2344 piksler høy. Dette er ett konkret eksempel, ikke en måling av alle tilstander.
6. **Romoppsettet gjentas.** Spiller, vakt, fange, lys, rapportkanal og utgang har i utgangspunktet faste plasser på tvers av romfamiliene. Noen variasjoner og senere tilpasninger finnes, men de endrer ikke hele strukturen.
7. **Hovedmekanismen kommer sent i dagens kapittel.** Tolv rom leder frem til første Echo; rapporterende skrivere introduseres fra femte rom. En kortere første opplevelse bør demonstrere særpreget tidligere.
8. **Frie ord betyr kombinasjoner av støttede handlinger.** AI-en tolker mål og velger eksisterende operasjoner. Spillet trenger gode kombinasjoner og avveininger innenfor disse mulighetene, ikke et inntrykk av ubegrenset frihet.

Referansebilder fra vurderingen: [vanlig Delveworn-rom](audit/living-dungeon-2026-09-21/direction/delveworn-room.png) og [Living Dungeons hovedspill](audit/living-dungeon-2026-09-21/direction/living-dungeon-main.png).

## Hvilken 2D-løsning bør vi velge?

| Alternativ | Hva det gir | Arbeid og svakheter | Anbefaling |
|---|---|---|---|
| Dagens brett med svakere rutelinjer | Rask opprydding og uendret betjening | Beholder små brikker, veggklosser, perspektivblanding og tungt informasjonslag | Midlertidig forbedring |
| **Malt rom sett skrått ovenfra, med skjulte firkantede spillceller** | Delveworn-identitet, større figurer og presis taktikk; kan gjenbruke dagens regler | Krever samstemt gulv, vegger, figurer, kamera og klikkmål | **Velg dette nå** |
| Ekte isometrisk rom med diamantformede celler | Mer markert dybde og et sterkt taktisk uttrykk | Flere problemer med tildekking, retninger, bildeutsnitt og berøring; rutestrukturen er fortsatt den samme | Vurder senere hvis referanserommet viser behov |
| Seksrutenett | Andre avstands- og omringingsmuligheter | Endrer bevegelse, sikt, rekkevidder, planer, balanse og gamle lagringer | Ingen tydelig gevinst for dagens spillidé |
| Fri bevegelse uten diskrete spillceller | Kan ligne standard-Delveworn svært mye | Turnforbruk, kollisjon, sikt, rekkevidde og rapporttiming må defineres på nytt | Et større spilldesignvalg for en senere versjon |

**Viktig skille:** Vi velger en ny måte å vise og betjene verden på. Vi trenger ikke samtidig bytte den matematiske modellen for hvor figurer kan stå.

### Slik bør rommet se ut

- Malte steinheller, sammenhengende vegger, søyler, nisjer og dører med samme tydelige stil som resten av Delveworn.
- Perspektiv sett skrått ovenfra, med stabile fotpunkter og tydelig dybde. Unngå sterk perspektivforkorting som gjør bakre felt vanskelige å treffe.
- Figurer som er store nok til å gjenkjennes; samme uttrykk og detaljer som i portrettene.
- Hindringer som ser ut som det de gjør: en sammenhengende mur blokkerer passasje og sikt. Ingen dekorativ åpning som ser farbar ut, men er usynlig stengt.
- Rook svever ved spilleren og reagerer på utførte handlinger. Hun er synlig også når samtalekortet er lukket.
- Gulvet har steinstruktur, men ikke et permanent taktisk brett over hele flaten.
- Lys slukkes, vakten vender oppmerksomheten mot lyden, lenken åpnes, og vitnet går mot kanalen. Viktige endringer vises i rommet før de forklares i historikken.

Bakgrunner, veggmoduler og mekaniske hindringer må bygges for samme gulvplan. Nye romillustrasjoner skal ikke komme med tilfeldige malte dører eller hindringer som motoren ikke kjenner.

### Vis taktisk informasjon når den er nyttig

| Situasjon | Det spilleren ser |
|---|---|
| Ser seg rundt | Rommet, målet, eget helse-/energinivå og nødvendige statusmarkører |
| Velger en figur | Nærportrett, kort rolle/status og relevante handlinger |
| Velger et sted å gå | Rute, endepunkt, antall turer og relevante farer underveis |
| Undersøker en vakt eller et vitne | Hvem som kan se de aktuelle feltene, og om vedkommende bærer en rapport |
| Lager en sammensatt plan | Nummererte viktige handlinger og samlet konsekvens, med detaljene tilgjengelige |
| Utfører planen | Figurenes handlinger, en kort fremdriftslinje og en tydelig pauseknapp |
| Vil analysere hele rommet | Valgfri full taktisk oversikt |

Siktvisningen må følge faktiske regler. Dagens sikt er avstands- og veggbasert, ikke en synskjegle bestemt av ansiktsretning. Vi skal derfor ikke tegne pene kjegler som lover at det er trygt å stå bak en figur. Tilsvarende må en visuell skygge ikke love skjul som reglene ikke gir.

### Mobil og betjening

1. Kompakt topp med mål og ressurser; selve rommet skal være synlig ved åpning.
2. Ett aktuelt beslutningsområde under rommet, med en utvidbar skuff for lengre informasjon. PC kan ha det samme innholdet ved siden av.
3. Velg figur eller objekt direkte. Objektlisten beholdes som et tilgjengelig alternativ, ikke den forventede hovedmåten å spille på.
4. Forhåndsvis en hel forflytning og godkjenn ruten samlet. Dette finnes allerede i planmotoren; oppgaven er å gjøre det lett å forstå og bruke i rommet.
5. Når figurer står tett, må valget være entydig. Bruk større effektive treffområder og en liten velger ved reell tvetydighet.
6. Gi mobil et nærmere kamerautsikt og en lett tilgjengelig oversikt. Ikke bare skaler alle figurer og etiketter ned til hele brettet får plass.
7. Kameraet må ikke flytte målet mens spilleren trykker. Velging, kartpanorering og forflytning må være forskjellige, forutsigbare handlinger.
8. Tastatur og redusert bevegelse skal fortsatt fungere. Viktige valg skal aldri kreve presis tegning eller dra-og-slipp.

## Spillflyten må bli bedre samtidig

### 1. Spilleren bestemmer hensikten

Første spørsmål skal handle om situasjonen: «Hvordan får vi Milo ut?» Spilleren kan velge hva som er viktig, peke på et objekt eller beskrive en idé. Hele løsningen bør være hjelp spilleren ber om.

Eksempel: Spilleren velger «Få Milo ut uten å skade Gary», undersøker lyset og foreslår en distraksjon. Rook viser en gjennomførbar plan og forklarer hva hun antok. Spilleren endrer én ting eller godkjenner.

Dette skal ikke gjøre standardknapper dårligere eller kreve tekstskriving. Å velge lys og bjelle er like legitimt som å beskrive det med ord.

### 2. Valgene trenger forskjellige kostnader og fordeler

Målet er minst to reelle løsninger i sentrale rom. Eksempler å utforme og balansere:

- En stille redning bruker flere turer, men avslører mindre.
- En rask redning bruker energi og blir lettere sett.
- Spilleren lar et vitne rapportere en valgt strategi for å påvirke senere motstand, og betaler en reell kostnad for å gjøre historien troverdig.
- Kevin kan gi forsyninger eller hjelpe med rapportveien; tjenesten kan ikke brukes til begge deler.

Dette er designmål, ikke påstander om at alternativene allerede er balansert. Test om en strategi vinner i nesten alle situasjoner før flere rom bygges.

### 3. Rook lærer noe spilleren kjenner igjen

Læring bør knyttes til en konkret hendelse og få en synlig senere effekt:

> «Sist ville du skåne Gary. Skal jeg holde vakten i live denne gangen også?»

Spilleren kan beholde, avgrense eller korrigere regelen. Vis den relevante erfaringen og hva forslaget endrer. En abstrakt tillitsverdi eller et nytt sitat er ikke nok.

Behold at læringen består av spillets minner, prinsipper og manøvrer. AI-en kan tolke og formulere dem; den skal ikke late som en helt ny modell trenes for hver spiller.

### 4. Fiendens læring trenger en synlig kjede

Den første opplevelsen må gjøre denne sammenhengen tydelig:

**Du bruker Storm → noen ser det → rapporten leveres → senere motstand forberedes mot Storm → en annen fremgangsmåte blir nyttig.**

Vis én kort forklaring når tilpasningen oppdages: hvilken hendelse og hvilken levert rapport som førte til den. Ingen sikkerhet for en hypotese som bare er et svakt tegn.

Behold skillet mellom Rooks private læring og det som faktisk når fienden. Det er spillets viktigste designregel.

### 5. En sammenhengende første ekspedisjon

Anbefalt mål er en ny introduksjonsekspedisjon på **omtrent 6 rom og 12–20 minutter**, med variasjon i mål og en avslutning som svarer på tidligere valg.

| Rom | Opplevelse | Meningsfullt valg eller konsekvens |
|---|---|---|
| 1. Milo og Gary | Lær å velge et mål, undersøke og få en redning til å skje | Stille eller rask fremgangsmåte; Rook husker det spilleren valgte |
| 2. Kevin skylder deg en tjeneste | Hjelp Kevin og lær forskjellen på observasjon og levert rapport | Avskjær eller la første rapport gå videre; hjelpen gir en konkret tjeneste til senere |
| 3. Historien får feste | Nells arkiv gir et annet mål og et nytt vitne: hent en viktig opplysning og velg hva som blir sett | En andre uavhengig observasjon kan styrke samme hypotese; ren gjentakelse av én rapport er utilstrekkelig |
| 4. Rommet svarer | Se én tilpasning basert på rapporter som faktisk ble levert | Utnytt åpningen som følger av fiendens forberedelse; uten nok bevis møter spilleren et mer nøytralt rom |
| 5. Rooks valg og Kevins hjelp | En knapp ressurs eller et tidligere løfte blir relevant | Hvem skal få hjelpen, eller hvilken opptjent tjeneste brukes før siste rom? Manglende hjelp tidligere gir ingen gratis tjeneste |
| 6. Echo | Fiendens forberedelse møter spillerens egentlige plan | Bruk det du holdt skjult, eller håndter den styrken du faktisk viste |

Dette er en ny kapittelstruktur, ikke en instruks om å slette seks rom fra dagens journal. Rapportforsinkelse, opplåsing, hypoteseterskler og bossvalg er delvis knyttet til romnummer i dag. De må bli eksplisitte i den nye scenariodefinisjonen. Dagens krav om flere uavhengige kilder må ivaretas.

Tutorialen bør deretter innarbeides som korte, situasjonsbestemte øvelser i starten. Den separate øvingsbanen beholdes for dem som ønsker repetisjon. Målet er å slippe både en lang undervisningsrunde og en tilsvarende langsom begynnelse i hovedspillet.

## Teknisk gjennomføring uten å miste det som virker

### Først: nytt visuelt lag med samme regler

- Lag en egen romvisning for Living Dungeon som bruker eksisterende `Run`, `Room`, planer og forhåndsberegning.
- Hent gjenbrukbare deler fra standard-Delveworn: romkunst, figurer, kamera, dybdesortering og bevegelsesanimasjon.
- Ikke koble inn standardspillets frie gåkontroller eller kampstyring. Der kan gåing være presentasjon; i Living Dungeon lar et skritt også verden ta en tur.
- Definer én oversettelse mellom spillceller og skjermens fotpunkter. Figurer, stier, sikt, effekter og klikkmål må bruke den samme oversettelsen.
- Animasjon beveger figuren visuelt mellom godkjente posisjoner. Den skal ikke produsere ekstra turer, hoppe over hendelser eller endre rekkevidde.
- Bygg sammenhengende veggformer av de logiske hindringene. La forgrunnsvegger dempes når de skjuler en valgt figur, uten å endre kollisjon.
- Start med eksisterende React/SVG-oppsett. Mål ytelse på telefon før et eventuelt bytte av tegneteknologi.
- Behold den gamle visningen som intern sammenligning og returmulighet mens den nye kontrolleres.

**Kontrollport:** Samme lagring og samme handlinger skal gi samme posisjoner, helse, energi, rapporter og journal i begge visningene. Alle koordinater og treffområder testes også med mobilkameraet.

### Deretter: ny kapittelstruktur og eventuelle regelendringer

Den kortere ekspedisjonen og nye avveininger kan kreve endrede regler. Versjoner scenarier og regler eksplisitt; gamle lagringer må kunne gjenåpnes med sine opprinnelige forutsetninger. Visuelle forbedringer kan rulles ut uten at en spiller mister ekspedisjonen.

### Hva vi bør gjenbruke

| Del | Bruk |
|---|---|
| `mind/world.ts`, `engine.ts`, `planning.ts` | Bevegelse, sikt, hendelser og planberegning |
| `mind/knowledge.ts`, `protocol.ts`, `storage.ts` | Kilder til kunnskap, bindende planer og lagringskompatibilitet |
| `mind/art.tsx`, `identities.ts` | Figurer, nærportretter og stabile navn |
| `dungeon/scene.tsx`, `movement.ts`, `endless-room.tsx` | Visuelle byggesteiner og erfaring med rom, kamera og betjening |
| `mind/resource-preview.tsx` | Beregnede konsekvenser, i en mer kompakt beslutningsvisning |
| `tutorial/tutorial-client.tsx`, `tutorial/lessons.ts` | Opplæringsscener og testbare eksempler |

## Foreslått arbeidsrekkefølge

Tidsangivelsene er grove anslag for konsentrert arbeid med dagens grunnlag. De er ikke et leveringsløfte. Mål fremdriften etter ferdige, testbare deler.

| Fase | Omfang | Anslag | Ferdig når |
|---|---|---|---|
| **1. Bevis den nye romfølelsen** | Ett spillbart Milo/Gary-rom med større figurer, riktig gulv/veggmodell, bevegelse og valgbart taktisk lag | 2–3 dager | Samme redning fungerer i gammel og ny visning; fem nye spillere kan prøve begge |
| **2. Rommet blir hovedflaten** | Ny scene i tutorial og hovedspill; kompakt mål, ett beslutningsområde, mobilkamera, inspeksjon og tydelige handlingsanimasjoner | 3–4 dager | Alle eksisterende rom kan spilles; ingen koordinat-, tildekkings- eller lagringsfeil |
| **3. Gjør valgene verdt å ta** | Bedre målvalg, tydelige alternativer, Rooks erfaringsbaserte oppfølging og enklere forklaring av rapportkjeden | 4–5 dager | Spillere kan forklare et eget valg og en konsekvens uten å kopiere en hel foreslått løsning |
| **4. Bygg den korte ekspedisjonen** | Seks regisserte rom, tidligere rapporter, ekte oppfølging, minneverdig Echo og en kort avslutning som viser årsakene | 3–4 dager | Minst to vesentlig forskjellige veier gjennom ekspedisjonen, med korrekte og forståelige forskjeller i sluttmøtet |
| **5. Test, juster og pakk leveransen** | Brukertester, balanse, mobil, tregt nett, AI-bortfall, lyd, introduksjon og demonstrasjon | 2–3 dager | En ny spiller kommer gjennom og vil prøve en annen strategi; kritiske feil er lukket |

**Samlet størrelse:** omtrent 14–19 konsentrerte arbeidsdager, med ny estimering etter fase 1. Dersom den tidligere diskuterte fristen 13. oktober fortsatt styrer arbeidet, må vi prioritere denne sammenhengende leveransen og kutte utvidelser først. Fristen er her en arbeidsforutsetning fra samtalen, ikke en ny kontroll av konkurransereglene.

Fase 1 har høyest beslutningsverdi. Hvis den malte romvisningen blir penere, men vanskeligere å lese, justerer vi kamera og taktiske markeringer før vi lager mer romkunst.

### Konkret kø for første fase

- [x] Fastsett perspektiv, figurstørrelse og fotpunkter i ett referanserom.
- [x] Bruk Milo, Gary og Rook; behold dagens regler og lagring.
- [x] Gi midtveggen en sammenhengende form som stemmer med hindringene.
- [x] Vis rommet rent, med sikt og rute tilgjengelig ved relevante valg.
- [x] Flytt mål, portrett og handling til én samlet beslutningsflate.
- [x] Gjør lys, distraksjon og frigjøring synlige som ulike hendelser.
- [x] Prøv rommet på liten iPhone, vanlig mobil og PC.
- [x] Sammenlign samme handlingssekvens mellom de to visningene.
- [ ] La fem personer som ikke kjenner spillet prøve uten muntlig forklaring.
- [ ] Avgjør om retningen faktisk forbedrer forståelse og følelse før videre utbygging.


## Mål for brukertestene

Dette er foreslåtte kvalitetsporter, ikke allerede oppnådde resultater. Fem personer gir tidlige signaler, ikke statistisk bevis.

- **Innen 30 sekunder:** Minst fire av fem kan peke ut seg selv, Rook og målet.
- **Innen 90 sekunder:** Minst fire av fem har gjort et bevisst spillvalg uten at testlederen viser løsningen.
- **Før godkjenning:** Minst fire av fem kan si hva planen skal oppnå og én viktig kostnad eller risiko.
- **Etter rapportscenen:** Minst fire av fem kan forklare forskjellen på «vitnet så det» og «fienden fikk vite det».
- **Eierskap:** Minst tre av fem velger en egen fremgangsmåte eller endrer et forslag. Tekstskriving er ikke et krav.
- **Etter Echo:** Spilleren kan knytte én av fiendens forberedelser til en tidligere hendelse. Et manglende eller svakt bevis skal også kunne forklares.
- **Ny runde:** Spør hvilken strategi de vil prøve neste gang. Et konkret svar er et bedre tidlig tegn enn generell ros av grafikken.

Registrer hvor spilleren nøler og hva de tror vil skje. Samle ikke private fritekstmeldinger som standard. Mål dessuten faktisk lastetid, respons og animasjonsflyt på telefon; dagens testresultater er ikke en ytelsesgaranti.

## Monad og ambisjonen fra den tidligere strategien

En god Monad-demo trenger først en spillopplevelse man forstår og ønsker å prøve. Nettverksintegrasjonen bør støtte et konkret løfte, for eksempel en etterprøvbar avslutning eller et delt Echo.

Avklar og bygg en avgrenset teknisk prøve tidlig dersom konkurransekrav krever det. Hold den utenfor det kritiske arbeidet med kamera og betjening. Ikke lov at et hash på kjeden alene beviser at hele ekspedisjonen er gyldig; lagringsformat, verifisering og hva som faktisk attesteres må avklares.

Inntil dette er undersøkt og testet, er det en egen leveranse med egen estimering. Daganslagene over omfatter ikke en full Monad-integrasjon, kontraktsrevisjon eller nye konkurransekrav.

## Etter at den første ekspedisjonen fungerer

Prioritert videre vekst:

1. **Flere ekspedisjoner med forskjellige dilemmaer.** Gjenbruk persongalleriet og la tidligere hjelp få betydning.
2. **Et lite oppholdssted mellom ekspedisjoner.** Rook, Kevin, et rykte og et konkret valg om neste tur; utvid bare det spilleren faktisk bruker.
3. **Mer taktisk dybde.** Nye fiendeintensjoner og noen få miljøhandlinger som gir flere kombinasjoner. Ingen stor liste med nesten like ferdigheter.
4. **Etterprøvbare utfordringer og delbare Echoer.** Først når en annen spiller kan forstå hva Echoet representerer.
5. **Kampanje og vedvarende forhold.** Bygg på observerte ønsker om en ny runde, ikke på mengden mulig AI-generert innhold.

En stor by, mange ekstra AI-figurer, fri 3D-bevegelse, sanntidsflerspiller og uendelig genererte rom har lavere prioritet enn dette løpet.

## Forholdet til tidligere planer

[Masterplanen](THE_LIVING_DUNGEON_MASTER_PLAN.md) beskriver en langsiktig ambisjon. [V2-planen](THE_LIVING_DUNGEON_V2_PLAN.md) tar fortsatt utgangspunkt i en eldre paktprototype. De er bakgrunn, ikke en oppdatert beskrivelse av alle nåværende funksjoner.

Denne planen anbefaler neste rekkefølge for dagens Rook-baserte spill. [Gjennomgangsdokumentet](LIVING_DUNGEON_GJENNOMGANG_2026-09-21.md) beholder ansvar for konkrete feil og kontrollbevis.

**Første leveranse å bygge:** Ett spillbart Milo/Gary-rom med den nye romvisningen, samme presise regler og en vesentlig enklere beslutningsflate.


## Leveransestatus etter romutrullingen

Fase 1 er implementert og publisert som en sammenlignbar prototype. Fase 2 er implementert: malte rom er standard i tutorialen og hovedspillet, med samme regler og lagring. Hele ekspedisjonen gjennom Echo og videre er kontrollert automatisk; mobil, inspeksjon og de fem leksjonene er også testet. Se [arbeidsdokumentet for utrullingen](LIVING_DUNGEON_ROMUTRULLING_2026-09-21.md) for omfang og bevis.

Fem eksterne spillertester er fortsatt ikke gjennomført. Brukerens godkjenning av retningen er grunnlaget for utrullingen; den er ikke dokumentasjon på at nye spillere forstår spillet bedre.

Neste arbeid er fase 3: gi spilleren meningsfulle alternativer og la Rook følge opp spillerens valg. Deretter kommer den korte seksroms-ekspedisjonen. Ingen av disse fasene regnes som fullført av den visuelle oppgraderingen.


## Oppfølging 22. september — fase 3

Egne åpninger, beregnede avveininger, Rooks konkrete redningsminner og en lesbar rapportkjede er implementert. Se [arbeidsdokumentet for spillvalgene](LIVING_DUNGEON_SPILLVALG_2026-09-22.md) for regler, kontroller og publiseringsstatus. Gamle ekspedisjoner beholder vaktreglene i sitt nåværende rom; nye regler begynner ved neste rom.

Eksterne spillertester og den kortere seksroms-ekspedisjonen gjenstår. Den tekniske leveransen alene oppfyller ikke kvalitetsmålet om at nye spillere kan forklare sine egne valg.


## Nattarbeid 22. september — seksromsekspedisjonen publisert

Fase 4 har nå en spillbar, versjonert første leveranse: seks regisserte rom, rapporter fra rom 2, valgfri redning i dokumentrommet, rapportvalg, Rooks selvstendige valg, Echo og avslutning med faktiske kilder. Tidligere tolvromsrunder bevares, og en separat inngang lar eksisterende spillere prøve den korte runden.

Ekte AI-refleksjon, spillerens bekreftelse/rettelse og neste-rom-plan er også publisert. Tre produksjonsforespørsler i en isolert seksromsrunde fullførte både redning og dokumentmål med korrekt forhåndsberegning/replay. Dette er ikke bevis for optimal AI eller nybegynnerforståelse. Mobilens lange beslutningskolonne og eksterne spillertester gjenstår.

Se LIVING_DUNGEON_NATTARBEID_2026-09-22.md og audit/living-dungeon-2026-09-22/expedition/verification.md for videre prioritering og konkrete kontrollbevis.
