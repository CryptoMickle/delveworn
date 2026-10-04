# Arbeidsplan for bedre flyt og handlefrihet i Living Dungeon

Dato: 4. oktober 2026. Status: planlagt. Ingen av arbeidspakkene nedenfor er startet eller publisert som del av denne planleveransen.

Denne planen skal rette de konkrete innlevelsesbruddene fra [den siste spillerprøven](audit/living-dungeon-engagement-retest-2026-10-04/RESULTAT.md): den ubegripelige Gary-feilen, det manglende svaret, sverdet som ikke kan tilbys som sikkerhet, motstridende resultattekst og et grensesnitt som trekker oppmerksomheten bort fra rommet. Deretter skal én avgrenset endring i spillrytmen prøves. **Spillerens kreativitet skal forbli sentral.**

Arbeidet bygger på publisert spillkode `be77200` og dokumentert spillerprøve ved `89ba6a5`. Hovedplanen er [Arbeidsplan for en spennende og gripende Living Dungeon](LIVING_DUNGEON_HELHETLIG_ARBEIDSPLAN_2026-10-04.md). Denne planen styrer de nye rettingene; tidligere ferdige pakker skal ikke gjøres om til nye oppgaver.

## Mål og avgrensning

Spilleren skal kunne forstå hva som skjedde, beholde hensikten sin gjennom et avbrudd og forsøke rimelige handlinger med det som faktisk finnes i rommet. Et mislykket forsøk kan være et godt spilløyeblikk når årsak og konsekvens er forståelige. Et godt fredelig valg kan løse et rom raskt.

Milo–Thud-tråden, det praktiske arkivsporet og Kevins gave etter reparasjon og tilbakelevering skal videreføres. Disse ga en faktisk sammenhengende følge av egne valg i prøven. Vi skal bevare muligheten til å omgå situasjoner, ombestemme seg og avslutte reisen tidlig.

All ny spillertekst, dialog og spilltest skal være på engelsk. Modeller, Marin-oppsett og kvoter beholdes. Alle produksjons-, øvings-, sidegren- og historiske lagringer bevares. Nye mekaniske regler skal ha en eksplisitt grense for historisk avspilling. Ingen ny romserie, våpenkatalog, økonomi eller tvungen kamp inngår.

Prøven dekket kampanjen fra Watch Room til Chairman, med gjenbesøk hos Kevin. Den dokumenterer ikke senere redning, avslutning, standardreisens opplevelse eller menneskelig oppslukthet. De ukjente årsakene bak det opprinnelige osteforsøket og svaravbruddet skal fortsatt merkes som ukjente inntil bevis foreligger.

## Arbeidsrekkefølge

| Pakke | Prioritet | Konkret leveranse | Avhengighet | Status |
| --- | --- | --- | --- | --- |
| FL01 | Først | Etterprøvbar forhandling og trygg fortsettelse etter svaravbrudd | Eksisterende prøvebevis | Ikke startet |
| FL02 | Først | Forståelig forklaring når et delsteg feiler | FL01s spor av utførelsen | Ikke startet |
| FL03 | Først | Sluttstatus, replikk, rom og opplesning stemmer overens | FL01 og FL02 | Ikke startet |
| FL04 | Deretter | Overlevering og pant av spillerens faktiske sverd | Stabil avtale- og resultatbehandling | Ikke startet |
| FL05 | Deretter | Mer plass til rommet og kortere vei til neste handling | FL02 og FL03 | Ikke startet |
| FL06 | Deretter | Én testbar variasjon i rytmen ved Kevins ferdig reparerte rampe | FL01–FL05 | Ikke startet |
| FL07 | Før utgivelse | Sammenhengende teknisk kontroll og kontrollert publisering | FL01–FL05; separat vurdering av FL06 | Ikke startet |
| FL08 | Etter teknisk kontroll | Menneskelig vurdering av innlevelse og fysisk utstyr | Stabil testversjon og faktiske deltakere | Uutført |

FL04 og FL05 kan utvikles parallelt etter at kontrakten for faktisk utførelse og sluttresultat er avklart. FL06 er en designhypotese med egen utprøving; ferdige feilrettinger skal kunne publiseres før den er vurdert av mennesker.

