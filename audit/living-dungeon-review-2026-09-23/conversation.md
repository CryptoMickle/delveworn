# Living Dungeon: samtale, minne, tale og AI-grense

Avgrenset kodeaudit 23.09.2026 på arbeidskopiens HEAD `2db9e13` (dokumentasjon etter `10db935`). Baseline: `LIVING_DUNGEON_VIDEREUTVIKLING_2026-09-23.md`. Denne delgjennomgangen endret ingen spillkode, brukte ingen nettleser og gjorde ingen ekte API-kall eller tilgang til brukerlagring. Lokale prober importerte eksisterende TypeScript og brukte syntetiske verdener, Requests og providersvar. En separat ekte AI-reproduksjon utført av hovedauditen er gjengitt under C1 og dokumenteres der. Prioritet P2 nedenfor betyr reell normalfunksjons-/robusthetsfeil eller viktig kvalitetsgap; det er ikke påvist tap av brukerens lagring.

Tale starter allerede parallelt med romsekvensen i `frontend/app/living-dungeon/journey/client.tsx:158–163`. Denne løsningen skal beholdes. Gange og inspeksjon skal fortsatt kunne foregå uten å avbryte opplesning. Det anbefales ingen ny pause etter animasjonen.

Bevisfiler: `conversation-probes.mts` og råutdata `conversation-probes.jsonl` i samme mappe. Kan gjentas fra `frontend` med `node --import tsx ../audit/living-dungeon-review-2026-09-23/conversation-probes.mts`. Siste kjøring fullførte med exit 0. Scriptet har kun mock-provider og lokal syntetisk tilstand.

## Verifiserte funn

### C1 — P2: Tilly mister sitt eget siste råd før neste oppfølgingsspørsmål

**Sted:** `frontend/app/living-dungeon/journey/engine.ts:509–511`, `engine.ts:528`, `frontend/app/living-dungeon/journey/client.tsx:163`, `client.tsx:182`.

`reflect` er den nye, gratis svartypen for spørsmål direkte til Tilly. `resolveLivingSequence` returnerer straks fra `applyEffects` for reflect/remember/forget. Derfor kommer refleksjonen aldri i `world.memories`; den senere linjen som lager et samtaleminne kjøres ikke. Etter handlingen nullstiller klienten samtidig `conversation`. Lagret journal inneholder effekten, men AI-konteksten rekonstrueres som en verden uten teksten. Den neste «Hvorfor?» eller «Gjør det» mangler dermed referenten fra Tillys faktiske svar. NPC-replikker har ikke dette bestemte hullet fordi de går gjennom vanlig samtaletur.

**Lokal reproduksjon:** Lagre syntetisk `reflect("Use the cloak to muffle the bell before you lift it.")`. Send deretter `Why?` til `handleJourney` med en mock som fanger provider-input. Målt: `restoredMemories: []`, `conversation: {selected:null, turns:[]}`, `answerPresentInSecondInput: false`. HTTP 200. Ingen modell måtte misforstå for å påvise at nødvendig kontekst mangler.

**Ekte AI-reproduksjon fra hovedauditen:** Offentlig `/living-dungeon/learn`, regelversjon 4. Spilleren sendte `Tilly, suggest a way to distract Gary using the bell from a distance. Just advise me; do not carry it out yet.` Tilly foreslo en trekkline av tau og bjelle, plassert ved bord/inngang og utløst fra et annet sted. Neste melding var `Yes, do that.` Svaret ble `I don’t know which earlier action you mean; no proposal is recorded here.` Ingen tur gikk. Dette bekrefter faktisk tapt samtaleflyt i tillegg til den isolerte kontekstproben; ordrett forløp dokumenteres av hovedauditen.

**Neste endring:** Skill gratis samtalehistorikk fra turklokken. Bevar spørsmål, Tillys faktiske svar, refererte aktører/gjenstander og om svaret var råd eller et utført forsøk. Det skal ikke endre tid eller fysiske regler.

**Akseptanse:** Etter «Hva anbefaler du?» → et konkret Tilly-råd kan neste «Hvorfor?» forklares og «Gjør det» enten tolkes mot rådet eller avklares ved flere alternativer. Test både tekst og tale, med og uten mellomliggende gange. Selve rådutvekslingen bruker null turer. Historiske lagringer gjenavspilles uendret.

