# HD09/HD11: avgrenset regresjons- og tilstandsmatrise

Dato: 4. oktober 2026. Status: kontrollplan for ny opt-in `World.campaign`, ikke en påstand om gjennomførte nye tester. Runtime/API/UI-navn avklares mot den faktiske implementeringen. Dette dokumentet ble laget uten betalte AI-/TTS-kall, publisering eller lesing av brukerlagringer.

## Kontrollprinsipp

Nye kampanjefakta, oppdagelser, personreaksjoner og valg skal være synlige konsekvenser av gyldig tilstand. Eksisterende fysisk motor, eierskap og historikk beholdes. Et kort kreativt forløp er et gyldig utfall. En fortellingsreaksjon må aldri opprette samtykke, endre utstyr eller erstatte en faktisk redning.

Bruk målrettede kombinasjoner nedenfor, ikke et fullt kryssprodukt. Teknisk kontroll, simulert spillerutforskning og menneskelig opplevelse føres i separate kolonner. Alle nye menneskeprøver står uutført; kontrollerte kast og mock-provider er aldri blinde menneskeprøver.

## Gjenbrukbart kontrollgrunnlag

| Eksisterende kilde | Det den allerede gir | Begrensning i denne leveransen |
| --- | --- | --- |
| `frontend/tests/fixtures/opening-playthrough.ts` | `openingAtStores` med lån, improvisert verktøy eller kamp; gyldige forslag og faktiske lagrede hendelser. | Starter dagens opening v16. Ikke endre generatoren slik at historiske tester utilsiktet blir kampanjetester. |
| `frontend/tests/fixtures/plan-integrated.ts` | Sammenhengende ny marked-v16-reise med ti checkpoints fra Kevin til Pens, Lift, Office, Heart og hjem. Reell staging og identisk replay ved hvert checkpoint. | Styrt teknisk forløp med kontrollert kast 0. Det dekker ikke Works/Foundry eller fri menneskelig motivasjon. |
| `frontend/tests/journey-plan-integrated.test.ts` | Eierkjede for hammer, matbetaling, segl, monterte deler, lokal Thud-avreise, arkivering og manuell hjemvei uten Heart. | Behold de gamle forventningene. Lag en separat ny kampanje-kilde/generator. |
| `frontend/tests/fixtures/creative-journey.ts`, `creative-materials-live.json` | Faktiske engelske materialideer og historisk fangede AI-svar. | Ikke nye AI-kall, og ikke bevis på at kampanjemarkøren faktisk sendes til tolken. |
| `frontend/tests/journey-plan-review.test.ts` | Ekte handler med mock-provider, parafrase for samarbeid, fysisk rekkefølge og lokalt avskjedsord før avreise. | Mock viser kontrakten rundt et gitt svar, ikke ny modellkompetanse eller menneskelig interesse. |
| `frontend/tests/journey-plan-combat-agenda.test.ts` | Eksisterende varslet trekk sammen med forsvar, avvæpning, retrett og avledning, uten dobbelt slag. | Eksisterende agenda skal ikke bygges på nytt. Ny Witness-agenda krever egen eksplisitt opt-in og eget påvist behov. |
| `frontend/tests/journey-heart-personal.test.ts`, `journey-heart.test.ts`, `journey-heart-clarity.test.ts` | Begge Thud-hjemveier, lånte gjenstander, montert sele, fraværende person, faktisk myndighet og sant Heart-omfang. | Nye personreaksjoner må gjenbruke denne tilstanden uten å utlede fjernredning fra tekst. |
| `frontend/tests/journey-memory.test.ts`, `journey-echo-reserve.test.ts` | Historiske world-hasher, memory-bevaring, kompaktering og markørgrenser. | Ikke erstatt forventede gamle hasher med nye bare fordi startgeneratoren er endret. |

## Minste nye kampanjematrise

Alle rader er planlagt til den faktiske implementeringen er prøvd. Etter kjøring skal resultatet peke til testfil, logg og testet kode; behold eventuelle feil synlige.