## FL01 Pålitelig forhandling og fortsettelse

**Problemet:** Gary ga vilkår. Aksepten feilet ved et ledd som omfattet ost. Neste spørsmål ga «No reply this time». UI-bevisene inneholder ikke det opprinnelige forslaget, kastet eller den tekniske feilkoden.

**Arbeid:**

1. Lag merkede syntetiske forløp fra de registrerte formuleringene: vilkår → aksept/betaling → nøkkellån → frigivelse → tilbakelevering. En rekonstruert prøve skal aldri omtales som den opprinnelige lagringen eller det opprinnelige kastet.
2. Bruk eksisterende `AttemptRecord` til å skille fullført, mislykket, blokkert og ikke forsøkt. Registrer aktør, samtykke før delsteget, risiko, terskel, faktisk kast og tilstandsendring i egne kontrollerte prøver.
3. Undersøk hvordan første delsteg i `resolveLivingSequence` arver forslagets risiko og avtaler. En mislykket forhandling kan legitimt stoppe betalingen; en allerede akseptert og gyldig overføring skal ikke utløse en ny vilkårlig forhandling. Et muntlig betinget tilbud er samtidig ikke automatisk samtykke til alle senere handlinger.
4. Gjenbruk API-ens eksisterende `failureCode`, `validationIssues`, `providerFailure`, `requestId` og `Server-Timing`. Gjør feilkategori, antall providerforsøk og tidssegmenter tilgjengelige for kontroll av syntetiske prøver. Ikke opprett et parallelt feilsystem eller logg nøkler, fullstendige produksjonslagringer eller spillernes rådialog som standard.
5. Bevar spillerens ord, valgt person, samtalekontekst og tilknytning til gjeldende rom/lagring ved teknisk feil. «Try again» skal fortsette samme hensikt. En godkjent forespørsel skal kunne utføres høyst én gang.
6. Behold eksisterende grenser for timeout og reparasjon av AI-svar. Rett påvist årsak og gjør feilmeldingen nyttig. Ingen blind ekstra retry, endret modell eller automatisk alternativ handling skal skjule problemet.

**Ferdig når:** Betinget tilbud, nytt forhandlingsforsøk og allerede gitt samtykke kan skilles i tester. Feil etter et fullført delsteg gjentar ikke det delsteget. 429, tidsavbrudd, ugyldig JSON/skjema og stopp under venting bevarer hensikten uten ekstra tur eller gjenstandsflytting. Forsinkede svar etter stopp, ny hensikt, romskifte, reload eller lagringsbytte kan ikke utføres. Historiske resultater er like; eventuell endret risikosemantikk gjelder først fra et eksplisitt nytt merke.

En gjenskapt og rettet feil kan lukkes. Hvis den opprinnelige årsaken ikke lar seg fastslå, skal leveransen si det og dokumentere hva som faktisk er forbedret og testet.

**Arbeidsområder:** `engine.ts`, `attempt-memory.ts`, `ai.server.ts`, `client.tsx`, `request-deadline.ts`, eksisterende kø- og lagringskontroll. Utvid blant annet `journey-provider-failure`, `journey-idea-retry` og sekvenstestene.

## FL02 Konkrete nederlag

**Problemet:** «The plan was interrupted» forklarer for lite. Full journal navnga osten, men den umiddelbare visningen fortalte ikke hvilket ledd som stoppet.

**Arbeid:** Bygg forklaringen fra den faktiske utførelsen, med denne prioriteten: hvilket ledd stoppet; hva ble gjennomført før det; hvor er de berørte personene/gjenstandene nå; hvilke senere ledd ble ikke forsøkt; hva var den støttede årsaken. Korttekst, romvisning, journal og opplesning skal bruke samme grunnlag.

En observérbar reaksjon kan beskrives når den finnes i motorens hendelser. Et rent mislykket risikokast skal omtales ærlig. Presise kast og terskler kan ligge under detaljer. AI skal ikke dikte opp at Gary ombestemte seg, krevde mer ost eller avviste en gave for å forklare et tomt feilsvar.

**Akseptansekriterier:**

