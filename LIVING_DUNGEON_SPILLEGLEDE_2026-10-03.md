# Living Dungeon – vurdering av spilleglede og forslag til endringer

Dato: 3. oktober 2026. Status: vurdering og utviklingsforslag, ikke implementert eller en automatisk utvidelse av den vedtatte planen. Grunnlag: lokal kode ved `ab57b61`, siste dokumenterte spillversjon `ebc3add`, nettleserinspeksjon av en separat ny lokal reise og de tidligere innfangede AB-forsøkene.

**Hovedvurdering:** Spillet lar spilleren gjøre stadig flere ting, men gir for få sterke grunner til å velge mellom dem. Friheten er viktig; vi trenger situasjoner der den får betydning. Flere rom, penere gjenstander og flere godkjente handlinger løser ikke alene problemet brukeren beskriver.

Spillerens kreativitet skal forbli sentral. Målet er at spilleren oppdager et problem, finner på en egen løsning, ser at verden endres og får lyst til å reagere på det som følger. Akkurat nå er forbindelsen mellom disse leddene for svak. Dette er en designvurdering, ikke en måling av hva alle spillere liker.

## Hva gjennomgangen dekker

Gjennomgangen omfatter reglene for samtale, vennskap, mistanke, kamp, materialer, rapporter, følgesvenner og avslutninger, samt klientens venting, animasjoner og oppsummering av utfall. Første rom, Garys inspeksjon, reisevelgeren og starten på den nyeste reisen er undersøkt i nettleseren på et separat lokalt opphav. Senere rom er vurdert fra kildekode og tidligere opptak; denne gjennomgangen er ikke en ny, full menneskelig gjennomspilling.

Ingen betalte AI- eller talekall er gjort. Ingen produksjons-, øvings- eller historiske brukerlagringer er åpnet eller endret. Ingen spillkode er endret eller publisert.

ABs tekniske gjennomspilling beviser kontinuitet og materialbevaring. Den beviser ikke spilleglede eller balanse: de første 26 turene er forberedt med motorforslag, de seks virkelige AI-forespørslene kommer i de senere maskinrommene, og kastene er kontrollert til å lykkes. Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og førstegangsspillere er fortsatt utestet i denne vurderingen.

## Prioriterte funn

### 1. Verden reagerer, men tar for sjelden initiativ

**Verifisert:** Vanlige feil koster ofte en tur og øker mistanken. Vellykket venting eller vanlig samtale senker mistanken utenfor kamp. Et mislykket forsøk utenfor kamp gir også en åpning for neste forsøk. Nye Living-reiser har ingen samlet turgrense. Kamp, brann, tyveri og rapporter har særskilte, faktiske konsekvenser; verden er ikke konsekvensfri. [Kilde 1]

**Designhypotese:** Spilleren møter ofte en ventende oppgave som kan forsøkes på nytt, fremfor en situasjon som utvikler seg. Gary, Kevin og de senere vaktene trenger tydeligere egne hensikter.

**Forslag:** Gi én eksisterende person en synlig agenda med noen få forståelige tilstander. Gary kan forsøke å sikre nøkkelen eller stenge en åpnet port når han oppdager noe mistenkelig. Spilleren ser hva han forbereder og kan avlede ham, forklare seg eller gripe inn på en annen måte. Første prøve holder agendaen i Watch Room. Fangeoverføring mellom rom er en mulig senere utvidelse som også ville kreve regler for transport og fortsatt redning. Hvert kreativt feilforsøk skal ikke automatisk fremskynde en obligatorisk straff.

Utviklingen skal følge handlinger som faktisk bruker verdens tid. Lesing, inspeksjon, fri tenketid og venting på AI skal ikke straffes. En verdenshendelse bør varsles gjennom det personen gjør. En permanent sanntidsnedtelling anbefales ikke.

### 2. Forskjellige fremgangsmåter gir for like fordeler

**Verifisert:** Vennlig, distrahert og bundet tilfredsstiller samme sentrale samtykkesjekk i flere handlinger. Garys tillatelse kan dekke både nøkkelbruk, redning og passasje. Generelt vennskap har ingen universell regel som krever en kostbar innrømmelse. AI-instruksjonene kan likevel kreve en troverdig grunn, og flere lokale regler har egne krav. Materialene er endelige, men mange rom inneholder delene som trengs til en lokal løsning. [Kilde 2]

**Designhypotese:** En vellykket sosial tilnærming kan løse mye på én gang, mens en egen konstruksjon tar flere handlinger uten en tilsvarende særskilt gevinst. Da blir kreativitet noe spilleren må velge for underholdningens skyld.

