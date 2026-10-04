# Living Dungeon forbedringer etter den simulerte spillerprøven

Dato: 4. oktober 2026. Denne leveransen følger de seks anbefalingene i [spillerprøven](../living-dungeon-simulated-player-2026-10-04/RESULTAT.md). Endringene retter upresise resultater, lite informative samtaler og unødvendig friksjon. De er ikke dokumentasjon på at menneskelige spillere nå opplever spillet som gripende.

## Status

Alle seks forbedringer er implementert og publisert i `be77200` på [delveworn.app](https://delveworn.app/living-dungeon/campaign), deployment `dpl_35mWSVcwCX56Uf59x4vLWahHnThG`. Den første kodepakken er `ec0e219`; sluttpakken retter de konkrete AI-feilene som prøvene avdekket. Nettstedets oppslag peker til den nye deploymenten. Offentlig nettleserkontroll er fullført: 25 bestått, to bevisst utelatt fordi de gjelder kun desktop. Gamle lagringer er ikke brukt som testdata eller erstattet.

## De seks forbedringene

1. **Resultatet skiller utførte delhandlinger fra oppnådd mål.** En gjennomført overføring eller samtale får ikke lenger en generell «It worked»-overskrift. Kvitteringen viser faktiske endringer sammen med karakterenes svar. Den gjetter ikke spillerens hovedmål med søk etter engelske nøkkelord. Avbrudd og nederlag beholder prioritet, og detaljene viser hele forløpet.

2. **Avslag skal forklare motstanden.** Kampanjens AI-kontekst beskriver karakterenes lokale interesser og handlingsrom. Miss Morgue kan registrere en påstand som en påstand, men kan ikke vitne om arbeid hun ikke så. Instruksjonene ber henne forklare den konkrete innvendingen ved et avslag, uten å finne på obligatoriske tillatelser, gjenstander eller oppgaver. Hun kan fortsatt nekte. At instruksjonene er korrekt sendt, er kontrollert med simulerte providersvar; kvaliteten i nye ekte svar må vurderes separat.

3. **Gary får et sammenhengende motiv og skal reagere på bløffen.** Kampanjekonteksten forklarer at han vil ha kontroll på nøkkelen og en rolig vakt, og kan godta en avtalt frigivelse. Inspektørrollen er et ubekreftet påskudd som han kan utfordre, avvise eller la seg overbevise av. En forespørsel om at Gary beholder nøkkelen, skal ikke stilltiende bli tolket som et ønske om å låne den. Nye taleinstruksjoner gir verken automatisk samtykke eller nye fysiske evner.

4. **Det vesentlige resultatet er synlig med en gang.** Et substansielt sammendrag står ved handlingsfeltet selv når «Last outcome» er sammenfoldet. Skrivefelt og «Try this» er flyttet foran sekundære kontroller, og desktop-oppsettet er strammet inn. Mobilens resultatknapp viser også svaret; lange forløp kan rulles inne i kvitteringen. Det åpnes ikke automatisk et nytt panel over rommet.

5. **Arkivfunnet gir et nytt spor.** En vedlikeholdsmerknad datert shift 18 sier at Thud ble holdt av en spenne som kunne åpnes med brekkverktøy, ikke en vanlig nøkkellås. Opplysningen gir en grunn til å vurdere utstyr før videre ferd. Den forteller ikke hvordan han har det nå, garanterer ikke en senere frigivelse og tildeler ikke spilleren en redningsplikt. Ny kunnskap stopper en eksisterende handlingskø slik at spilleren kan revurdere neste idé.

6. **Kontekstknapper foreslår mer egnede materialer.** Arkivarket og løst tøy anbefales ikke lenger som materiale Milo skal holde en port med. Tydelige støtter, tau, sele og konstruerte støttematerialer beholder relevante forslag. Dette snevrer inn automatiske anbefalinger, ikke spillerens fritekst eller lovligheten av gamle lagrede handlinger.

## Tale og rekkefølge

Gjennomgangen fant to ekstra varianter av samme resultatproblem: Et senere takkesvar fra Milo kunne fortrenge et tidligere avslag fra Witness, og avkorting av et langt svar kunne fjerne den avsluttende setningen «You may not pass.» Begge er rettet i tekstgrunnlaget for opplesning.

NPC-svar tas med som hele, kronologisk ordnede replikker. Når hele utvekslingen ikke får plass i den korte opplesningen, vises en uttrykkelig henvisning til hele svaret fremfor en selektiv eller avkuttet replikk. Konkrete romendringer beholdes i sammendraget. Eksisterende fjerning av «You:» og navn i opplesningen er bevart. Dette er kontroll av tekst og lydbehandlingskode, ikke en prøve av hørbar Marin-tale. Stemmemodell, Marin-oppsett og kvoter er ikke endret.

## Gamle lagringer og dokumentkunnskap

Historiske lesinger med tomt `name` beholder nøyaktig den gamle oppføringen og hendelsen ved replay. Den nye vedlikeholdsmerknaden krever et nytt lesevalg med `name: custody-note` og registreres som det separate faktumet `thud-clasp`. En gammel lagring som allerede har lest dokumentet, lærer derfor ikke den nye opplysningen bakover i tid.

Det nye lesevalget koster ingen tur, endrer ikke Thud eller forhold andre steder og kan ikke duplisere kunnskapen. Kilden må fortsatt være til stede, belyst, intakt og fri. JSON-gjeninnlasting og journalarkivering er kontrollert, og umarkerte gamle ekspedisjoner beholder de testede historiske avtrykkene. Ingen brukerlagringer er brukt i disse kontrollene.

## Automatiske kontroller

| Kontrollgruppe | Dokumentert resultat | Bevis |
|---|---:|---|
| Støtteforslag og historisk Milo-hjelp | 21 av 21 bestått | [support-tests.log](support-tests.log) |
| Kampanjehistorie, kilder, samtalekontekst og kompatibilitet | 42 av 42 bestått | [story-tests.log](story-tests.log) |
| Resultater, sammensatte handlinger, taleutvalg og lydbehandling | 86 av 86 bestått | [outcome-tests.log](outcome-tests.log) |
| Integrasjon mellom eksisterende kampanjeforløp og endringene | 37 av 37 bestått | [integration-tests.log](integration-tests.log) |

Gruppene overlapper. Tallene summeres derfor ikke til et påstått antall unike tester. Ekte AI-svar er ikke erstattet av disse testene.

## Nettleserkontroll og bevart feilbevis

Den utvidede førstehandlingskontrollen ga **5 bestått og 1 utelatt** på desktop Chromium og simulert liten iPhone i WebKit. Den utelatte kontrollen gjelder uttrykkelig desktop-kravet om skrivefelt og knapp innenfor 1265 × 714, og er ikke en påstått mobiltest. Kontrollen dekker synlig resultat med sammenfoldede detaljer og arkivinspeksjon uten feilaktig forslag om papir som portstøtte. [ui-expanded.log](ui-expanded.log)

Den første kontrollen av matoverføring og avvist passasje bestod på desktop, men **feilet på simulert iPhone**: mobilkvitteringen hadde fortsatt en grense på to linjer, slik at avslaget kunne skjules etter matoverføringen. Dette opprinnelige avviket er bevart i [ui-compound-first.log](ui-compound-first.log), med skjermbilde og spor i `compound-browser/`.

Etter at linjegrensen ble fjernet, bestod samme forløp på begge nettleserprofilene: **2 av 2 bestått**. Den siste kontrollen omfatter både fullt synlig avslag og den nye arkivopplysningen. [ui-compound-final.log](ui-compound-final.log)

Sluttbilder:

- [Mat gitt og passasje avslått på simulert iPhone](compound-browser-final/journey-player-compound-gi-f5cd8-veals-the-useful-clasp-clue-small-iphone-webkit/food-and-refusal-closed.png)
- [Arkivets nye spor på simulert iPhone](compound-browser-final/journey-player-compound-gi-f5cd8-veals-the-useful-clasp-clue-small-iphone-webkit/archive-clasp-clue.png)
- [Mat gitt og passasje avslått på desktop](compound-browser-final/journey-player-compound-gi-f5cd8-veals-the-useful-clasp-clue-desktop-chromium/food-and-refusal-closed.png)

## Ekte AI-prøver og rettelser

Fire hovedforespørsler brukte **fem providerforsøk, null TTS**, innenfor avtalt tak på fire hovedforespørsler og åtte providerforsøk. Alle fire faktiske kast og svar er bevart, og **4/4** gratis avspillingskontroller gjenskaper resultatene nøyaktig. De er ikke fire semantisk vellykkede svar: [LIVE_REVIEW.md](LIVE_REVIEW.md) beskriver svakhetene, [live.log](live.log) teller forbruket og [live-replay-tests.log](live-replay-tests.log) dokumenterer avspillingen.

Gary forlangte fortsatt nøkkelretur da han skulle beholde nøkkelen og lovet selv å låse opp Milo. Det gamle nøkkellånseksemplet er derfor fjernet fra kampanjeinstruksjonene. De nye instruksjonene overstyrer de gamle eksemplene, og et smalt vern stopper den observerte, ustøttede handlingen i nye svar. Garys legitime myndighet til å godkjenne frigivelse er fortsatt tillatt. En rettelse kan bare endre NPC-replikken; den kan ikke flytte nøkkelen eller endre spillerens handling uten samtykke. Gjentatt feil etter én rettelse avvises uten utførelse eller caching.

Witness lovet en rapport som ingen mekanikk opprettet, og sa senere at døren var åpen etter at hun selv hadde lukket den. Instruksjonene skiller nå klart mellom lokalt samtaleinnhold og støttede rapporter, samt mellom én døråpning og fortsatt samarbeid. Den eksisterende kontrollen av sluttstatus fanger den eksakte «already open»-feilen før utførelse. **11/11** kontroller bestod i [passage-claim-tests.log](passage-claim-tests.log).

Den siste kontrollen av kampanje, servicepåstander og dialog bestod **60/60**, inkludert tidligere historieprøver: [story-final-tests.log](story-final-tests.log). Sluttkontrollen av resultatvisning bestod **36/36**: [outcome-final-review-tests.log](outcome-final-review-tests.log). Gruppene overlapper de tidligere tallene. En senere typekontroll fant en feil import i den nye testen; importen er rettet, testene krever nå at instruksjonsblokkene faktisk finnes før de måler rekkefølge, og **7/7**, full TypeScript og lint er kontrollert igjen: [service-import-fixed-tests.log](service-import-fixed-tests.log), [service-import-fixed-typecheck.log](service-import-fixed-typecheck.log). Den opprinnelige byggfeilen er bevart i `build-release.log`.

**Den siste prompt- og verneendringen er ikke prøvd med en ny betalt AI-runde.** Den er kontrollert mot de konkrete innfangede feilene og med simulerte providersvar. Det gir bevis for vernet og instruksjonene, ikke en garanti for kvaliteten i enhver fremtidig improvisert replikk. Nye modeller, kvoter, stemmeinnstillinger eller fysisk Gary-frigivelse er ikke innført.

## Samlet nettleser- og publiseringskontroll

Den bredere lokale nettleserkjøringen ga 24 bestått, tre feil og tre bevisst utelatte ekte taleprøver. Alle tre feil gjaldt samme gamle tekstforventning i køtesten. Den nye arkivopplysningen skulle med rette nevne spenne og utstyr. Testen er rettet og skjerpet til å kreve at både gammel og ny kunnskap følger neste forespørsel; **3/3** profiler bestod etterkontrollen. [Opprinnelig kjøring](ui-regression.log) · [Etterkontroll](ui-queue-final.log).

Typekontroll, målrettet lint og siste produksjonsbygg består. [Bygg](build-verified.log) · [Deployment](deploy-verified.log) · [Publisering](promote.log) · [Offentlig versjonsoppslag](public-deployment.log).

**Offentlig sluttkontroll: 25 bestått, 2 bevisst utelatt** på desktop Chromium, Android Chromium og simulert liten iPhone i WebKit. De to utelatte tilfellene er desktop-kravet om første skrivefelt innenfor 1265 × 714; de er ikke manglende mobilutfall. Kontrollen bekrefter blant annet hele mat-/avslagskvitteringen, en synlig første handling, arkivsporet, bevaring av andre syntetiske lagringsplasser, avbrudd, køpause og fortsatt riktig kunnskap etter gjeninnlasting. Alle AI- og taleendepunkter var avskåret i disse separate nettleserøktene. [Kjørelogg](public-browser.log) · [Publisert mobilvisning](public-mobile-result.png) · [Publisert desktop-åpning](public-desktop-first-action.png).

## Gjenstående menneskelige kontroller

Fysisk iPhone, mikrofon, hørbar Marin-tale, VoiceOver og uavhengige førstegangsspillere er **ikke testet**. Den eksisterende menneskeprotokollen er fortsatt riktig neste steg for å vurdere faktisk engasjement. De seks bestilte kodeforbedringene krever ingen ny funksjonsønskeliste for å regnes som implementert.