- Forhandling feiler før betaling: maten beholdes, nøkkel og lenke er uendret, og faktisk tur/mistanke vises.
- Betaling fullføres, senere ledd blokkeres: betalingen står ved lag; ingen oppdiktet refusjon eller frigivelse.
- Materialer samles inn, byggingen feiler: spilleren får vite hvilke materialer som fortsatt bæres og hva som ikke ble bygd.
- «Why did that fail?» tar utgangspunkt i samme registrerte hendelse og finner ikke på en ny årsak.
- Det vesentlige nederlaget er forståelig uten å åpne hele journalen; opplesningen mister ikke avslaget eller forskjellen mellom delvis og fullført resultat.

**Arbeidsområder:** `attempt-memory.ts`, `outcome-lines.ts`, `outcome-summary.ts`, `journal-memory.ts`, `voice-copy.ts` og visningen i `client.tsx`.

## FL03 Ett sammenhengende resultat

**Problemet:** Miss Morgue åpnet porten mens replikken fortsatt uttrykte et uavklart behov for å bli overbevist. Kevin-kvitteringen beskrev plankene som både i sekken og del av den ferdige rampen.

**Arbeid:** Utvid eksisterende `finalOutcomeFacts` og den begrensede dialogkontrollen mot kontrollert sluttverden. Hovedresultatet skal vise endelig situasjon. Mellomliggende flyttinger blir stående i den kronologiske loggen. Historiske sitater skal ikke omskrives bakover i tid.

Skill mellom en enkelt tillatt operasjon, faktisk samarbeid, fortsatt mistillit og en port som åpnet seg, men ble lukket igjen. En karakter kan slippe spilleren gjennom og fortsatt være skeptisk; replikken må da formidle begge deler. Unngå en ordliste som gjør enhver skeptisk formulering ulovlig.

**Ferdig når:**

- Lån → bygging → tilbakelevering gir ett korrekt kortresultat: ferdig rampe, materialets endelige plass og hammerens endelige innehaver.
- Portåpning fulgt av automatisk lukking ender med samme lukkede port i scene, kortresultat og ny replikk.
- Et ledd som aldri ble utført får ingen suksessreplikk. Vennlighet, tillatelse, gave og rapport kan ikke oppstå bare i teksten.
- Viktig NPC-svar og forbehold beholdes i riktig rekkefølge, også når full dialog er for lang for kort opplesning.
- Formidlingen krever ikke en ekstra fri AI-generering etter at handlingen er utført. Reparasjon av ny dialog holder seg innen eksisterende grense og kan ikke endre spillerens handlinger.

**Arbeidsområder:** `outcome-facts.ts`, `outcome-summary.ts`, `dialogue.ts`, `ai.server.ts`, `campaign-rules.ts`, `voice-copy.ts` og eksisterende romavspilling.

## FL04 Sverdet som eiendel og sikkerhet

**Problemet:** Sverdet er fysisk synlig og kan brukes i kamp, men dagens modell tillater ikke at det overleveres. Denne pakken må løse den faktiske begrensningen før AI får instruksjon om å støtte tilbudet.

**Leveranse:** Én identitet for spillerens eksisterende sverd, med separat eierskap og fysisk besittelse. Sverdet kan holdes av spilleren, ligge i rommet eller være hos en NPC. En gave, betaling og midlertidig oppbevaring som sikkerhet må ha ulike konsekvenser.

**Gjennomføring:**