### C2 — P2: «Important events» inneholder uverifiserte replikker og mister viktige hendelser

**Sted:** `frontend/app/living-dungeon/journey/living-world.ts:158–159`, `frontend/app/living-dungeon/journey/engine.ts:255`, `engine.ts:503–504`, `frontend/app/living-dungeon/journey/client.tsx:271`.

Varige `facts` velges med regex over alle tekstlige `changes`. Det omfatter både motorhendelser og NPC-replikker. Ord som `promise`, `report`, `repair` og `remembers` gjør en replikk til en «fact» uten fysisk bevis. Det er ikke et problem at figurer kan lyve; problemet er at deres utsagn legges i samme faktaliste som virkelige hendelser uten type/proveniens. Listen er dessuten kun de siste 60 matchende linjene. Hver vanlig overlevering/flytting med `→` fortrenger et viktig minne.

**Lokale reproduksjoner:**

- `say(milo, "Gary remembers lending you his key.")` i fersk verden gir `facts: ["Turn 1: Milo Wrongturn: “Gary remembers lending you his key.”"]` mens nøkkelen fortsatt ligger hos Gary. Nåværende outcome-guard fanger ikke påstanden.
- Gjennomfør et virkelig nøkkellån og en virkelig Milo-redning. Redningsfaktumet er `Turn 3: Milo Wrongturn: no longer bound.` Flytt så den samme kappen mellom bord/satchel 61 ganger. Både redningsfaktumet og redningsomtalen i siste 20 memories er borte. `facts.length === 60`; første faktum gjelder kappens plassering. Verdensstatus husker fortsatt at Milo er fri, og hele journalen er fortsatt intakt; AI kan ikke lenger forklare selve redningsforløpet fra sin tilgjengelige kontekst.

**Neste endring:** Lag typede motorhendelser med aktør, gjenstand, sted, tidspunkt og resultat. Bevar sentrale milepæler separat fra et begrenset detaljminne. Merk sagt/foreslått/påstått som tale, aldri som bevis for at en handling skjedde. Behold korrekt forskjell mellom spillerpreferanser og verdenstilstand.

**Akseptanse:** Replikker om lån, rapporter eller reparasjon oppretter ikke motorfakta. Etter minst 100 gjentatte småhandlinger kan Tilly fortsatt beskrive hvordan Milo ble frigjort og hva en sentral avtale faktisk førte til. Korreksjon/sletting av en preferanse endrer ikke hendelseshistorien. Bounded kontekst må testes uten å forutsette at alle detaljer beholdes for alltid.

### C3 — P2: Autorisering står utenfor deadline, og avbrudd under autorisering kan likevel starte AI

**Sted:** `frontend/app/living-dungeon/journey/ai.server.ts:87–91`, `ai.server.ts:134`, `frontend/app/living-dungeon/journey/transcription.server.ts:16–25`, `frontend/app/leaderboard/redis-store.ts:105–115`.

Journey starter 18-sekundersfristen og registrerer abort-listener først etter `authorizeLivingDungeonAi`. Transkripsjon starter både body- og providerfrister etter autoriseringen. Redis-fetch har ingen egen signal/deadline. En hengende kvotetjeneste faller dermed utenfor de erklærte tidsbudsjettene. Journey sjekker heller ikke `http.signal.aborted` når listeneren endelig blir installert. Hvis «Stop waiting» skjer under autoriseringen, er abort-hendelsen allerede brukt opp, og en senere tillatelse kan starte en ny betalt forespørsel. Klientens generation-beskyttelse hindrer sent svar i å endre rommet; feilen er manglende kansellering og ressursbruk.

**Lokale reproduksjoner:**

- `authorize: () => new Promise(() => {})` med `timeoutMs:5` er fortsatt pending etter 50 ms i både journey og transcribe. Transcribe hadde også `bodyTimeoutMs:5`.
- Journey-request avbrytes etter 5 ms, authorizer tillater etter 20 ms. Mock-provider blir likevel kalt med `signal.aborted === false`. Handler returnerer `source:"ai"`, HTTP 200, selv om request-signalet allerede er avbrutt.

**Neste endring:** Én frist og ett request-signal skal omfatte body, gjenoppretting der relevant, kvotekontroll, provider og reparasjon. Sjekk allerede-avbrutt signal før ny provideraktivitet. La Redis-kall få egen begrensning innen det samlede budsjettet. `speech.server.ts:27–33,84–88` har allerede et mønster som venter på autorisering under deadline.

