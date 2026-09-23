# Living Dungeon – samtalekontinuitet og robusthet

Dato: 23. september 2026. Kode: `46cb999`. Første avgrensede pakke fra den nye arbeidsplanen.

## Endringer

- Tilly får de siste seks relevante journalførte utvekslingene med i neste AI-kall, inkludert sin faktisk viste rådgivning. Gange og redigering av preferanser skyver ikke rådene ut. Arkiv og reload støttes. Råd er merket separat fra forsøkte handlinger; faktisk spilltilstand avgjør hva som skjedde.
- Remember/Correct/Forget er administrative endringer. Handlingsutkast, valgt figur, avklaringskontekst og åpent panel beholdes. Preferanseknappene er midlertidig deaktivert under en sendt idé, med synlig forklaring.
- Things, Journal og inspeksjon kan brukes mens en muntlig handling tolkes. De skjuler portrettet, men avbryter ikke den sendte handlingen. Eksplisitt Cancel/Stop, ny forespørsel og navigasjon bort beholder avbrudd.
- Lagringsrepresentasjonen komprimeres, størrelseskontrolleres og valideres før skriving. Hendelse 10 001 kan ikke erstatte den gyldige journalen. Ved full/ugyldig journal får spilleren en nedlastbar kopi og beholder siste gyldige rom.
- Én tidsfrist omfatter autorisering, tolkning og eventuell reparasjon. Transkripsjon har også en samlet frist. Sent samtykke fra autorisering starter ikke et nytt provider-kall; forsinkede eller fastlåste svarstrømmer lukkes.
- Pause og 1×/2× endrer den eksisterende bevegelsen uten å starte ruten på nytt. Romsekvensens ventetid gjenopptas fra riktig sted.
- Lydfeil er synlige også når portrettet er lukket. «Hear reply again» forsøker bare lyd på nytt, uten ny tolkning eller gjentatt handling.

Ingen mekaniske verdensregler, save-versjon, modellvalg, Marin-stemme eller stemmeinnstillinger endret. Rådgivning og administrative preferanser koster fortsatt ingen tur. Opplesning starter fortsatt parallelt med romanimasjonen.

## Kontroll

- **83/83 kode- og API-tester**: råd gjennom arkiv/reload, historiske lagringer, journalgrense, ugyldig/for stor representasjon, timeout/avbrudd/sene provider-svar, tale, transkripsjon, separate kapasitetsgrenser, motor og dialog. `unit-final.log`.
- **56/56 nettlesertilfeller** lokalt i Chromium og iPhone WebKit; to valgfrie ekte taletester ble hoppet over lokalt. Minneutkast, paneler, pause/fart, inspeksjon under ventende stemmehandling, lydfeil, fire rom og eksisterende taleflyt. `local.log`.
- **12/12 ytterligere nettlesertilfeller** for direkte utførelse, dobbeltklikk, Cancel, avvikende svar og annen fane. `immediate.log`.
- TypeScript, målrettet ESLint, `git diff --check` og produksjonsbygg bestått. Mobilskjermbilder av bevart utkast og synlig nytt lydforsøk er visuelt gjennomgått.

## Publisering

Publisert på **https://delveworn.app**. READY-bygg `dpl_7QgJDiqW1JVa3DohkL6YnCUGGhEh`, https://delveworn-r91imagku-crypto-mickle.vercel.app. Domenet ble først flyttet etter bestått ekte AI-kontroll. `deploy.log`, `promote.log`, `inspect.log`.

**Ekte AI, fem sammenhengende ledd bestått** (`live-ai.json` og `live-ai.log`):

1. Tilly foreslo en fjernbjelle med tau. Kun råd, tur 0.
2. Etter 50 gangehendelser, arkivering og JSON-reload forklarte hun hvorfor samme idé kunne virke. Fortsatt tur 0.
3. «Yes, do that.» knyttet seg til rådet og ga et gyldig forsøk på å feste tauet til bjellen. Syntetisk utførelse ga tur 1.
4. På spørsmål om utfallet sa hun at bare taukoblingen var gjort, og at Gary ikke var distrahert.
5. Hun identifiserte fortsatt korrekt at tauet og bjellen lå på bordet og var koblet sammen.

De fem tolkningene kom fra faktisk API på det samme produksjonsbygget. Tilstand og utfall ble ført i en syntetisk journal med fast testkast; dette var ikke spilling i brukerens lagring. HTTP-rundene inkludert CLI tok 6–14 sekunder. Testen dokumenterer referanser og faktakonsistens i dette forløpet, ikke at alle frie formuleringer alltid lykkes.

**Offentlig etterkontroll: 18/18 bestått** i Chromium og iPhone WebKit (`public.log`), inkludert to med ekte Marin-lyd. De nye utkast-, lagrings-, inspeksjons-, pause- og retry-testene bestod på domenet. Ekte talesyntese ga PCM og aktiv nettleserlyd mens romsekvensen fortsatt gikk; alle startede lydkilder fullførte, én lydforespørsel per handling. Mikrofon/transkripsjon og selve spillforslaget var simulerte i disse to lydtestene, for å isolere opplesning. Skjermbilde av mobil med pågående romhandling og stemme er visuelt kontrollert.

## Avgrensninger / neste arbeid

- Dette er en begrenset kontekst basert på journalført forståelse og faktiske råd; rå spillertekst lagres ikke som ny samtalehistorikk. Seks relevante utvekslinger er ikke ubegrenset hukommelse. Uavklarte spørsmål har fortsatt sin separate kontekst.
- Varige mekaniske fakta og NPC-utsagn er ennå ikke fullt skilt (F06). Gamle verdensregler om materiale, risiko, lån og beseirede vakter er ikke endret. Neste mekaniske rettelser trenger versjonering for å bevare historiske utfall.
- Journalgrensen gir trygg stans og eksport, ikke ubegrenset fortsettelse eller import. Validering av svært lange reiser koster fortsatt replay-tid; checkpoints er et eget arbeid.
- Autoriseringens ventetid er avgrenset; allerede startet Redis-transport kan fortsatt fullføre selv om requesten er avbrutt. Det skal ikke føre til provider-kall etterpå.
- Nettleserprøver bruker egne øvingsjournaler og hovedlagringsmarkører. Brukerens produksjonsekspedisjon er ikke lest eller skrevet. WebKit-emulering er ikke en fysisk iPhone-test.
