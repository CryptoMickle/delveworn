# Ny gjennomgang: opplevelse, mobil, læring og tilgjengelighet

Grunnlag: HEAD `2db9e13bb887c6a314b484ea91c191f98ad7ce9a`, inkludert regelversjon 4 og stemmetiming publisert fra `10db935`. `LIVING_DUNGEON_VIDEREUTVIKLING_2026-09-23.md` er lest som baseline. Dette er nye funn; tidligere 20 punkter regnes ikke som uutført.

Avgrensning: gjennomgang av dagens frontendkode og testdekning, supplert med isolerte Playwright-prober mot delveworn.app: UX-03 på desktop Chromium og emulert iPhone WebKit; UX-01 og C4 fra samtalegjennomgangen på emulert iPhone WebKit. Foreldreagentens offentlige mobilprober bekrefter også UX-02 og UX-10. Disse brukte nye syntetiske nettleserlagringer og simulerte AI-/stemmesvar; ingen ekte API-forespørsel, brukerlagring eller produksjonskode ble berørt. Én ren layoutberegning på en ny syntetisk v4-verden ble også kjørt. «Bekreftet i kode» betyr at en konkret kontrollflyt eller renderbetingelse er funnet, ikke at den er observert på en fysisk iPhone.

Alle kildehenvisninger nedenfor er under `frontend/` i dette repoet.

## Prioritert arbeidsliste

### UX-01 · P1 · Å se på ting kan avbryte en allerede sendt muntlig handling

**Gjenskapt på offentlig side med emulert iPhone WebKit.** `selectThing()` åpner inspeksjon på mobil via `navigate()`. `navigate()` kaller `dismissVoice()`, som kjører `stop("")` når en muntlig AI-tolkning fortsatt venter. Dermed blir et trykk på Gary, Things eller Journal en stille avbestilling av forespørselen. Det samme skjer ikke for skriftlig innsending fordi `voiceMode` er false. Dette gjelder fasen **før AI har svart**, ikke den allerede rettede situasjonen der lydavspilling venter etter at handlingen er utført.

- Kilde: `app/living-dungeon/journey/client.tsx:75`, `:80`, `:95`, `:185`.
- Kontrollbevis: `voice-navigation-probe.spec.ts`, `voice-probe.config.ts`, `voice-probe-final.log`, `voice-probe-results/`. Alle tre kontrollene var i viewport og besto vanlig hit-testing, uten force-click eller DOM-dispatch. Etter fysisk klikk og frigitt simulert svar var turn fortsatt 0, øvingslagring byte-identisk, panel åpent, ingen room playback og ingen opplesningsforespørsel. Hovedlagringens syntetiske sentinel var urørt. Dette var en mulig brukerflyt med boblen åpen.
- Testgap: `tests/e2e/journey-voice.spec.ts:117` tester inspeksjon etter `actionStarted`; den dekker ikke inspeksjon mens AI fortsatt tolker.
- Tiltak: skill mellom skjuling av portrett, eksplisitt kansellering, og navigasjon til lesbare paneler. Bevar en sendt handling under inspeksjon.
- Akseptanse: send med stemmen, åpne Things/Journal/Inspect før et forsinket svar, og kontroller at samme handling utføres nøyaktig én gang. Close/Cancel skal fortsatt kansellere når dette er eksplisitt hensikt. Ingen ny turbekreftelse.

### UX-02 · P1 · Minneinnstillinger sletter et usendt handlingsutkast

**Tap ved Remember gjenskapt på offentlig side med emulert iPhone WebKit; øvrige varianter bekreftet i kode.** Remember/Correct/Forget går gjennom generisk `act()`. Ved suksess lukker denne alle paneler og tømmer `words`, `review` og samtalekontekst. En spiller kan skrive en idé, åpne Journal for å korrigere Tilly, og miste det usendte utkastet. Det er også mulig å trykke Forget mens AI arbeider; knappen mangler busy-sperren som Remember har.

- Kilde: `client.tsx:243`, `:245`, `:158`, `:163`, `:271`.
- Kontrollbevis: foreldreagentens `probe-ui-final.log` og `probe-ui-final/.../draft-lost-after-memory.png`: et konkret usendt utkast ble borte etter Remember uten at en spilltur ble brukt.
- Testgap: `tests/e2e/journey-living-world.spec.ts:15` legger bare til minne før første handling, uten eksisterende utkast eller ventende forespørsel.
- Tiltak: gi minneadministrasjon egen UI-transaksjon som bevarer handlingsutkast, åpent panel og scroll. Definer eksplisitt hva en rettelse betyr for et allerede sendt ønske.
- Akseptanse: skriv et utkast, rett og slett to minner, gå tilbake; utkastet skal være byte-identisk og ingen ekstra spilltur brukt. Forget under pending AI skal enten være midlertidig utilgjengelig eller håndteres uten stille tap.