**Akseptanse:** En fastlåst kvotetjeneste returnerer en forståelig, retrybar feil innen totalbudsjettet; avbrudd før/under autorisering gjør null provider-kall. Sen autorisering oppretter ikke nytt arbeid. Verifiser tilsvarende for alle tre kanalene. Ingen sen respons utfører eller dublerer en spillhandling.

### C4 — P2: Feil i automatisk opplesning skjules når handlingen allerede er utført

**Sted:** `frontend/app/living-dungeon/journey/client.tsx:158–162`, `frontend/app/living-dungeon/journey/use-tilly-voice.ts:71–72`, `frontend/app/living-dungeon/journey/tilly-bubble.tsx:37,48–79`.

Dette er statisk verifisert, ikke en ny nettleserreproduksjon: `act` lukker taleboblen før parallell opplesning starter. Ved 429/503/avbrutt PCM settes `voice.error`, men alert og «Listen» ligger bare i den åpne grenen av `TillyBubble`. Den lukkede knappen viser ingen feil. En spiller kan derfor høre stillhet/avbrutt tale uten å se hvorfor eller hvor den kan prøves igjen. Eksisterende feilstemme-test i `tests/e2e/journey-voice.spec.ts:225–233` bruker en avklaring, som beholder boblen åpen; den tester ikke denne grenen.

**Neste endring:** En liten tilbakemelding ved Tilly/utfallet med «Lyd avbrutt · hør igjen» etter feilet automatisk opplesning. Behold rommet synlig og behold ferdig handling; ikke åpne en ny bekreftelse og ikke vent med stemmen til animasjonen er ferdig.

**Akseptanse:** Mock 429, 503 og strømbrudd etter et vellykket spoken `ready`-svar. Utfallet vises, feilen er synlig og annonseres også med lukket boble, og retry spiller samme utfall uten nytt journey-kall eller tur. Test desktop, smal mobil og navigasjon til inspeksjon mens lyden feiler.

## Viktige videreutviklingsområder

### C5 — P2 kvalitetsgap: Faktagrunnlaget i NPC-dialogue trenger bredere kontrakt enn engelske regexer

**Sted:** `frontend/app/living-dungeon/journey/dialogue.ts:14–26,57–65`, `frontend/app/living-dungeon/journey/ai.server.ts:114–120`.

Guardene er eksplisitt smale og har nyttige reparasjonsgrenser. De er ikke full semantisk kontroll. Lokale prober i fersk verden godtar alle disse selvmotsigelsene uten passage/outcome-treff: `I already gave you the key.`, `Milo is free, if you were wondering.`, `You may leave, if you wish.` De to siste slipper gjennom fordi ethvert `if` i setningen hopper over hele kontrollen, selv når det ikke betinger den påståtte handlingen. `reflect` kontrolleres ikke av disse `say`-guardene i det hele tatt.

**Retning:** La leverings-/passasje-/redningspåstander knyttes til kontrollerte hendelser eller eksplisitte referanser i kontrakten. Behold fri figurstemme, betingede tilbud, løgn og avslag som egne språklige intensjoner. Ikke forsøk å løse hele naturlig-språkproblemet med stadig flere umerkede regexer. Rydd samtidig opp i overlappende eldre/nye promptregler: eldre tekst sier bare Gary-avtaler og atomiske turer; senere tekst legger til alle NPC-er og stegvis utføring. Skjemaets effect.text-beskrivelse sier «Otherwise empty», mens remember/reflect krever tekst.

**Akseptanse:** Et korpus med parafraser, korte svar, norsk inntekst, betingede tilbud, løgn som replikk, overleveringer og planavbrudd. Replikk må ikke påstå en faktisk fullført gave eller åpen passasje uten samsvarende tilstand. Et gyldig «Hvis du gir meg …» skal ikke feilaktig skape samtykke. Måling av repair-rate og falske avslag, ikke bare antall gyldige JSON-svar.

### C6 — P2 før bredere invitasjon: Samlet kapasitet og gjenoppretting må være konkrete

