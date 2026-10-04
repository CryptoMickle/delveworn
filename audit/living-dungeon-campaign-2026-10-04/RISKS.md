# HD09/HD11: materielle risikogrenser for kampanjevarianten

Dato: 4. oktober 2026. Status: grenser for implementering og uavhengig gjennomgang, ikke nye påviste runtime-feil. Bare ny opt-in-kampanje og berørte integrasjonspunkter vurderes. Allerede avsluttede pakker bygges ikke på nytt.

## De viktigste grensene

| Risiko | Hvor den kan oppstå | Minste nødvendige vern | Ansvarlig kontroll |
| --- | --- | --- | --- |
| Ny bakgrunn lekker inn i gammel historie | Kampanje markeres bare i UI, eller en felles startgenerator/replay får nye sannheter. | Eksplisitt validert markør i Save med rett versjon/scenario, egen ny start og egen lagringsplass; umarkert v16 og alle eldre kilder gir eksakt gammel world/memory. | Foundation + C01/C13. |
| UI og AI handler i forskjellige varianter | Markøren mangler i actionBinding, kompaktert lagring, replay-checkpoint, AI-cache eller endret-lagring-sjekk. | Samme source save og variant binder forslag/avspilling/utkast. JSON og arkiv bevarer markøren. Feil/ukjent markør gir tydelig avvisning fremfor stille degradering. | Foundation/root + C01/C10/C11/C13. |
| En fortelling blir en uutført verdenshandling | Manus/takk påstår hjelp, løfte, redning, gift eller åpning basert på forslagets tekst. | Reaksjoner baseres på løst før/etter-tilstand eller registrert kildehendelse. Nye rene fortellingshendelser gir ikke samtykke, materiell eller tidsbruk av seg selv. | Story/foundation + C02–C05/C12. |
| Arkivet blir fjernsyn eller en oppdagelse uten lesing | Daterte dokumentfakta blandes med nåværende Thud-status; kartplanen antar ukjente ruter/personer. | Skill bakgrunn, observert kilde, spillerens kunnskap, påstand og faktisk nåtilstand. Uleselig/ødelagt/ikke undersøkt kilde gir ingen ny kunnskap. Inspeksjon kan være en gratis lagret kunnskapshendelse uten NPC-tur. | Story/root + C04/C10. |
| Relasjon krever et usynlig oppdrag eller bruker fraværende person | Løftet til Thud konverteres til spilleravtale, eller Milo taler hjemmefra/etter nederlag. | Milos løfte tilhører Milo. Lokal, levende og i stand til å tale før replikk; andre faktiske kilder holder ruten åpen. Avslag og kort flukt gir fullverdig slutt. | Story + C05/C06/C08. |
| Dramatiske tillegg annullerer spillerens løsning | Køen passerer nytt valg; Witness gjenåpner uten varsel; agenda legger på ekstra kampangrep; samme rekvisitt flyttes bare i animasjonen. | Neste hele gyldige forespørsel er varslet svarvindu. Bare usendt kø pauser. Faktisk rute, aktørstatus og autoritativ tilstand avgjør handling. Ingen sanntid under lesing/AI-venting. | Foundation/root + C11/C12; gammel combat-agenda-suite. |
| Siste akt lover mer enn maskinene gjør | Manifold, register, governor og faktisk personavreise blandes sammen. | Manifold endrer fire overflateruter. Register/seglet gir dagens generelle kontrollmyndighet, ikke ny begrenset tillatelse. Governor endrer ikke heiskraft/kjøling. Åpne ruter frigjør/flytter ingen. | Story/root + C08/C09. |
| En bestått fixture blir påstand om fri AI eller menneskelig innlevelse | Kontrollert kast, utviklerskrevet forslag, mock-provider eller importert sen tilstand beskrives som blind spillerprøve. | Merk opprinnelse og metode per forløp. Skille teknikk, ny virkelig AI, simulerte roller, menneskeprøve og fysisk utstyr. Ingen betalte kall uten separat avgrenset behov/budsjett. | Root/rapport + C07–C14. |

## Tilstandsmatrise for person og avslutning

- Milo: bundet; fri og lokal; venter annet sted; hjemme; beseiret. Reaksjoner krever relevante evner, ikke bare fravær av `bound`.
- Thud: ukjent; kjent fra datert kilde; besøkt/bundet; fri og igjen; faktisk hjemme; beseiret. Datert kunnskap er ikke bevis på nåværende status. Ingen automatisk invitasjon eller spillerløfte.
- Echo/Witness: ingen rapport; observert/ventende; stoppet; fysisk levert. Et nytt vennlig forhold sletter ikke levert fakta. En stoppet rapport gjenoppstår ikke.
- Slutt: frivillig Echo-flukt; Lift-flukt; Heart/nødutgang; faktisk nederlag; teknisk avbrudd. Historikk og evt. kopi har tydelig opphav. Tekniske feil vises ikke som verdensnederlag.
- Heart: manifold åpen/lukket; governor kjører/stanset/ødelagt; segl båret/montert/fratatt; heis/kjøling vurderes av sine egne eksisterende regler. En avtale om hensikt er ikke teknisk adgangskontroll.

## Avgrensede funn som kan utløse kodearbeid

Ny kampanjemarkør som forsvinner eller smitter eldre lagring; faktisk kildeoppdagelse som ikke overlever reload; første reaksjon som gjentas eller bruker feil aktør; et nytt mål som blokkerer eksisterende gyldig kort slutt; kø som passerer et implementert nytt beslutningspunkt; feil sammenheng mellom nytt manus og eksisterende risiko. Dette er tilstrekkelig konkrete feil å rette.

Generell ny kampmotor, flere rom, universell tillitsmåler, obligatorisk kamp, tilfeldig startvariasjon og større AI-regissør velges ikke på grunnlag av at en teknisk matrise er grønn. Planens betingede forslag lukkes med begrunnet valg. Test ikke helt nye systemer bare for å ha flere tester.

## Ved feil i historisk kontroll

Behold den mislykkede loggen. Fastslå om den gamle kilden er uendret, om en ny factory feilaktig ble brukt som gammel baseline, eller om runtime virkelig endrer gammel verden/minne. Bare feil factory rettes i fixture; gamle forventede hasher endres ikke som tilpasning til runtime. Historiske ord skal forbli historiske selv når gjeldende hjelpetekst er forbedret.

En tilbakeføring til gammel motor uten lesestøtte for nye kampanjehendelser er ikke en trygg generell rollback. Egen opt-in-rute kan tas ut av nyinngangen mens lesestøtte og gamle kampanjelagringer beholdes. Ingen brukerlagringer leses, migreres eller slettes som del av dette kontrollsporet.


## Konkrete funn fra uavhengig gjennomgang

- Rettet: montert segl ble omtalt som aktiv myndighet selv om segl/register var skadet. Teksten følger nå `sealAuthority`; egen regresjon sjekker både aktiv og skadet tilstand.
- Rettet: arkivtekst plasserte dokumentet blant papirene selv etter at spilleren bar det. Teksten beskriver nå tilgjengelig kilde uten å finne på plasseringen.
- Rettet: nederlagsslutt antydet at historikken overlevde omstart; omstart erstatter kampanjesporet. Teksten ber nå spilleren lese denne historikken før ny start.
- Ingen ny uavklart implementeringsfeil i det avgrensede kontrollsporet etter 5/5 kjernetester og fem nettlesertilfeller på to motorer. Fersk AI og menneskelig innlevelse er separate evidensnivåer og følger ikke av dette resultatet.