### UX-03 · P1 · Hastighetsknappen kan spole en pågående vandring tilbake og bryte pause

**Gjenskapt på offentlig side med desktop Chromium og emulert iPhone WebKit.** `useActorMotion` oppretter animasjonen på nytt når `speed` endres. Den nye animasjonen starter fra den opprinnelige rutens første punkt. Pause-effekten har bare `[paused, key]` som avhengigheter. Hvis spilleren først pauser og deretter endrer hastighet, opprettes en ny animasjon som går, uten at pause-effekten kjøres igjen.

- Kilde: `app/living-dungeon/journey/use-actor-motion.ts:19`, `:27`, `:39`, `:40`; hastighetsknappen er aktiv også under pause i `room-moments.tsx:43`.
- Kontrollbevis: `playback-probe.spec.ts`, `playback.config.ts`, `playback-probe-unsandboxed.log` og `playback-results/`. Figuren ble pauset halvveis ved ca. (34,20;72,91). Etter trykk på2× hoppet den tilbake mot (20;82), gikk videre til (48,39;63,82), mens UI fortsatt viste Play. Lagret øving var identisk før/etter; hovedreisens syntetiske sentinel var urørt. Begge nettlesere gjentok feilen. **2passed i denne observasjonsproben betyr at feilen er bekreftet, ikke at produktet er feilfritt eller rettet.** Første kjøring stoppet på nettleserens sandkasseoppstart og står separat i `playback-probe.log`.
- Testgap: `tests/e2e/journey-interactions.spec.ts:34` kontrollerer pause, men ikke hastighetsendring midt i pausen.
- Tiltak: endre avspillingsrate på eksisterende animasjon, eller rekonstruer fra faktisk fremdrift. Behold pause og samme beat-klokke.
- Akseptanse: ved 25 %, 50 % og 75 % av en lang tilnærming skal 1×/2× ikke flytte figuren bakover. Pause → 2× skal forbli helt stille til Play. Ingen endring av lagret verdensutfall.

### UX-04 · P2 · Navneskiltene følger ikke den bevegelige figuren

**Bekreftet i kode; kollisjonenes alvor må vurderes visuelt.** Figurknappen animeres med WAAPI, mens navneskiltet er et separat element med koordinater beregnet fra beatens faste verdensbilde. Under tilnærming inneholder dette startposisjonen; skiltet kan bli igjen mens kroppen går. Ved fri gange kan skiltet gå direkte til den lagrede målposisjonen før kroppen er fremme. Det er særlig forvirrende når Gary, Milo og spilleren står tett.

- Kilde: `scene.tsx:40`, `:134`, `:137`; `scene-layout.ts:113`; `interaction-staging.ts:54`–`:59`; `use-actor-motion.ts:27`.
- Tiltak: la navneskiltets anker følge den samme synlige fotposisjonen, med separat kollisjonskorreksjon. Alternativt skjul ikke-valgte navn under bevegelse og vis tydelig navn ved tale.
- Akseptanse: opptak fra alle fire rom med tilnærming, fri gange og retningbytte; ingen navn skal peke på en annen figur eller bli hengende ved forrige posisjon.

### UX-05 · P1 · Gamle og nye regler er ikke forklart i selve produktet

**Bekreftet presentasjonsmangel.** Koden gjenopptar gammel versjon 1–3 uendret, noe som er riktig for lagringsintegriteten. Men spilleren ser samme produkttittel og instruksjoner, uten forklaring på hvorfor nye minner, rampe eller materialfunksjoner mangler. Versjon finnes ikke som synlig tilstand i klienten; nye funksjoner forsvinner bare bak `world.living`-betingelser.

- Kilde: `client.tsx:118`–`:119`, `:152`, `:247`, `:271`; hjelpe-/menyinnhold `:274`–`:276`.
- Tiltak: kort, avvisbar beskjed ved eldre aktiv reise: «Din pågående ekspedisjon bruker de tidligere reglene. Prøv den nye verdenen i en separat øvingsrunde.» Ikke automatisk migrasjon eller sletting.
- Akseptanse: v1–v3 laster identisk som før og tilbyr en tydelig, ufarlig vei til v4. v4 får ikke unødvendig versjonsstøy. Separate practice må selv forklare dersom også den har en gammel lagring.