1. Velg en replay-sikker grense før implementering. Fravær av ny tilstand skal bety nøyaktig den gamle utrustningen. Bruk eksplisitt ny hendelse/effekt eller et versjonert oppgraderingspunkt; lasting alene skal aldri opprette et ekstra sverd eller endre historiske avtrykk. Bevar originaler dersom oppgradering krever en fortsettelseskopi.
2. Innfør atomisk avtale om sverd som sikkerhet for avtalt passasje. Bruk mønsteret fra `gate-toll.ts`, men et eget avtalespor; permanent gavebetaling skal ikke gjenbrukes som pant. Overlevering og faktisk åpning må lykkes sammen. Avslag eller feil skal ikke ta sverdet og samtidig la motytelsen utebli.
3. Støtt først to presise avtaler: «hold my sword while I go below; return it when I come back» og det faktisk forsøkte «return with Thud and collect it». Den siste betingelsen brukes bare når spilleren tilbyr den. Tillatelse for avtalt utreise og retur registreres uttrykkelig; permanent vennskap følger ikke automatisk. Ingen skjult tidsfrist eller automatisk konfiskering innføres.
4. Gjør tapet reelt: sverdangrep, sverdparering, trekk/sliring og bruk av sverdet mot lenker er utilgjengelig når spilleren ikke faktisk bærer sverdet, også når det ligger på gulvet eller i et annet rom. Det må først hentes gjennom en faktisk handling. Improviserte våpen og retrett skal fortsatt virke. Et UI-valg må ikke love sverdblokkering når spilleren mangler sverdet.
5. Gjennomfør gjenerverv: oppfylt stående avtale gir tilbake det samme sverdet én gang, uten en ny tilfeldig forhandling. Uoppfylt vilkår eller faktisk pågående konflikt forklares. Dersom innehaveren er slått ut eller ikke lenger kan holde gjenstanden, må sverdets sted og eier fortsatt være eksplisitt, slik at det ikke forsvinner i en uløselig avtale.
6. Vis kontakthold og riktig aktør i overleveringen. Spillerhånden og figurgrafikken skal faktisk være uten sverd når det er levert fra seg; en figur som bare har sliret det er ikke tilstrekkelig. NPC-inspeksjon, inventar, HUD, journal og opplesning skal være enige om hvem som har det. Bruk eksisterende Delveworn-grafikk der den passer, og lag en stilriktig variant hvis nødvendig.

**Akseptansekriterier:** Den originale engelske forespørselen kan bli en konkret forhandling; Chairman kan godta eller avslå. Ved aksept beholdes hammeren og spilleren eier fortsatt ett sverd som Chairman faktisk holder. Etter ferd nedenfor og oppfylt returvilkår kan det hentes tilbake. «Return with Thud» krever at Thud faktisk er med ved terskelen; fjernstatus «freed» eller en replikk er ikke tilstrekkelig. Test også returavtalen uten Thud-krav. Reload, dobbeltinnsending, kø, avbrudd og sidegren gir ingen kopi eller dobbel retur. Gave kan ikke innløses som eget pant, og andres lånte ting kan ikke gis bort som egen sikkerhet. Historiske kamp-, slire-, lenke- og betalingsforløp beholder sine resultater.

**Arbeidsområder:** `sword-stance.ts`, `unshackle.ts`, `combat.ts`, `item-agreements.ts`, `gate-toll.ts`, lagrings-/replay-regler, `interaction-staging.ts`, `scene.tsx`, figurvisning, `client.tsx` og journalen. Dette er en avgrenset sverdleveranse; et generelt nytt utstyrssystem er ikke nødvendig.

## FL05 Rommet og neste valg i sentrum

**Problemet:** Overskrift, innramming, inspeksjonskort og gjentatt regeltekst konkurrerer med rommet. Detaljene ble åpnet manuelt i prøven og ble stående åpne; det skal tas hensyn til i sammenligningen.

**Arbeid:** Stram inn førsteskjermens toppområde. Hold spiller, Milo, relevant romhendelse og primær handlingskontroll tilgjengelige på det kontrollerte desktop-formatet. Vis kortresultatet én gang på den aktive hovedflaten. Gi inspeksjon og kilde-lesing tydelig vei tilbake til rommet uten tap av tekstutkast eller valgt person.

Arkivfunnet skal være en lesbar, datert oppføring. Bevar kunnskapsgrensen med én kort presisering; teksten skal ikke love nåværende fjernkunnskap. Detaljvalg som spilleren har gjort skal ikke tvangslukkes for å få et penere skjermbilde. Mobil beholder tilgjengelig handlingsknapp og tydelig resultat uten at et panel åpnes automatisk over rommet.

**Ferdig når:**