| ID | Sammenhengende handling eller tilstand | Det som må kontrolleres | Bevisnivå |
| --- | --- | --- | --- |
| C01 | Start ny kampanje og last JSON på nytt; sammenlign med samme umerkede v16-start. | Bare ny variant får kampanjefakta/rekvisitter. Eldre start, avtaler og lagringsnøkkel er uendret. Ukjent/feilplassert markør avvises. | Enhet + browser inngang. |
| C02 | Lån, bløff som senere rettes, og fysisk frigjøring i separate nye reiser. | Reaksjonen passer faktisk metode, Milo er lokal og frigjort før takk; spillerløfte oppstår bare ved faktisk aksept. Rettelsen blir ord/minne, ikke automatisk tilgivelse. | Motor + mock-handler + ett synlig mobilforløp. |
| C03 | Kevin reparert eller omgått; lånt hammer returnert, gitt eller senere betalt bort. | Hjelp, takk, gave og siste eierskap er sanne. Reparasjonen tar del, ikke verktøy. Kort reaksjon skjuler ikke tap/avbrudd. | Motor/staging; gjenbruk gamle avtaletester. |
| C04 | Undersøk Thud-oppføring, ikke undersøk den, og ødelegg/flytt den før undersøkelse hvis den faktisk er en fysisk gjenstand. | Oppdagelsen lagres bare fra tilstedeværende, lesbar kilde. Dato/kilde er sist kjent status, ikke sannhet om nåværende Thud. Gjenbesøk/reload gjentar ikke engangsreaksjonen. | Motor/AI-kontekst + browser. |
| C05 | Milo følger, venter, er sendt hjem eller er beseiret ved en ny opplysning. | Ingen fjernreplikk, teleportering eller påstått samtale. Andre kilder gjør fortsatt ruten mulig. Nederlag må ikke vise en seiersreaksjon. | Fokuserte tilstander + browser én fraværsvariant. |
| C06 | Ingen rapport, stoppet rapport og faktisk levert ildrapport ved Echo; deretter velg overflaten. | Reaksjonen bruker det Echo fikk vite, ikke hele journalen. Reserven er fysisk og endelig. Kort flukt er gyldig uten Thud-oppdrag eller skyldtekst. | Motor + korte sammenhengende sluttprøver. |
| C07 | Fra ny start gjennom Works til vannkraft, Lift og Foundry, uten Pens eller Office. | Monterte deler forklarer faktisk kraft/kjøling. Eget verktøynavn beholder validert funksjon. Ingen låst obligatorisk dobbeltgren. Slutt via Heart eller åpnet Foundry-utgang. | Én ny sammenhengende fixture med checkpoints. |
| C08 | Fra ny start gjennom Pens til hånddrevet Lift, lokal retur/invitasjon til Thud og hjem uten Heart. | Thud faktisk fri, rutetjekket og hjemme; sele/eiendom består; Milos løfte er ikke spillerens nye gjeld. | Én sammenhengende fixture, gjenbruk fra plan-integrated. |
| C09 | Fortsett fra ferdig Lift via Office uten Foundry, få faktisk seglmyndighet og åpne manifolden; gå tilbake til kjent rom. | Segl lånt/gitt/montert følger faktisk sted og eier. Alle fire nødutganger finnes bare når åpne. Governor påvirker ikke heis/kjøling. Thud sendes ikke hjem på avstand. | Motor + synlig retur/rute; eksisterende Heart-kontroller. |
| C10 | Egen omskrevet engelsk idé, ombestemmelse og senere relevant Tilly-minne. | Handler mottar korrekt kampanjevariant og kildestyrte fakta. Ingen oppdiktet bakgrunn, forhåndskunnskap, gave eller aktivitet fra NPC som ikke kan handle. | Mock-handler med ny forespørsel; ekte AI bare i separat autorisert budsjett. |
| C11 | Ny opplysning mens en annen idé står usendt; deretter rediger/fortsett, reload og sent svar. | Bare usendt kø settes på vent. Ingen automatisk omskriving, ny utførelse eller tilbakespoling av allerede lagrede handlinger. Viktig tap/fare har fortsatt prioritet. | Browser/komponent på desktop og liten WebKit. |
| C12 | Mislykket fysisk forsøk, avvist avtale, kamp/retrett og nederlag; avbryt AI-venting separat. | Faktisk årsak og allerede utførte deler beholdes. AI-/valideringsfeil bruker ingen verdenshandling. Verdensnederlag, frivillig slutt og teknisk avbrudd får forskjellige sannferdige avslutninger. | Motor + ett nederlags-/avbruddsforløp i browser. |
| C13 | Kampanjehistorikk over arkivgrensen; kompakter, last om, eksporter/importer og fortsett. | Kampanjefakta/oppdagelser, eierforhold, ruter, personer, tur og minne gjenskapes identisk. Samme handling utføres ikke på nytt. | Full JSON-verden/minne + binding/checkpoint. |
| C14 | To tekniske reiser med samme start og vesentlig ulik metode/rute. | Ulike gyldige historier og personutfall; samme grunnregler; ingen tvunget identisk scene eller erstatningsstraff for kort løsning. | Teknisk alternativ; menneskelig gjenspillingsinteresse står separat. |

C07–C09 kan dele en faktisk ny kampanjestart, men skal ikke opprette sene verdenstilstander ved direkte mutasjon og deretter kalle det en sammenhengende reise. Fokuserte enhetstester kan bruke syntetisk tilstand når dette er eksplisitt merket. Kontroller minst én mislykket og én vellykket risiko relevant for endringen; ikke påstå realisme fra bare kast 0.

## Historiske hasher og praktisk kjøring

Kjør fra `frontend`. Dagens node-testharness er `node --import tsx --test ...`. Sjekk først at arbeidsgrenens nye moduler er ferdig skrevet; en halvskrevet modul i en annen agent gir ikke et meningsfullt resultat.