**Forslag:** Lag én konflikt der to konkrete, ønskelige utfall konkurrerer om en gjenstand eller en avtale. Eksempelvis trenger Kevin en del som spilleren også kan bruke til å sikre en rømningsvei. Han skal kunne godta et fungerende alternativ. En oppfinnsom løsning som oppnår begge deler er en fortjent seier og skal ikke avvises for å bevare et planlagt dilemma.

Vennskap bør gi konkret samarbeid med en person som fortsatt har egne interesser. Det skal ikke automatisk være universell adgang, eiendomsoverføring eller lydighet. Dette er et forslag til en ny versjon; gamle avtaler og lagringer skal ikke svekkes i ettertid.

### 3. Milo er nyttig før han blir noen man bryr seg om

**Verifisert:** Milo kan følge, vente, holde og hente, og har en etablert kartografidentitet. Åpningen gir umiddelbart oppgaven «Free Milo and find a way past Gary». De senere personenes motiver handler mye om passasje, kontroll, vedlikehold og tilbakelevering. Thuds ønske om frihet er en tydeligere personlig konflikt. [Kilde 3]

**Designhypotese:** Redning fungerer som oppgave før spilleren har erfart en relasjon. Å gi figurene mer bakgrunnstekst alene vil neppe endre dette.

**Forslag:** La Milo gjøre noe for spilleren i åpningen, vise én egen interesse og bidra synlig til en løsning kort tid etterpå. Han kan forsøke å bløffe Gary til å tro at spilleren er en inspektør. Spilleren kan spille med, avvise løgnen eller ignorere den.

Plant også ett konkret spørsmål før Echo som gjør reisen nedenfor interessant. Eksempel: et merke på Milos kart viser en passasje Kevin mener aldri kan ha vært åpen. Det må senere finnes noe spilleren faktisk kan undersøke der. Å dra hjem skal fortsatt være en fullverdig avslutning.

Tilly bør reagere kort på hva spillerens idé faktisk forandret. Det krever ikke mer tale hver tur eller en ekstra AI-forespørsel per handling. Hun bør ha synspunkter og kunne være usikker, uten å overta problemløsingen eller finne på virkninger.

### 4. Venting og kvitteringer svekker følelsen av å lykkes

**Verifisert:** Seks tidligere innfangede AI-forespørsler tok 6,7–16,3 sekunder, gjennomsnitt 10,5, inkludert forbindelsen. Gratis lokal gjenspilling av de samme forslagene gir 9,82–13,84 sekunder programmert avspilling for de tre første, mest sammensatte forsøkene. Forespørsel og normal avspilling summerer seg der til omtrent 24–26 sekunder. Dette er en beregning fra opptak og avspillingsplan, ikke målt menneskelig ventetid i nettleseren. Spilleren har allerede 2× og hopp over. [Kilde 4]

Køen venter til avspillingen er ferdig. Hele forslaget er allerede avgjort og lagret når animasjonene begynner. «Pause» stanser visningen, ikke den gjennomførte verdenshandlingen. Det er viktig å skille raskere avspilling fra en eventuell senere ombygging til avbrytbare delhandlinger.

**Påvist presentasjonsfeil:** I det innfangede pumpeforsøket utelater det korte utfallet at heisen faktisk har fått strøm. Det viser et tidligere mellomstadium som en fremtidig mulighet. For «Cinder paw» tar materialinnsamling plass fra forklaringen på hvorfor den nye gjenstanden er nyttig. [Kilde 5]

**Forslag:** Vis først hva som nå er sant, deretter den viktigste kostnaden eller nye muligheten. Eksempel: «The lift has water power. Your cord is holding the sluice open; it stays here.» Behold full kronologi i journalen og riktig rekkefølge på replikkene. Ikke gjeninnfør den tidligere talerekkefølgefeilen.

Gruppér rutineinnsamling og korte tilnærminger i avspillingen. Behold synlig kontakt mellom figur og gjenstand, og bruk mer tid på et overraskende svar, et tap eller en faktisk endring i rommet. Undersøk også kostnaden ved serverens historikkgjenspilling før modellvalg endres.

### 5. Oppdagelser blir forklart som oppskrifter

**Verifisert:** Flere senere rom bygger hovedteksten direkte fra gjenstandsbeskrivelser. Slusen forklarer kile, line og Milos hjelp. Heart forklarer hvilke adgangsmidler og verktøy som fungerer. [Kilde 6]

**Designhypotese:** Når hovedpresentasjonen forklarer både problem og løsninger, reduseres oppdagelsesgleden. Samtidig trenger spillerne forståelige regler; å skjule nødvendig informasjon vil gjøre friheten mer vilkårlig.