- Første handling og de relevante figurene er synlige i desktop-kontrollen på 1265 × 714; større desktop kontrolleres også.
- På små mobilprofiler er neste handling og et meningsfullt resultat tilgjengelige uten å måtte bla gjennom inventar eller gammel journal. Langt svar kan åpnes/leses i sin helhet.
- Åpne/lukke inspeksjon, lese kilde og skrive videre bevarer tekst, fokus og referanse. Ingen utilsiktet ny innsending.
- Med detaljer sammenfoldet er avslag og delvis nederlag fortsatt synlig. Med detaljer åpne er hele historikken lesbar uten at knapper havner utenfor tilgjengelig område.
- Tastatur, fokus, redusert bevegelse og tekstmodus kontrolleres automatisk der det er mulig. Fysisk iPhone, faktisk tastatur/mikrofon og VoiceOver får egne manuelle resultater.

**Arbeidsområder:** `client.tsx`, `journey.module.css`, kilde-/inspeksjonsvisning og de eksisterende testene for første handling, sammensatte resultater og mobilpaneler.

## FL06 Én avgrenset prøve av bedre spillrytme

**Hypotese:** Ruten kan føles mindre som en serie passasjer hvis en av overgangene blir et konkret valg om det spilleren verdsetter. Den siste prøven viste allerede en slik mulighet ved Kevins hammer. Dette er ikke dokumentasjon på at høyere vanskelighet, kamp eller tidspress trengs.

**Prototype:** Bruk kun overgangen etter at Kevins rampe faktisk er reparert. Når det er relevant for spillerens handlinger, skal Kevin kort forholde seg til det gjenstående lånet og Milo til den veien spilleren har valgt. Gjør det lett å gjennomføre egen hensikt: returnere hammeren nå, forhandle om å ta den med eller gå videre med den faktiske forpliktelsen. Bruk dagens eierskap og løfter; ingen gratis gave uten grunnlag. Å reparere for Kevin skal fortsatt ha verdi selv om spilleren bare vil hjem.

Prototypen skal synliggjøre den eksisterende avveiningen uten en ny obligatorisk meny, en ekstra låst port eller en påtvunget Thud-oppgave. Spilleren kan svare fritt, la saken ligge eller gå videre. En senere arkivopplysning skal fortsatt kunne endre planen og begrunne et gjenbesøk.

**Ferdig som prototype når:** Den reagerer bare på faktisk reparasjon, lånestatus og spillerens uttrykte hensikt, viser ingen kunnskap som ikke er oppnådd, blokkerer ingen eksisterende lovlig rute og legger ikke til en ekstra obligatorisk handling. Reaksjonen utløses én gang per faktisk relevant overgang og gjentas ikke ved reload eller hver etterfølgende handling. Én prototype på ett sted er omfanget. En planlagt teknisk variant holdes tydelig adskilt fra uendrede historiske reiser.

**Vurdering:** Sammenlign med dagens overgang under FL08. Behold varianten bare hvis spillere forstår situasjonen og får en egen grunn til å velge. Hvis den hovedsakelig tilfører tekst, tvungen skyldfølelse eller klikk, skal den forenkles eller tas ut etter én avgrenset revisjon. Nye rom er ikke en reserveplan for manglende effekt.

## FL07 Sammenhengende kontroll og publisering

Bruk egne syntetiske lagringer. Gjenbruk tidligere bevis som regresjonsgrunnlag, men bevar også nye feil og avslag. En tilpasset formulering eller senere suksess skal ikke overskrive det første resultatet.

**Kontrollrekkefølge:**

1. Deterministiske grenseprøver av samtykke, delvis utførelse, kamp uten sverd, eierskap og tilbakelevering. Kontroller historiske referanseverdener, aktiv lagring, fortsettelseskopi, sidegren, gjeninnlasting og journalarkivering.
2. Injiserte nettverks-/provider-/valideringsfeil og forsinkede svar. Kontroller én utførelse, bevart hensikt og trygg stopp/endring av mening. Ikke betal for å fremprovosere slike kjente feil.
3. Nettleserprøver på desktop, Android Chromium og liten iPhone WebKit-profil, med synlig vurdering av relevante skjermbilder. Profiler skal ikke beskrives som fysisk utstyr.
4. Typekontroll, målrettet lint og produksjonsbygg. Les de relevante installerte Next.js-veiledningene før implementering i berørte komponenter. Utvid tester etter faktiske endringer og feil; unngå gjentatte brede kjøringer uten nytt kontrollbehov.
5. Begrenset ekte AI-prøve mot isolert kandidat. Fang originale forespørsler/svar, proposal, faktisk kast og registrerte utfall, sammen med requestId, providerforsøk og tidssegmenter. Utfør en sammenhengende Watch → Kevin → Archive → Chairman → Thud → Chairman-reise teknisk, og verifiser de endrede AI-grensene på utvalgte steg. Merk tydelig hvilke deler som bruker direkte, støttede handlinger eller kontrollerte svar.
6. Publiser bare kontrollerte rettinger. Verifiser hvilken deployment domenet peker til og kjør relevante offentlige UI-prøver i egne økter. Ingen brukerlagring skal åpnes eller erstattes. Dokumenter publisert versjon, omfang og utestede forhold.