**Sted:** `frontend/app/living-dungeon/ai-rate-limit.server.ts:6–14,118–126`, `frontend/app/living-dungeon/journey/ai.server.ts:88`, `frontend/app/living-dungeon/journey/use-dictation.ts:41–42`, `frontend/app/living-dungeon/journey/speech.server.ts:86`.

Det finnes allerede separate kvoter for ideer, transkripsjon og tale. Standard globalgrense er 300 ideer/time, 300 transkripsjoner/time og 600 taleforespørsler/time; per adresse 6/6/12 per minutt. Fem samtidige spillere som hver sender én idé per minutt bruker hele 300/time-budsjettet. Dette er et regneeksempel, ikke målt produksjonstrafikk eller begrunnelse for å heve grensen blindt. På delt nett gjelder adressegrensen samlet. Journey svarer med en tekstlig pausebeskjed, uten maskinlesbar retry-tid; tale har heller ingen retry-tid; transkripsjon har en fast 60-sekunders nedtelling for adressegrense og 0 for global kapasitet.

**Retning:** Mål og bestem målgruppen/kostnadsrammen; lasttest syntetiske sesjoner mot isolert kvotestore. Returner samme klare failure-kode og faktisk retry-vindu i alle kanaler. Hold opptak/tekst og vis når et nytt forsøk er meningsfullt. Ikke la media bruke idékvoten, og bevar de eksisterende separate kanalene.

**Akseptanse:** Avtal et eksplisitt antall samtidige aktive testere og idéfrekvens. Dokumenter p95-latens, avvisningsrate og provider-kostnad under den lasten. Skillet mellom adressegrense, delt kapasitet, nettfeil og providerfeil kan måles og vises. Retry påvirker ikke lagret verden og dublerer aldri en handling.

### C7 — P2/P3: Mål tiden spilleren faktisk opplever og komprimer AI-konteksten

**Sted:** `frontend/app/living-dungeon/journey/ai.server.ts:154`, `frontend/app/living-dungeon/journey/engine.ts:503–504`, `frontend/app/living-dungeon/journey/living-world.ts:168–171`, `frontend/app/living-dungeon/journey/use-tilly-voice.ts:33–44`.

Server-Timing måler journey-handleren, men ikke kjeden fra spilleren trykker «send» på et opptak til første forståelige oppleste ord. Baselinens median 3,88 sekunder og p95 6,46 sekunder er servermålinger fra isolerte AI-kall; de beviser ikke god samlet samtaleflyt. `aiContext` sprer dessuten hele `world.living` og legger til `livingRules` som igjen sprer samme data. Noter, facts, debts og functions sendes dermed to ganger. En lokal kontekst på 10 005 tegn etter syntetisk langhistorikk hadde de samme faktalistene i begge feltene.

**Retning:** Instrumenter opptak sendt → transkripsjon klar → tolkning klar → første lyd → lyd ferdig, samt første synlige romrespons. Del opp kalde/varme forespørsler, reparasjon, lagringslengde og device. Send ett eksplisitt, versjonert AI-context-format uten dupliserte state-felt, med relevant samtale og kildebelagte milepæler. Behold parallell tale/animasjon og streaming.

**Akseptanse:** Én syntetisk, repeterbar taleøkt på fysisk iPhone og desktop rapporterer p50/p95 fra send til første lyd, også ved reparasjon og lang journal. Det finnes egne tall for tekst, transkripsjon og opplesning. Kontekstredusering må bevare de samme mekaniske vurderingene og viktige minner i korpuset; tokenstørrelse før/etter dokumenteres.

## Anbefalt rekkefølge

1. C1: samtalekontekst for Tillys egne gratis svar. Dette retter et konkret hull i den løpende samtalen.
2. C2 + C5: skill ekte hendelser fra utsagn, behold milepæler, og bind viktige påstander til motoren.
3. C3 + C4: fullfør avbrudd/timeout og synlig lydgjenoppretting gjennom hele kjeden.
4. C6 + C7: mål fysisk enhet og planlagt testerkapasitet før økt trafikk; optimaliser basert på opplevd ventetid.

Dette er nye problemer/utvidelser oppå den implementerte 20-punktslisten. Det anbefales ikke å bygge gamle leveranser på nytt. C1 har både lokal kontraktreproduksjon og rapportert ekte AI-reproduksjon fra hovedauditen. Det er ikke målt hvor ofte modellen produserer språkvariantene i C5; disse probene påviser valideringsgrenser i dagens kode.