**Forslag:** Vis situasjonen og observerbare egenskaper først. La mer detaljerte forklaringer finnes ved inspeksjon og spørsmål. En ventil som slår tilbake når Milo slipper den, lærer spilleren mer gjennom handling enn en liste over tre riktige oppskrifter. Tilly skal svare ærlig når spilleren ber om hjelp.

### 6. Store konsekvenser trenger større utslag i verden

**Verifisert:** Witness-rapporter leveres faktisk, og Echo endrer mekaniske fordeler eller sannsynligheter etter rapporterte metoder. Dette er reell tilpasning. Hearts nødmanifold åpner også faktiske ruter. Derimot brukes stanset governor hovedsakelig til egen tilstand, beskrivelse, AI-kontekst, grafikk og epilog; det endrer ikke dagens beregning av heiskraft eller kjøling. [Kilde 7]

**Designhypotese:** Spilleren opplever ikke nødvendigvis «dungeonens fremtid» gjennom en statuslinje. Effekten må kunne sees og brukes.

**Forslag:** Begynn med én fysisk motforanstaltning hos Echo etter én rapporttype. Et faktisk vått vern mot ild kan beskytte ham, men også flyttes, stjeles eller utnyttes på en ny måte. AI-en skal tolke spillerens idé opp mot dette materialet; ingen usynlig immunitet eller oppdiktet forhåndskunnskap.

Etter at åpningen fungerer, bind ett Heart-valg til én kjent person og ett eksisterende system. Varsle følgene før valget. En kreativ ombygging skal kunne bevare noe som ellers går tapt. Ikke lov at hele dungeonens økologi simuleres.

### 7. Kamp og gjenspilling trenger ulike situasjoner

**Verifisert:** Kampen har forsvar, avvæpning, retrett, improviserte våpen og brann. Motstanderne varierer i stor grad i helse og skade. Avvæpning reduserer gjengjeldelse til én skade; en båret barriere kan absorbere den, med unntak for enkelte Echo-mottiltak. Nye reiser begynner med samme håndskrevne forutsetninger. [Kilde 8]

**Forslag:** Test ett tydelig varslet fiendetrekk som endrer hva spilleren bør gjøre: Gary forsøker for eksempel å blokkere porten eller sikre nøkkelen. Trekket må kunne påvirkes med både samtale, plassering, gjenstander og kamp. Bare høyere helse og skade vil først og fremst forlenge kjente sekvenser.

Varier senere et lite antall vesentlige startforhold, som hvem som har nøkkelen eller hvorfor Gary er redd. Ikke generer en endeløs mengde tilfeldig kaos. Spilleren må kunne lære regler og forstå hvorfor en tidligere løsning virker annerledes.

## Anbefalt avgrenset utviklingsløp

| Leveranse | Konkret omfang | Kontroll før vi går videre |
| --- | --- | --- |
| A. Tydelig og rask tilbakemelding | Rett de to dokumenterte kortutfallene, gruppér rutineanimasjoner, behold samtaleorden og full journal. | Opptatte forslag viser riktig sluttilstand og viktig materialkostnad. Samme lagring og motorutfall. Mål faktisk responssløyfe i nettleseren. |
| B0. Grunnprøve av dagens åpning | Observer nye spillere før de foreslåtte designendringene. Bruk dagens versjon med eventuelle A-rettinger dokumentert. | Finn hvor de mister hensikten, venter eller leter etter en oppskrift. Ikke forklar løsningen under prøven. |
| B. En mer engasjerende åpning | Ny separat variant av Watch Room og overgangen til Kevin: Milo tar initiativ, Gary har én lokal agenda og spilleren møter én konkret avveining. Plant en ledetråd uten å bygge videre rom ennå. | Flere vesentlig forskjellige løsninger, inkludert en uforutsett kreativ løsning, når videre. Prøv denne varianten med mennesker før C. Ingen tvungen replikk, ingen straff for tenketid. |
| C. Ett synlig svar fra dungeon | Dersom B gir grunn til å gå videre, knytt én eksisterende Witness-rapport til et faktisk mottiltak hos Echo. | Mottiltaket oppstår bare ved levert rapport, kan undersøkes og utnyttes; stoppet rapport gir det ikke. |
| D. Samlet vurdering | Bruk fem førstegangsspillere og noen erfarne spillere fordelt over prøvene, uten utviklerhjelp. 10–15 minutter er et designmål for den korte prøven, ikke etablert spilletid. | Registrer egne initiativ, forståtte konsekvenser, ombestemmelse, venting og om de selv ønsker å fortsette. |