**Samlet ramme for agentkjørte ekte AI-prøver i denne leveransen:** høyst 10 hovedforespørsler, 20 underliggende providerforsøk og 0 TTS. Dette er et tak, ikke et mål. Dekk Garys vilkår/aksept/fortsettelse, Kevin, Witness, sverdpant og nødvendig oppfølging; bruk reserverte forsøk bare til et konkret uavklart kontrollbehov. Tellerne skal gå på tvers av delpakkene. Ukjent forbruk stopper nye betalende forsøk til tellingen er avklart, mens øvrig kode-/testarbeid kan fortsette. Ingen omkjøring kun for å få et vellykket kast.

En vellykket ekte AI-prøve dokumenterer ikke alle feilgrener. En ekte suksess forklarer heller ikke automatisk det opprinnelige «No reply»-tilfellet. Ingen hørbar tale kan godkjennes på grunnlag av tekst- eller lydkodeprøver.

## FL08 Menneskelig vurdering og fysiske kontroller

Bruk [den eksisterende menneskeprotokollen](audit/living-dungeon-campaign-2026-10-04/HUMAN_PLAYTEST.md). Ingen deltakere er rekruttert eller prøvd gjennom denne planen. Rekruttering, eksterne henvendelser og menneskesesjoner er ikke utført av agenten.

Observer uten å lære bort løsningen: hva spilleren vil, om en egen idé blir forstått, hvordan de tolker et nederlag, om de husker en person og om de selv velger å fortsette. Skill en tilfredsstillende kort avslutning fra kjedsomhet, forvirring og teknisk avbrudd. Prøv FL06 mot dagens overgang med separate førstegangsinntrykk; ikke tell samme persons nye forsøk som en uavhengig ny spiller.

Mål faktisk sendetid, forståelig respons og tid til kontrollen er tilbake, adskilt fra modell-/nettverkstid. Registrer antall omformuleringer for samme hensikt, hjelpebehov, misforståtte utfall, tekniske avbrudd og en senere følge av eget valg som spilleren selv legger merke til. Lengre spilletid alene er ikke et suksesskriterium.

Fysisk iPhone/Safari, skjermtastatur, mikrofon, hørbar Marin, avbrudd under tale og VoiceOver kontrolleres separat på identifisert utstyr. Ingen av disse feltene fylles med «bestått» fra nettleseremulering.

**Ferdig når:** Faktiske observasjoner og deltakerforklaringer er dokumentert, designhypotesen er vurdert og manuelle mangler er eksplisitte. Hvis mennesker eller fysisk utstyr ikke er tilgjengelig, lukkes de tekniske pakkene med egne bevis mens FL08 forblir uutført. Det skal ikke skapes en ny endeløs funksjonsliste for å skjule manglende menneskeprøver.

## Leveranser og ferdigføring

Etter hver kodeleveranse oppdateres statusraden, berørte filer, kontrollbevis, eventuell publisert versjon og neste avgrensede oppgave i denne planen. Feilrettinger kan leveres samlet som FL01–FL03, sverdpant som FL04 og visning som FL05. FL06 har egen beslutning om prototype, revisjon eller forkasting. FL07 bekrefter utgivelsen; FL08 vurderer opplevelsen.

**Neste konkrete oppgave ved gjennomføring:** Begynn med FL01. Reproduser Gary-forløpet i et navngitt syntetisk testoppsett, inspiser samtykke/risiko per delsteg og koble eksisterende API-feilmetadata til prøvebevisene. Ikke start med mer fortellingstekst eller flere hint før det er mulig å forklare hva som faktisk skjedde.