### UX-06 · P2 · Inngangene lærer bort to forskjellige spill

**Bekreftet feil tekst og ruteidentitet; onboarding er et designforslag.** Hjemmesiden sier fortsatt at man vurderer konsekvenser før man velger å handle. `/learn`-metadata sier det samme. `/tutorial` fremstår som «PLAYABLE TUTORIAL», men lærer fortsatt energikostnad, godkjenning, Storm og eldre programmerte triks, og sender spilleren videre til `/classic`. Dette er riktig som historisk modus, men misvisende som generell introduksjon til dagens Living Dungeon.

- Kilde: `app/dungeon-home.tsx:61`; `app/living-dungeon/learn/page.tsx:3`; `app/living-dungeon/tutorial/tutorial-client.tsx:148`, `:153`, `:158`, `:196`, `:204`.
- Ny førstegangsbruker på mobil får dessuten ikke Tilly-introduksjonen som desktop har. Ny øvingsmodus gir en kort kontekstoverskrift; resten av veiledningen ligger bak menyen. Se `client.tsx:279`, `:295`, `journey.module.css:257`.
- Tiltak: gi alle historiske innganger eksplisitt merking og lenke til den aktive øvingen. Lag en valgfri ettminutts introduksjon i aktiv praksis: se Milo, si eller skriv én egen handling, se forskjellen mellom svar, verdensendring og turer.
- Akseptanse: ingen nåværende inngang lover forhåndsgodkjenning; en førstegangsbruker på telefon kan identifisere Tilly, målet og første interaksjon uten å åpne en hjelpeartikkel. Gamle lagringer og moduser forblir tilgjengelige.

### UX-07 · P2 · Viktige materialer kan være usynlige uten mobilforklaring

**Bekreftet med ren layoutberegning.** En ny v4-verden i første rom gir `roomLayout(...).omitted === 1`: Loose planks tegnes ikke på brett eller gulv. De finnes i Things. Omtalen av utelatte gjenstander vises imidlertid bare når `compact` er false, altså på desktop. Mobil har ingen indikasjon på at rombildet ikke viser alle løse materialer.

- Kilde: `scene-layout.ts:52`–`:70`, `:93`; `scene.tsx:149`–`:155`; mobilen sender `compact={mobile}` fra `client.tsx:289`.
- Tiltak: prioriter viktige materialer i rommet og representer overflødige ting som en klikkbar haug eller et diskret «flere ting her»-anker ved arbeidsbordet. Behold presis og lett tilgjengelig Things-liste.
- Akseptanse: på 320/390 px kan spilleren oppdage planker uten å gjette at et skjult inventarpanel har flere løse romobjekter. Last opp mange nye konstruksjoner og sørg for synlig tilgang til alle uten overlapp.

### UX-08 · P2 · Nye forbindelser og installasjoner trenger varig grafikk

**Bekreftet rendergap; omfang bør verifiseres med konkrete eksempler.** En koblet snor og bjelle finnes i `world.living.links`, men romscenen tegner ikke disse koblingene. Materialgrafikk viser fortsatt løs snor/bjelle; vedvarende tilstand må finnes ved å inspisere snoren. `itemCondition` beskriver koblingen for materialet, men ikke nødvendigvis på målobjektet. Rampen har egen illustrasjon, men denne er en ikke-interaktiv SVG; dens funksjonelle status er koblet til den separate porten.

- Kilde: `living-world.ts:121`–`:124`; `engine.ts:106`–`:110`; `scene.tsx:97`–`:107`, `:129`–`:143`; `prop-art.tsx:36`–`:44`; `world-art.tsx:4`–`:13`; `journey.module.css:250`.
- Tiltak: synlig snor mellom koblede ting, markert utløserpunkt og inspeksjon av begge ender. La klikk på den ødelagte/reparerte rampen forklare eller velge selve passasjen. Behold samme malte kunstretning.
- Akseptanse: knytt snor til bjelle, flytt en ende, utløs, koble fra og last på nytt; både visuell og tekstlig tilstand skal stemme. En ny spiller skal kunne trykke på rampen der den faktisk ser ødelagt ut.

### UX-09 · P2 · Rommets tilgjengelige navn mangler tilstandsinfo

**Bekreftet i mark-up; test på VoiceOver/NVDA kreves.** Interaktive figurer og objekter heter alltid «Inspect X» via `aria-label`. Aktuelle navneskilt er `aria-hidden`. Åpen/lukket port, bundet/frigitt, helse og kamp endrer derfor ikke kontrollens tilgjengelige navn. Opplysningene kan finnes etter inspeksjon, men en som bruker skjermleser må åpne hver ting igjen for å kartlegge den nye situasjonen. De automatiske `role=status`-boblene er korte og skiftes mens flere områder også annonserer status.