Først deretter prioriteres større Heart-konsekvenser, flere fiendetrekk og variasjon mellom reiser. Ikke bygg nye rom som del av denne prøven. Gamle reiser beholder reglene sine; ny verdenslogikk trenger egen versjon og kontrollert gjenspilling. Raskere presentasjon kan behandles separat når utfallet forblir identisk.

**Et mulig første minutt, som forslag til engelsk spilltekst:** Milo ser deg og sier: “The inspector. Finally. Please look disappointed.” Gary retter seg opp, holder på nøkkelen og prøver å finne ut om det er sant. Rommet gir nå en situasjon å handle i. Spilleren velger selv om dette skal bli bløff, forhandling, distraksjon, kamp eller noe vi ikke har tenkt på.

## Hva som avgjør om endringene lykkes

Etter prøven spør vi hva spilleren ville oppnå, hva som stod på spill, hva deres egen idé forandret og hva de vil prøve neste gang. Vi registrerer når de slutter å eksperimentere, hvor de leter etter neste handling, og om tiden går til interessant tenking eller systemventing. «Kom gjennom uten feil» er utilstrekkelig.

Fem personer gir kvalitative funn, ikke sikre prosenter eller bevis på markedsappell. Sammenlign både nye og erfarne spillere; erfaring med første variant kan påvirke resultatet i neste. Behold gjerne noen som bare prøver én variant. Bruk ikke påtvunget spilletid som mål på interesse.

Unngå universell nedtelling, vilkårlige overraskelser, obligatorisk kamp, skjulte kostnader og manus som avviser smarte løsninger. Spenningen må komme av forståelige situasjoner med noe spilleren vil oppnå.

## Sekundær friksjon i inngangen

På kontrollert desktoputsnitt på 1265 × 712 piksler fyller tittel, introduksjon, fremdrift og gjentatt måltekst mesteparten av første skjerm; rommet begynner først nær bunnen. Den nye reisen arver samme åpning. Det er verdt å prøve en mer kompakt inngang med rommet og situasjonen først.

Reisevelgeren viser flere utviklingsgenerasjoner som ulike tilbud. På en tom lokal lagring heter lenken til den nyeste reisen «Start or continue from the Old Lift», men åpner Watch Room. Samle nye spillere rundt én tydelig hovedreise og legg historiske lagringer under «Earlier journeys». Bevar data og gjenopptakelse; rydding i inngangen krever ingen sletting eller tvungen flytting av lagringer.

Dette er forståelighetsarbeid, ikke i seg selv løsningen på manglende spenning.

## Kildegrunnlag

Henvisningene gjelder kildekoden og dokumentasjonen ved gjennomgangen. De dokumenterer oppførsel og testbegrensninger; anbefalt opplevelse må prøves med mennesker.

1. [Mistanke og åpninger](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/living-world.ts:160), [feilutfall og sjanser](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/engine.ts:421), [levende turgrenser](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/engine.ts:720).
2. [Samtykke og Gary](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/engine.ts:252), [vennskap](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/engine.ts:379), [lokale deler](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/side-trip.ts:46), [smias deler](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/heart-rooms.ts:23).
3. [Rom og åpning](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/rooms.ts:5), [personenes interesser](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/npc-motives.ts:20), [Milo som følgesvenn](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/milo-company.ts:34).
4. [Innfangede svar og tidsmålinger](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/tests/fixtures/creative-materials-live.json), [lagring før avspilling](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/client.tsx:225), [køen venter](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/client.tsx:376), [hendelsesvarighet](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/room-events.ts:105).
5. [Kort synlig utfall](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/outcome-summary.ts:37), [prioritering og tekstgrense](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/voice-copy.ts:29).
6. [Romtekst bygget fra beskrivelser](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/chapter-description.ts:48).
7. [Rapportlevering](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/report-delivery.ts:15), [Echo-tilpasning](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/engine.ts:403), [Heart](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/heart-rules.ts:67), [vannkraft og heis](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/deep-rules.ts:18), [epilog](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/ending.ts:30).
8. [Kamp og gjengjeldelse](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/combat.ts:74), [ny start](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/side-trip.ts:17).
9. [Siste leveransestatus og begrensninger](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/LIVING_DUNGEON_VEIEN_VIDERE_2026-09-29.md:556), [forberedelsen før de seks virkelige AI-forsøkene](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/tests/fixtures/creative-journey.ts:7).
10. [Reisevelger](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journeys/choices.tsx:16), [visuelt kontrollert lokal åpning](/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/audit/living-dungeon-engagement-2026-10-03/opening.jpg).