1. Behold faste legacy-verdier i `tests/fixtures/journey-historical-worlds.json` og v5/v6/v7/v8/v9/v10-fixtures. `journey-memory.test.ts` sammenligner historisk `readJourney(save).world` med `worldHash` og hele `readJourney(compactSave(save))` med førresultatet.
2. Behold den tidligere 27-pars referansen `audit/living-dungeon-plan-closeout-2026-10-03/historical-final.json`. Den inneholder 9 gamle lagringer, 12 innfangede rollelagringer, 2 rettelser og 4 betingede betalingsutfall. Den tilhørende sammenligningen beviser forrige leveranse, ikke automatisk dagens kode. Regenerer fra de samme syntetiske kilde-lagringene, aldri fra brukerlagring eller nye tilfeldige startverdier. Manglende reproduksjonsskript må oppgis; ikke sammenlign gammel rapport med seg selv.
3. Bruk en ny, fast lagret umerket v16- og marked-v16-kilde som eksplisitte kontrollpunkter når den nye generatoren kommer. `newOpeningSave()` må ikke brukes som en uspesifisert historisk baseline etter at dens betydning er endret. Nye kampanjetester bruker en separat factory.
4. World- og memory-hash beregnes av `createHash('sha256').update(JSON.stringify(value)).digest('hex')`. Ikke sorter, fjern felt eller normaliser gamle verdier for å få likhet. Ved ny syntetisk baseline velges stabil `runId` før første handling.

Første målrettede gratis vern:

```sh
node --import tsx --test tests/journey-memory.test.ts tests/journey-echo-reserve.test.ts tests/journey-plan-integrated.test.ts tests/journey-plan-review.test.ts tests/journey-plan-combat-agenda.test.ts tests/journey-heart-personal.test.ts
```

Legg den nye kampanjens faktisk skrevne testfiler til kommandoen. Kjør typekontroll og målrettet lint for endrede filer. Samlet Journey-pakke kjøres én gang etter integrasjon; gjenta deretter bare berørte filer og uløste bekymringer med presis rapportering. Ingen `.env` eller live-skript trengs for disse kontrollene.

## Sluttstatus og stoppregler

Runtime-kandidaten kan være teknisk kontrollert når valgte C-rader består, gamle hasher er bevart og den faktiske rute-/personmatrisen er dekket. Et utestet nytt taktisk trekk eller to nye startvarianter er ikke obligatorisk restarbeid hvis de betingede forslagene ikke velges.

Hold tilbake den berørte implementeringen ved gammel hashendring, feil eierskap, falsk redning/oppdagelse, uleselig lagring, skjult dobbeltutførelse eller ikke-lokale NPC-handlinger. Rett årsaken, ikke gamle forventninger.

Menneskelig status føres per hovedgren og som frivillig gjennomspilling eller styrt delprøve. Manglende mennesker/utstyr stopper ikke annet autorisert teknisk arbeid, men ingen teknisk passrate skal omtales som dokumentert innlevelse eller fysisk tale-/tilgjengelighetskontroll.


## Utført uavhengig kontroll

`frontend/tests/journey-campaign-review.test.ts`: 5/5 bestått etter siste fortellingstekst. Dekker ren forhåndsvisning/avbrutt feil, faktisk forbruk av ulest kilde, avvisning av foreldet lesing, binding og kompaktering, variantisolasjon og fortellingens samsvar med skadet fysisk myndighet. Logg: `independent-runtime-review.tap`.

`frontend/tests/e2e/journey-campaign.spec.ts`: fem ulike kontroller er bestått på både desktop Chromium og iPhone SE WebKit: gratis kildeeksponering og journal/reload, valgfri hjelp og isolert omstart, avbrutt svar etterfulgt av lesing, køpause og eksplisitt fortsettelse med ny kunnskap, faktisk personlig slutt og historikk. Desktop første kjøring 5/5; iPhone første kjøring 4/5. Den ene feilen var en testhjelper som forsøkte å lukke et panel etter at svaret allerede lukket det. Rekkefølgen ble rettet; bare køtilfellet ble kjørt om på begge nettlesere og bestod 2/2. Ingen runtime-retting var nødvendig for dette. Logger: `browser-desktop.log`, `browser-iphone-first.log`, `browser-queue-recheck.log`. Første feilspor er beholdt under `browser/iphone/`; nye omkjøringer ligger under `browser/queue-recheck/`.

Kilde-, hjelpe- og sluttskjermbilder ligger under `browser/` og `browser/iphone/`. Kildeteksten er også visuelt kontrollert i begge skjermbilder og ligger innenfor mobilbredden. Dette er syntetiske nettleserkontroller med alle Living Dungeon API-ruter avskåret/mocket; ingen faktisk AI, TTS, mennesker eller fysiske telefoner inngår.


Captured actual AI continuation: `journey-campaign-live.test.ts` passes 4/4 with original rolls 76/99/77 and exact afterSave/world/memory reproduction. A narrowly unsupported Milo chronology/eyewitness detail is retained and labelled in the fixture; mechanical replay does not count as semantic approval. The instruction-only attribution mitigation was checked at a mocked provider boundary, not with another paid call. See `LIVE_SEMANTIC_REVIEW.md`.