- Kilde: `scene.tsx:101`, `:134`–`:137`; `room-moments.tsx:29`; `client.tsx:247`, `:287`.
- Tiltak: korte dynamiske beskrivelser på figur-/objektknappene, en tekstlig romoversikt med bare relevante endringer og valgfri manuell fremdrift for dialog. Ikke les hele journalen ved hvert skritt.
- Akseptanse: tastatur + VoiceOver/NVDA kan identifisere Milo som frigitt, Gary som yieldet og porten som åpen uten synet. Meldinger må verken drukne hverandre eller gjenta samme opplysning tre ganger. Automatiske accessibility-tester skal suppleres med manuell skjermlesertest.

### UX-10 · P2 · Liggende moderne iPhone faller ut av mobilgrensesnittet

**Gjenskapt på offentlig side med emulert iPhone WebKit i 844×390.** Mobil bestemmes kun av bredde ≤700 px. En telefon i 844×390 liggende blir dermed desktop, samtidig som CSS opptil1100 px stabler verden, materialliste, valg og journal. Den faste mobilmenyen forsvinner, og den lange desktopsiden krever mye scrolling på en skjerm som bare er390px høy.

- Kilde: `mobile-sheet.tsx:7`, `:12`; `client.tsx:277`–`:312`; `journey.module.css:3`.
- Kontrollbevis: foreldreagentens `probe-ui-final.log` og `probe-ui-final/.../loaded-844.png`, etter ferdig bildelasting: ingen Room actions-nav, dokumenthøyde mer enn tre skjermhøyder, introduksjon fyller første skjerm. Vanlig stående mobil i 320/375/390/430 og 667×320 liggende besto de separate eksisterende layouttestene; funnet gjelder større liggende bredde, ikke all mobilvisning.
- Testgap: dagens landskapstest bruker667×320, som fortsatt er innenfor mobilgrensen (`tests/e2e/journey-mobile.spec.ts:110`).
- Tiltak: klassifiser kompakt spilloppsett med hensyn til høyde, pointer/touch og orientering, ikke bare bredde. Behold en lesbar panel-/romdeling for liggende telefon og små tabletter.
- Akseptanse: 844×390, 932×430 og iPad delt skjerm har direkte tilgang til handling, Things og tale uten å rulle gjennom hele journalen. Rotering skal beholde utkast, valg og pågående lyd.

### UX-11 · P2 · Sluttsiden teller ikke de nye løftene til andre karakterer

**Bekreftet i presentasjonskode.** Seiersoppsummeringen teller bare `world.agreements` (Garys eldre avtalemodell), og epilogen omtaler bare disse. Nye v4-løfter ligger i `world.living.debts`. Spilleren kan holde eller bryte et løfte til Kevin eller Witness og få en oppsummering med null slike løfter.

- Kilde: `client.tsx:254`; `presentation.ts:16`, `:20`; nye løfter opprettes i `living-world.ts:96`–`:103` og vises ellers i journalen `client.tsx:271`.
- Tiltak: bruk én felles presentasjonsmodell som summerer og navngir begge avtaletyper. En epilog skal prioritere de få mest betydningsfulle faktisk registrerte valgene.
- Akseptanse: fullfør med ett holdt Kevin-løfte og ett brutt Witness-løfte; slutt og journal skal gi identiske tall og tydelig konsekvens. Gamle Gary-only-lagringer beholder korrekt oppsummering.

## Foreslått rekkefølge og kontroll

1. Rett avbrudd/utkast og hastighet/pause først. Disse skaper uforutsigbarhet i handlinger som allerede er sendt eller i input som ennå ikke er sendt.
2. Følg opp navneskilt, gjenstandsoppdagelse og koblingsgrafikk, med korte opptak av faktisk bevegelse — stillbilder alene er utilstrekkelige.
3. Samordne førsteminutt, historiske innganger og gammel-lagring-beskjed.
4. Gjennomfør mobilkontroll på fysisk iPhone, inkludert reell tastaturhøyde, rotasjon, nettsideforstørrelse, VoiceOver og nettverksavbrudd.
5. Kontroller sluttresultatets konsistens mot journalen før ny invitasjon til testere.

Dette er en arbeidsliste, ikke en påstand om at alle punktene er visuelt gjentatt. Kodefunnene bør få avgrensede regresjonstester før retting; hypotesene skal først gjentas i den konkrete skjermstørrelsen og modusen.
