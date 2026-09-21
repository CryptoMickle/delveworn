# The Living Dungeon — gjennomgang og arbeidsdokument

**Dato:** 21. september 2026  
**Grunnlag:** `d80933b` på `codex/mind-beneath`  
**Status:** LD-01–34 er rettet, kontrollert og publisert på delveworn.app. Siste kodeversjon er `88b119b`, med bevisst inspeksjon, nærportretter og to nye vitnefigurer. UX-01–04 har en første implementasjon; brukertest med nye spillere gjenstår.

**Mål:** Spilleren skal forstå sine egne valg, stole på informasjonen og oppleve at Rook og fangehullet reagerer på det som faktisk skjer.

## Ny oppfølging — bevisst inspeksjon og tydelige ansikter

De siste tre mobilbildene viste en feil som fortsatt stod igjen: Milo var forhåndsvalgt, selv om spilleren ikke hadde undersøkt ham. De viste også at små helfigurer gjorde andre inspeksjoner mindre lesbare enn Milos portrett.

| Sak | Retting | Kontroll |
|---|---|---|
| LD-31 | Ingen figur er valgt ved første åpning, omstart, ny leksjon eller nytt rom i hovedspillet. Inspeksjonen åpnes først etter et uttrykkelig valg. | Tomt kort/valg ved oppstart og omstart; Kevin velges eksplisitt etter romskifte; å åpne tutorial endrer ikke lagret ekspedisjon |
| LD-32 | Alle figurinspeksjoner bruker nærbilder av ansikt og skuldre i samme ramme som Milo. Gary, øvrige vakter, Echo, Kevin, Nell og spilleren beholder sin etablerte grafikk og identitet. Kevin har samme nærportrett i tjenestekortet. | Visuell gjennomgang av hele persongalleriet; inspeksjon og Kevins tjenester på PC, Android og iPhone |
| LD-33 | Rapporterende vitne og «The Last Witness» har egne illustrasjoner: lilla skriver/budbringer med rapporthylster, og en bekymret fange i turkis vest. Begge har helfigur på kartet og nærportrett i inspeksjonen. | Egne illustrasjoner og riktige valgte kort i leksjon 4, også på liten iPhone; rapportene fungerer videre |
| LD-34 | Leksjonens «Examine»-knapper flytter fokus til inspeksjonen. Spilleren slipper å lete etter ny informasjon over knappene på mobil. | Fokus, synlighet, tastaturvalg, berøring og omstart på tre enhetsoppsett |

**Kontroll:** 407/407 enhets- og motortester. 32 ulike nettleserkontroller bestått totalt: 12 tutorial-/kontrolltester og 20 kontroller av hovedspillets første redning, romskifte, gjenåpning, grafikk, bevegelser og Kevins tjenester. Første hovedspillserie ga 12 bestått og 8 feil: fire forventet automatisk Kevin-inspeksjon som nå er fjernet; fire forventet at en lukket rapportkanal forsvinner, i strid med LD-24. Testene velger nå Kevin eksplisitt og kontrollerer den synlige kanalens lukkede tilstand. Ny serie ga 6 bestått og 5 feil: fire testforventninger krevde karttekst med kartforklaringen slått av; én avdekket at iPhone ikke rullet til et kort som allerede hadde fokus. Det siste er rettet med eksplisitt rulling. Alle de siste sju kontrollene av fokus, omstart og Kevins lukkede kanal består. Ingen spillregler eller lagringsformat er endret. Typekontroll, lint og diffkontroll bestått.

Endelig kontroll: [fokus og Kevins rapportvei — 7/7](audit/living-dungeon-2026-09-21/portraits/final-focus-and-kevin.log).

Bevis: [samlet portrettkontroll](audit/living-dungeon-2026-09-21/portraits/cast-portraits.png), [Gary på iPhone](audit/living-dungeon-2026-09-21/portraits/gary-iphone.png), [vitnet på iPhone](audit/living-dungeon-2026-09-21/portraits/witness-iphone.png), [fangen på iPhone](audit/living-dungeon-2026-09-21/portraits/last-witness-iphone.png), [tutorial og kontroller](audit/living-dungeon-2026-09-21/portraits/tutorial-and-controls.log), [første hovedspillserie](audit/living-dungeon-2026-09-21/portraits/main-game-first-pass.log), [rettede forventninger og fokus](audit/living-dungeon-2026-09-21/portraits/selection-and-main-game.log), [enhetstester](audit/living-dungeon-2026-09-21/portraits/unit-tests.log).

De to nye bildene er laget med det innebygde bildegenereringsverktøyet: [vitnet](frontend/public/characters/witness-scribe-v1.png) og [The Last Witness](frontend/public/characters/last-witness-v1.png). [Fullstendige bildeprompter og opphav](audit/living-dungeon-2026-09-21/portraits/art-prompts.md). Den midlertidige portrettoversikten ble fjernet etter visuell kontroll; den publiseres ikke som en spillrute.

**Produksjon:** `88b119b` er publisert som `dpl_Gk9bRzoWu6Ezw8qj6axWHfaWAcb5`, **Ready**, med `delveworn.app` som alias. Fast versjon: [delveworn-d9sgg7dus-crypto-mickle.vercel.app](https://delveworn-d9sgg7dus-crypto-mickle.vercel.app/living-dungeon/tutorial). Produksjonsbygget bestod; oppgitt byggetid 37 sekunder. I en egen øvingsrunde på domenet er tomt førstevalg, Garys nærportrett og fokus, Milos redning, Nells nærportrett og begge vitnefigurenes kartgrafikk og inspeksjoner kontrollert. Det ble brukt en forberedt redning, ikke en ny AI-forespørsel. Hovedekspedisjonen ble ikke berørt. Bevis: [Gary i produksjon](audit/living-dungeon-2026-09-21/portraits/production-gary.png), [vitnet](audit/living-dungeon-2026-09-21/portraits/production-witness.png), [fangen](audit/living-dungeon-2026-09-21/portraits/production-last-witness.png), [publiseringslogg](audit/living-dungeon-2026-09-21/portraits/deployment.log).

## Oppfølging etter nye mobilbilder — navn, sammenheng og kort

Brukerens to nye bilder viste at den første gjennomgangen ikke fanget opp all forvirring. Spesielt var riktig innhold i inspeksjonen ikke nok når leksjonsmålet fortsatt lå i samme kort. Alle de 12 oppfølgingspunktene er rettet og publisert. Kodeendringene ligger i `9e86f5d` og `1bb4814`.

| Sak | Problem og retting | Kontroll |
|---|---|---|
| LD-19 | «Nameless Scribe» dukket opp uten identitet. Arkivfangen er nå **Nell Quill**, med egen illustrasjon, rolle, bakgrunn og replikk. Navnet følger kart, inspeksjon, planer, historikk og AI-kontekst. | Navnekartlegging og lagringskompatibilitet; tutorial og bildelasting |
| LD-20 | Rapportkanalens kort så ut til å eie redningsmålet. Objektinformasjon ligger nå bare under kartet; leksjonsmål har et eget kort med tydelig overskrift. | Valg av Milo, Gary, lys, kanal og dekning; uavhengige kort verifisert |
| LD-21 | Skifte av øvingsrom introduserte ikke nye figurer. Leksjon 3 sier hvem Nell og Gribnob er, og at Milo er trygg. Leksjon 4 skiller vitnet fra fangen. | Full gjennomspilling på PC, Android og iPhone |
| LD-22 | «Restart» brøt forbindelsen mellom kartet og neste beslutning på mobil. Flyttet etter leksjonskortet. Tomme meldinger tar ikke plass. | Rekkefølge målt i nettleseren; mobilbilder |
| LD-23 | Hovedspillet hadde to inspeksjoner og to sett objektknapper. Samlet i ett kartnært kort; fjernet den ekstra objektlisten som kunne endre informasjon langt unna på mobil. | Ett navn/kort for valgt Gary; berøring og tastatur |
| LD-24 | Slukket lys og lukket kanal forsvant fra kartet. Begge forblir synlige, dempes og merkes **LIGHT OUT / CLOSED**, og kan inspiseres. | Gjennomspilling av redning og stengt rapportvei |
| LD-25 | Milo og Kevin hoppet over fangers helse, beskyttelse og tidsfrist. Alle fanger får faktisk tilstand; etter fristen forklares pågående skade i stedet for «0 turns until». | Regresjon for skadet, beskyttet, frigitt og død fange |
| LD-26 | Korrigeringsknappen kunne oppfattes som en redning. Teksten sier nå at Nell fortsatt er bundet, hva skjoldet betyr, og at neste steg fullfører redningen og hopper videre. | Korrigeringsscene og videreføring |
| LD-27 | Echo-sammenligningen gjenga faste skadetall. Viser nå resultatene fra spillerens faktiske forsøk, beholdt gjennom sammenligningsomstarter. | Begge angrep og låst fullføring før begge er prøvd |
| LD-28 | «Connect another object» skjulte den eksisterende planen. Velgeren beholder nå planen, viser valgt objekts handlinger, og utvidelsen beholder planens målregel. | Utvidelse av eksisterende plan etter sletting; ingen gamle handlinger kommer tilbake |
| LD-29 | Hjelpetekst ga uklare løfter: cover skjuler ikke automatisk; alle knapper handler ikke umiddelbart; tidlige rapporter venter. Disse forskjellene forklares der de brukes. Tastaturhjelp skjules på smale/berøringsskjermer. | Kontroll mot spillreglene, visningskontroll og kontrolltest |
| LD-30 | Ved romskifte kunne nettleseren kort beholde forrige roms dekodede figur/bakgrunn mens nye bildefiler lastet. Kartets visning opprettes nå på nytt for hvert rom. | Oppdaget i produksjonskontrollen; ny full tutorialkontroll etter retting |

**Lagringer:** Kun visning, presentasjonsidentitet og planredigering er endret. Historiske navn og spillmotorens regler er beholdt. Nell erstatter arkivfangens visningsnavn; hun erstatter ikke Milo eller vitnet som sender rapporter.

**Kontroll:** 407/407 enhets- og motortester. 32 ulike nettleserkontroller bestått fordelt på PC, Android, liten iPhone og iPhone 11 Pro. Første serie: 12/12. Utvidet serie: 15 bestått, fire forventninger til den fjernede dobbeltknappen «Distract ＋» feilet. Kontrollene ble oppdatert til den gjenværende, tydelig merkede «Plan: Distract»; ny serie med disse fire og fire planutvidelseskontroller bestod 8/8. De tre tutorialgjennomspillingene er gjentatt med Nells endelige grafikk. Typekontroll, lint og diffkontroll bestått. Automatiske AI-svar i denne runden er simulerte; ingen ny modellkvalitetsmåling påstås. Produksjonsbygg bestått. Den siste rettingen av romskifte er i tillegg kontrollert med tre nye komplette tutorialgjennomspillinger (PC, Android og liten iPhone), alle bestått.

Logger for utvidelsen: [hovedspill og endelig grafikk](audit/living-dungeon-2026-09-21/clarity/expanded-browser-tests.log), [rettede forventninger og planutvidelse](audit/living-dungeon-2026-09-21/clarity/planning-and-input-tests.log).

Bevis: [mobilkort](audit/living-dungeon-2026-09-21/clarity/conduit-and-lesson-mobile.png), [Nell og Gribnob på liten iPhone](audit/living-dungeon-2026-09-21/clarity/nell-correction-iphone.png), [enhetstester](audit/living-dungeon-2026-09-21/clarity/unit-tests.log), [tutorial og kontroller](audit/living-dungeon-2026-09-21/clarity/tutorial-and-controls.log).

Nells bilde er laget med det innebygde bildegenereringsverktøyet og lagret som [nell-quill-v1.png](frontend/public/characters/nell-quill-v1.png). [Full bildeprompt](audit/living-dungeon-2026-09-21/clarity/nell-art-prompt.md).

### Produksjonskontroll av oppfølgingen

Endelig publisert kode: `1bb4814`. Vercel bekrefter produksjon **Ready**, med domenet `delveworn.app` på `dpl_9X6UV976iv9oume9KpaQ8CANyx1M`. Fast versjon: [delveworn-n3q299lun-crypto-mickle.vercel.app](https://delveworn-n3q299lun-crypto-mickle.vercel.app/living-dungeon/tutorial). Bygget bestod på 37 sekunder. Første publiseringsforsøk ble avvist med «Not authorized»; prosjekt- og teamtilgangen ble kontrollert, og publiseringen lyktes med eksplisitt `crypto-mickle`-team. Ingen tilgangsendring var nødvendig.

I en egen øvingsrunde på produksjonsdomenet ble kanalvalget kontrollert mot det separate leksjonskortet. En forberedt redning ble godkjent og fullført: Milo fri på tur 13, helse 40 og energi 14. Slukket lys stod fortsatt på kartet. Videreføring til leksjon 3 viste Nell med riktig navn, ny grafikk, helse og forklaring, adskilt fra Gribnobs skjold og leksjonens korrigering. Etter siste publisering ble siden lastet på nytt, og Gary/kanal ble valgt på nytt for å bekrefte korrekt inspeksjon og separat mål. Brukerens hovedekspedisjon ble ikke berørt.

Bevis: [Nell i produksjon](audit/living-dungeon-2026-09-21/clarity/production-nell.png), [Nells tekst og roller](audit/living-dungeon-2026-09-21/clarity/production-nell.txt), [siste domenekontroll](audit/living-dungeon-2026-09-21/clarity/production-final.txt), [bygge-/publiseringslogg](audit/living-dungeon-2026-09-21/clarity/deployment-final.log), [produksjon og domene](audit/living-dungeon-2026-09-21/clarity/production-final-inspect.log), [romskiftekontroller](audit/living-dungeon-2026-09-21/clarity/room-transition-tests.log).

## Endringsoversikt og sluttkontroll

De 18 feilene er rettet i arbeidsgrenen. Kontrollen under er bestått før publisering. Designarbeidet har fått en første implementasjon; det er ennå ikke prøvd i en blind brukertest.

| Sak | Endring | Kontroll |
|---|---|---|
| LD-01 | Spillerens valgte handlinger er skilt fra beregnet gange. Sletting oppdaterer ruten; neste plan starter rent | Nettlesertest av sletting, utvidelse og ny plan etter utførelse |
| LD-02 | Siste lærbare redning beholdes gjennom gange, inspeksjon, venting og en enkelt handling som ikke kan huskes. En ny lærbar sekvens erstatter den; romskifte avslutter muligheten | Regresjonstest inkludert gjenåpning |
| LD-03 | Romvelgeren får kun leverte rapporter/hypoteser og tillatte romfamilier. Private felt er fjernet også fra skjema og hurtiglagringsnøkkel | Hele provider-forespørselen sammenlignes for ulike private tilstander |
| LD-04 | Misforståelsen krever relevant regel og faktisk fredelig redning. Voldelig/unnvikende spill får faktabaserte replikker. Feil regel kan ikke korrigere misforståelsen | Tester av fredelig, voldelig og unnvikende forløp, samt korrigering |
| LD-05 | Plan first er standard. Act now velges eksplisitt. Gulvklikk viser alltid rute; feil rekkevidde gir beskjed. Ny plan kan ikke skjules bak en pågående plan | Gjennomspilling og tastatur-/gulvkontroller |
| LD-06 | Gratis inspeksjon bevarer godkjent plan og posisjon i sekvensen, og pauser avspillingen | Test av fortsettelse og gjenåpning |
| LD-07 | Felles inspeksjonsfunksjon i tutorial og hovedspill; rolle, helse, frigjøring, død, lys, rapporter og Echo-forsvar følger tilstanden | Figurtester og manuell kontroll |
| LD-08 | Forslag og veiledning følger lysets og vaktens faktiske tilstand, også i vitnerommene | Kodekontroll og motortest |
| LD-09 | Forside og aktnavn introduserer Rook; nye romtekster omtaler følgesvennen. Gamle fakta oversettes i visningen | Forsidetesten og gjennomspilling |
| LD-10 | Synskartet bruker samme skjulestatus som observasjonene. Status ved brettet forklarer skjuling | Isolert reproduksjon og kodekontroll |
| LD-11 | Rooks egne valg og resonatorbruk får egne energilinjer. Gange belastes ikke disse kostnadene | Årsak og totalsum kontrolleres i regresjonstest |
| LD-12 | Varsel om vitnebevegelse krever faktisk bevegelse mot rapportering. Frigitte/døde fanger utløser ikke fristvarsel | Test av gratis inspeksjon og kodekontroll |
| LD-13 | Historikk og rapporter bruker rommets turnummer | Test mot faktisk rominngang |
| LD-14 | Begge Echo-angrep må prøves. Avslutningen sammenligner skade og kostnader | Nettlesertest kontrollerer låst fullføring etter første angrep |
| LD-15 | 40 forespørsler forklares synlig. Bakgrunnsvalg bruker ikke denne telleren. AI og lagring deler grensen 12 000 journalposter / 4 MB UTF-8 | Grensekontroller; ikke belastningstestet ved maksimal journal |
| LD-16 | Avklaringer beholder teksten. Endring av teksten avbryter forespørselen og forkaster sent svar | Ny nettlesertest |
| LD-17 | Figurer får tastaturfokus og Enter/mellomrom. Merket objektvelger gir et alternativ til små trykkflater | Nettlesertest av tastatur, velger og uendret turnummer |
| LD-18 | Over 16 valgte handlinger eller 48 beregnede steg gir synlig avslag. Ingen del utføres; spillerens bestilling beholdes | Test av begge grenser |

**Lagringer:** Ny versjon 5 (`mind-beneath-4`) spiller tidligere handlinger med sine opprinnelige regler og bruker rettingene fra den lagrede overgangen. Versjon 4-reglene er bevart i `legacy-v4`. Tester dekker versjon 2, 3 og 4, også en godkjent plan midt i utførelsen. Historiske misforståelser omskrives ikke bakover i tid.

**Designstatus:** UX-01 tilbyr skjult redning og beskyttelse som to tidlige valg, åpner egen tekst i første rom og lar tutorialspilleren bygge en plan via objektene. UX-02 viser målutfall, helse, energi med årsak, reaksjoner og leverte rapporter; observasjoner vises separat. UX-03 gir vaktene navn/art på brettet, skiller Echo-bossen fra Milo-kopien og resonatoren fra bjellen. Flere øvrige fanger deler fortsatt grafikk; egne portretter er et senere innholdsarbeid. UX-04 samler objektvalg, tilstand og handlinger rett under brettet, og fjerner gjentatt inspeksjonstekst under kortet.

**Sluttkontroll:** 406/406 enhets- og motortester bestått. 65/65 nettlesertester bestått på PC, Android og to iPhone-oppsett (9,2 minutter), pluss 3/3 nye kontroller av Plan first/Act now, gratis inspeksjon og forhåndsvisning på PC, Android og liten iPhone. Totalt **68/68 nettlesertester**. Typekontroll, kontroll av endrede filer og produksjonsbygg bestått. De automatiserte AI-testene bruker simulerte leverandørsvar. Etter brukerens eksplisitte produksjonsgodkjenning ble versjonen publisert og kontrollert med virkelige AI-svar, som beskrevet nedenfor.

Logger: [Enhetstester](audit/living-dungeon-2026-09-21/after/unit-tests.log), [nettlesertester](audit/living-dungeon-2026-09-21/after/browser-tests.log), [styringskontroll](audit/living-dungeon-2026-09-21/after/controls-tests.log), [produksjonsbygg](audit/living-dungeon-2026-09-21/after/build.log).

**Etter-bevis:** [Reproduksjoner etter retting](audit/living-dungeon-2026-09-21/after/probes.json), [objektvalg og handlinger på mobil](audit/living-dungeon-2026-09-21/after/mobile-board-actions.png), [egen redningsplan med konsekvenser](audit/living-dungeon-2026-09-21/after/own-rescue-preview.png). Før-bilder og opprinnelige feilbeskrivelser er beholdt nedenfor.

### Publisering og kontroll på delveworn.app

Publisert 21. september 2026 til [delveworn.app](https://delveworn.app/living-dungeon/tutorial). Vercel bekrefter `READY` og at domenet peker til `dpl_7TtGpZjyQJ3MtxcQcfE6zAKH5hYw`. Fast versjonsadresse: [delveworn-3hznhmals-crypto-mickle.vercel.app](https://delveworn-3hznhmals-crypto-mickle.vercel.app/living-dungeon/tutorial).

Kontrollert i en egen tutorialrunde i den integrerte nettleseren:

- Valg av Gary viser Garys navn, helse og forklaring i både objektkortet og introduksjonen.
- Den tidligere forespørselen om å skjule seg, ringe bjellen og angripe vakten fikk en faktisk AI-avklaring: angrepet bryter regelen om å skåne Gary. Spillerens tekst ble beholdt.
- Revidert forespørsel om å slukke lyset, distrahere Gary med bjellen og frigjøre Milo ga en AI-plan med 12 steg. Forhåndsvisningen viste Milo fri, helse 40 → 40 og energi 16 → 14, med bjellen som energikostnad.
- Planen ble godkjent og utført. Resultatet ble Milo fri på tur 12, helse 40 og energi 14. Redningen kunne deretter huskes som «My first rescue».
- AI-romvelgeren ble kontrollert separat gjennom det publiserte spill-API-et med en egen testrunde: HTTP 200, `source: ai`, romfamilie `archive`, uten feil. Testen kontrollerer at det endrede AI-skjemaet også fungerer hos den virkelige leverandøren.

Dette er konkrete produksjonsstikkprøver, ikke en full modellkvalitetsmåling eller en ny blind brukertest. Brukerens hovedekspedisjon ble ikke brukt til disse testene.

Bevis: [AI-avklaring](audit/living-dungeon-2026-09-21/after/production-clarification.txt), [AI-plan i nettleseren](audit/living-dungeon-2026-09-21/after/production-ai-plan.png), [utført redning](audit/living-dungeon-2026-09-21/after/production-rescue.txt), [romvelger](audit/living-dungeon-2026-09-21/after/production-director.json), [publiseringslogg](audit/living-dungeon-2026-09-21/after/deployment.log), [bekreftet domene](audit/living-dungeon-2026-09-21/after/production-inspect.log).

### Navn og roller

| På brettet | Hvem/hva | Spillerens forståelse |
|---|---|---|
| YOU | Spilleren | Du bestemmer og utfører handlingene |
| Rook, feen ved spilleren | AI-følgesvenn | Foreslår, husker og kan misforstå |
| MILO / BOUND eller FREE | Milo Wrongturn | Kartografen som skal reddes |
| GARY / GOBLIN | Gary | Vakten du kan lure, distrahere eller angripe |
| KEVIN / BOUND eller FREE | Quartermaster Kevin | Redningen gir senere tjenester |
| ECHO / BOSS | Your Perfect Echo | Forsvar formet av leverte rapporter |
| MILO ECHO / BOUND eller FREE | Milo’s Echo | Den fangne kopien, adskilt fra bossen |
| RESONATOR | Shadow Resonator | Alternativ til bjellen når Echo har lært en felle |
| SOUND | Bjelle | Distraksjon; inspeksjonen varsler hvis den er fanget |

## Opprinnelig vurdering før retting

Spillet kan gjennomføres, og flere av de siste forbedringene fungerer. Problemet er større enn enkelttekster: planbyggeren, inspeksjonen, veiledningen og historiefortellingen bruker ikke alltid samme bilde av situasjonen. En spiller som følger den anbefalte ruten, møter færre problemer enn en som begynner å eksperimentere selv.

**Vi bør beholde ideen med Rook og et fangehull som lærer gjennom vitner. Før vi legger til flere systemer, må egne handlinger bli like pålitelige og forståelige som den ferdige redningsruten.**

De viktigste funnene:

1. Planbyggeren kan gjenbruke allerede utførte eller slettede handlinger, slik at en ny plan blir ugyldig.
2. En vellykket redning kan slutte å være tilgjengelig for læring etter en vanlig gåplan til trappen.
3. AI-en som velger neste rom får private lærdommer i forespørselen, selv om fortellingen lover at fangehullet bare kjenner leverte rapporter.
4. Rooks første misforståelse kan beskrive en fortid som aldri skjedde, og overskrive en helt annen regel spilleren valgte.
5. Tutorialen lærer at handlinger forhåndsvises, mens samme type knapp i hovedspillet kan handle umiddelbart avhengig av avstand.

Det siste punktet er et problem med samspillet mellom design og implementasjon, ikke en påstand om at direkte styring i seg selv er feil.

## Hva som er undersøkt

| Område | Kontroll |
|---|---|
| Inngang fra forsiden | Modusvelger og teksten som introduserer Living Dungeon; nettlesertest og kildekode |
| Alle fem tutorialleksjoner | Manuelt i den integrerte nettleseren; eksisterende tester sammenligner både rapportvalg og bossangrep |
| Hovedspillets egne valg | Manuelt: velge objekter, slukke lys, bygge/redigere plan, bruke Storm både med og uten forhåndsvisning |
| Første ekspedisjon og fortsettelsen | Automatisert nettlesergjennomspilling gjennom Echo og videre; motortester gjennom 24 rom og tre Echo-møter |
| Rook, læring og minner | Kodegjennomgang, eksisterende tester og nye isolerte reproduksjoner |
| Vitner, rapporter og bossforsvar | Kode, tutorial, gjennomspilling og kontroll av AI-ens faktiske forespørselsinnhold med en simulert leverandør |
| Kevin og tjenester | Eksisterende nettlesertester for både potion og stengt rapportvei, inkludert gjenåpning |
| Lagring og gamle ekspedisjoner | Eksisterende replay-/migreringstester, lagringsgrenser og håndtering av konflikt gjennomgått |
| Mobil og tastatur | Eksisterende tester på Android og iPhone/WebKit, inspeksjon av skjermbilder og kontrollenes implementasjon |

Den manuelle hovedspilltesten brukte en separat lokal opprinnelse (`localhost`), adskilt fra brukerens ekspedisjon på `127.0.0.1`. Tutorialen bruker egne øvingsrunder. Ingen ny forespørsel ble sendt til den virkelige OpenAI-tjenesten i denne gjennomgangen. AI-feil, forsinkede svar og kontroll av private data ble testet med simulerte svar. Dette er derfor ikke en ny måling av modellkvalitet eller tilgjengelighet i produksjon.

**Bevisnivåer:** *Nettleser* = observert i grensesnittet. *Reproduksjon* = gjenskapt med gyldige handlinger i en separat spillrunde. *Kode* = konkret implementasjon bekreftet, men ikke hele yttertilfellet gjennomspilt manuelt. *Design* = begrunnet forbedring, ikke presentert som en teknisk feil.

**Prioritet:** P1 før neste seriøse brukertest/demo; P2 før vi utvider spillinnholdet; P3 videre forbedring. Ingen P0-krasj eller bekreftet tap av brukerens eksisterende lagring ble funnet.

Kildehenvisninger med `mind/` og `tutorial/` viser til mapper under `frontend/app/living-dungeon/`. Henvisninger med `app/` viser til `frontend/app/`.

## Arbeidskø: bekreftede feil og inkonsistenser

Funnbeskrivelsene bevarer situasjonen før retting. Statuslinjene gjelder oppfølgingen. Se endringsoversikten og sluttkontrollen øverst.

### LD-01 · P1 · Nye planer gjenbruker gamle og slettede handlinger

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Nettleser + kode. To varianter av samme synkroniseringsproblem.

**Gjenskap A:** Slukk lykten gjennom objektets «Extinguish the light ＋», og utfør planen. Velg deretter bjellen og «Distract ＋». Den nye planen inneholder både slukking og distraksjon. Meldingen blir «The light is already out», og utførelse er deaktivert.

**Gjenskap B:** Fjern slukkingen med ×. Planen blir mulig. Velg «Connect another object», deretter Milo og «Release ＋». Den slettede slukkingen kommer tilbake.

**Årsak:** `connections` beholdes etter utførelse. Sletting endrer `plan.steps`, mens utvidelse bygger fra den gamle `connections`-listen.

**Rett:** Én felles representasjon av handlingene spilleren faktisk har valgt. Tøm den etter avsluttet/avbrutt plan. Endringer må også oppdatere bevegelse og forhåndsvisning.

**Ferdig når:** Ny handling etter en utført plan starter rent; slettede steg forblir slettet etter utvidelse; ruten beregnes på nytt; hele redningen kan bygges objekt for objekt uten skjulte gamle valg.

**Hvor:** `mind/client.tsx`: `dispatch`, `choosePlan`, ×-knappen, objektknapper og «Connect another object». [Skjermbilde A](audit/living-dungeon-2026-09-21/01-stale-plan.png), [skjermbilde B](audit/living-dungeon-2026-09-21/02-deleted-step-returns.png).

### LD-02 · P1 · Rook mister muligheten til å huske en redning etter at spilleren går videre

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon + kode (`lostManeuver` i bevisfilen).

**Gjenskap:** Utfør den vanlige redningen. Den kan nå lagres som manøver. Utfør en gåplan til trappen før du lagrer. `canSaveManeuver` går fra `true` til `false`, og den siste sekvensen består bare av gange.

**Konsekvens:** En naturlig handling etter at målet er løst sletter læringsmuligheten. I tutorialen kan dette også tvinge spilleren til å starte scenen på nytt for å fortsette med «Remember my rescue».

**Rett:** Bevar siste lærbare sekvens uavhengig av transport, inspeksjon og tomme venteturer. Avklar hvor lenge den beholdes over romskifte.

**Ferdig når:** Redningen kan huskes etter at spilleren går til trappen, undersøker noe eller tar en pause; en ny lærbar sekvens kan erstatte den med en forståelig regel.

**Hvor:** `mind/engine.ts` — fullføring av `step`, `lastSequence`; `mind/planning.ts` — `canSaveManeuver`.

### LD-03 · P1 · Romvelgeren får private lærdommer

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon av den faktiske forespørselsbyggingen med simulert leverandør (`directorInput`).

**Faktisk:** En `director`-forespørsel inneholder `privateRelic.principles`, manøvrer og spillerressurser sammen med `antagonistKnowledge`. Testen viste en privat regel i innholdet selv med **null leverte rapporter**. Instruksen ber modellen ignorere privat kunnskap, men kunnskapen er likevel tilgjengelig.

**Konsekvens:** Den lovede informasjonsgrensen er ikke håndhevet for AI-valg av neste rom. Dette beviser ikke at en bestemt boss har jukset: dagens deterministiske bossforsvar beregnes fortsatt fra rapporter.

**Rett:** Egen, begrenset forespørsel for romvelgeren med kun tillatt fangehullskunnskap og nødvendige scenariobegrensninger. Rooks planlegger kan fortsatt få hennes private kunnskap.

**Ferdig når:** To runder med identiske offentlige rapporter, men ulike private regler/manøvrer, gir identisk innhold til romvelgeren. Test innholdet, ikke bare instruksen til modellen.

**Hvor:** `mind/ai.server.ts` — felles `context`; `mind/knowledge.ts` — `dungeonKnowledge`.

### LD-04 · P1 · Rook kan «lære» av en oppdiktet fortid

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon (`scriptedMisunderstanding`).

**Gjenskap:** Velg «Survive when no one else pays». Drep vakten med Storm i både første og andre rom, frigjør fangene og gå videre. I rom tre sier Rook: «No one died last time». Overlevelsesregelen blir samtidig omskrevet til at det holder at ingen dør, med virkeområde `always`.

**Konsekvens:** Læringens viktigste demonstrasjon motsier spillerens handlinger og valgte regel. Spilleren får dårlig grunn til å tro at valgene betyr noe.

**Rett:** Misforståelsen må velges ut fra faktiske eksempler og den relevante regelen. En eksplisitt forberedt tutorialscene kan være fast; en personlig ekspedisjon må følge sin egen historie.

**Ferdig når:** Fredelig, voldelig, unnvikende og overlevelsesorientert spill gir forklaringer som kan spores til hendelser som faktisk fant sted. Ingen irrelevant regel overskrives for å passe en fast replikk.

**Hvor:** `mind/engine.ts` — `descend`, `index === 2`; `mind/catalogue.ts` — tredje roms replikk.

### LD-05 · P1 · Samme kontroll kan bety «vis plan» eller «gjør det nå»

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Nettleser + kode. Storm fra utenfor rekkevidde åpnet en plan; neste klikk, da spilleren var nær nok, brukte umiddelbart en tur og fire energi. Tutorialens bevegelse går alltid via forhåndsvisning. I hovedspillet skjer ett felt med gange umiddelbart, mens et fjernt felt åpner en plan.

**Konsekvens:** Tutorialen etablerer en forventning om godkjenning som ikke gjelder i hovedspillet. «Direct actions always happen immediately» i bunnteksten er også upresist: rekkevidde avgjør om det åpnes en plan.

**Rett:** Velg en tydelig modell. Anbefaling: klart adskilte «Planlegg» og «Gjør nå»-kontroller, der tutorialen lærer begge. Vis mål, turbruk og kostnad der man trykker.

**Ferdig når:** Spilleren kan forutsi om et trykk endrer verden før de trykker, både nær og langt unna, på mobil og med tastatur.

**Hvor:** `mind/client.tsx` — `direct`, `onTile`, `handleKey`; `tutorial/tutorial-client.tsx` — `move`.

### LD-06 · P2 · Gratis inspeksjon kan avbryte en godkjent plan

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon (`examineCancelsPlan`) + kode. Godkjenn en plan, og bruk hovedspillets «Examine». Planen blir fjernet, selv om ingen tur går. Meldingen forteller bare at objektet ble undersøkt.

**Rett:** Skill inspeksjon fra handlinger som bevisst erstatter planen. Hvis en plan må avbrytes, skal resultatet være uttrykkelig og gjennomgående.

**Ferdig når:** En pause for å lese om Gary beholder gjenværende plan og fremdrift. «Stop and improvise» er den tydelige måten å forkaste resten på.

**Hvor:** `mind/engine.ts` — `case "act"` setter `activePlan = null`, også for `OBSERVE`.

### LD-07 · P2 · Inspeksjonen kjenner ikke figurens aktuelle rolle og tilstand godt nok

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Nettleser + kode. I siste tutorialleksjon viser klikk på Echo den samme generelle teksten som for den første vakten: «The guard can see nearby actions…». Kortet forklarer ikke bossens helse eller forsvar. Hjelpen for `captive` sier at fangens lenke skal åpnes, også når en vanlig fange allerede er frigjort. Meldingen ved Milo-klikk bruker også denne generiske teksten, mens et annet felt bruker riktig Milo-tekst.

**Rett:** Felles inspeksjon basert på faktisk figur, rom, fri/bundet/død, skjold, distraksjon og rolle. Bruk samme informasjon i tutorial, hovedspill og teksten under brettet.

**Ferdig når:** Gary, Milo, Kevin, Echo og frigjorte figurer har korrekte og samstemte kort; Echo viser sine konkrete forsvar og helse; statusmeldinger motsier ikke kortet.

**Hvor:** `tutorial/tutorial-client.tsx` — `OBJECT_HELP`, `inspect`, objektavsnittet; `mind/client.tsx` — `objectCopy`. [Inspeksjon av Echo](audit/living-dungeon-2026-09-21/03-boss-inspection.png).

### LD-08 · P2 · Veiledningen anbefaler handlinger som allerede er utført

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Nettleser + kode. Etter at lykten er slukket, fortsetter første redningsveiledning å si «The lantern makes you easy to see. Put it out…». Forslaget «Create a hidden opening» beskriver også slukking selv når slukking er fjernet fra de faktiske operasjonene.

**Rett:** Beskriv nåværende situasjon og gjenstående arbeid. Ved slukket lys: «Det er mørkt. Distraher Gary og frigjør Milo», ikke en gjentakelse av startinstruksen.

**Ferdig når:** Veiledningen er korrekt etter egne enkeltsteg, slukket lys, død vakt, fri fange, stengt rapportvei og avbrutt plan.

**Hvor:** `mind/play-guide.tsx`; `mind/planning.ts` — `authoredSuggestions`.

### LD-09 · P2 · «Relic» finnes fortsatt i den offentlige opplevelsen

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Nettlesertest + kode. Forsiden sier fremdeles «Teach the relic. Deceive the dungeon», «Teach your relic» og «A learning relic». Aktoversikten bruker «The Relic Chooses». Rom én har fortsatt den gamle replikken om å ha vært en del av det som venter under oss, uten forklaring av hvordan dette gjelder feen Rook.

**Rett:** Samlet gjennomgang av offentlig fortelling fra modusvelger til slutten. Avklar eventuell beholdt bakgrunnshistorie. Interne historiske navn i lagringsformatet trenger ikke endres.

**Ferdig når:** En ny spiller møter samme Rook-identitet fra forsiden gjennom hele ekspedisjonen. Forsidetesten passerer med den tiltenkte Rook-teksten.

**Hvor:** `app/dungeon-home.tsx`, `mind/catalogue.ts`, rå tekster i veiledning og feilmeldinger. [Forsiden i testen](audit/living-dungeon-2026-09-21/04-home-relic.png).

### LD-10 · P2 · Synskartet kan si at noen ser en skjult spiller som ingen faktisk ser

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon (`visibility`) + kode. Med spilleren skjult på `(6,2)` viser samme beregning som brettet bruker at feltet er ravgult. Den faktiske beregningen med skjult status sier at ingen kan se spilleren.

**Årsak:** Brettet kaller `canSee` uten skjult status. Forklaringen sier samtidig «Amber: someone can see you».

**Rett:** Skill mellom generelt synsfelt og faktisk oppdagelse. Det kan være nyttig å vise begge, men betydningen må være presis. Vis også hvor lenge skjul varer.

**Ferdig når:** Kart, figurstatus, forhåndsvisning og reelle observasjoner er enige om spilleren er sett eller skjult; en nærliggende observatør kan fortsatt avsløre spilleren etter de gjeldende reglene.

**Hvor:** `mind/board.tsx` — feltfarge og tegnforklaring; `mind/world.ts` — `canSee`.

### LD-11 · P2 · Energiforklaringen kan tilskrive Rooks eget valg til gange

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon (`autonomousCosts`) + kode. I rom ni utløser ett bevegelsessteg Rooks valg: energi `20 → 17`, helse `40 → 36`. Ressurskortet merker energifallet med beskrivelsen «Move to 2, 5», samtidig som kortet sier at gange ikke koster energi.

**Rett:** Del en tur i spillerens handling og reaksjonene den utløser. Vis «Gange: 0 energi» og «Rook beskytter fangens liv: 3 energi, du mister 4 helse», med den faktiske begrunnelsen.

**Ferdig når:** Alle ressursendringer har riktig aktør og årsak; automatisk handling fra Rook og skade fra vakter/feller fremgår separat, både før og etter utførelse.

**Hvor:** `mind/resource-preview.tsx` — energidifferanser per steg; `mind/engine.ts` — `environmentTurn`, `autonomousChoice`.

### LD-12 · P2 · Forhåndsvisningen advarer om vitnebevegelse selv ved gratis inspeksjon

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon (`scribeWarningForFreeExamine`). En plan med bare `OBSERVE` får teksten «The scribe moves towards the conduit while you act», selv om inspeksjon ikke lar tiden gå.

**Rett:** Utled konsekvenser fra det simuleringen faktisk endrer, ikke bare fra hvilke figurer som finnes i rommet. Skill sikkert utfall fra en mulighet ved senere handlinger.

**Ferdig når:** Gratis inspeksjon varsler ingen falsk bevegelse. En rapport på vei beskrives med faktisk status. Varsler om at fangen snart er i fare fjernes når fangen er fri eller død.

**Hvor:** `mind/planning.ts` — generelle `complications` etter simulering.

### LD-13 · P2 · Historikken og brettet bruker ulike turnumre uten å skille dem

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon (`turnNumbering`). Ved inngang til rom tre viser brettet tur `0`, mens forklaringen i historikken sier «Chamber 3, turn 36» for samme inngang.

**Rett:** Bruk lokal romtur i spillerforklaringer, eller merk ekspedisjonens totale tur eksplisitt. Tidsfrister, rapporter og hendelser må kunne sammenholdes.

**Ferdig når:** Spilleren kan finne igjen en hendelse fra rommets tidslinje uten å gjette hvilken klokke som brukes. Eldre lagringer tolkes riktig.

**Hvor:** `mind/knowledge.ts` — `traceSources`; `Fact.tick` versus `room.turn`.

### LD-14 · P2 · Leksjonen «Change your strategy» kan fullføres uten å endre strategi

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Nettleser + kode. Etter bare «Use Storm again» viser tutorialen «2 damage dealt» og tilbyr «Finish the tutorial». Spilleren trenger aldri prøve eller vurdere det alternative angrepet.

**Rett:** La fullføring kreve at spilleren gjennomfører et alternativ eller viser at forskjellen er forstått. Gi en konkret sammenligning av skaden, kostnaden og risikoen.

**Ferdig når:** En spiller kan fortsatt hoppe over tutorialen, men gjennomført siste leksjon betyr at læringsmålet faktisk er demonstrert. Forberedt Storm gir 2 skade; skjult sverdangrep gir 9 i den nåværende scenen.

**Hvor:** `tutorial/tutorial-client.tsx` — `attack` og visning av fullføringsknappen.

### LD-15 · P2 · AI-knapper kan stoppe uten å forklare grensen

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Kode. Hovedspillet har 40 forespørsler per innlasting. Planknappen deaktiveres ved grensen uten egen forklaring. «Interpret the lesson» har ikke samme deaktivering, men funksjonen returnerer uten handling. Bakgrunnsvalget av rom bruker samme teller. API-et avviser dessuten journaler over 2 000 kommandoer, mens lokal lagring tillater 12 000.

**Rett:** Samstem livsløpsgrenser, vis årsaken til en deaktivert knapp og gi en konkret vei videre. Bruk et egnet begrenset kontekstformat for lange ekspedisjoner, uten å svekke valideringen av spillet.

**Ferdig når:** Grensene 39/40/41 og 1 999/2 000/2 001 har forståelig oppførsel. En lang, gyldig ekspedisjon fremstår ikke som en generell AI-driftsfeil. Automatisk romvalg kan ikke tømme en usynlig brukergrense.

**Hvor:** `mind/client.tsx` — `calls`, `callCount`, knapper; `mind/ai.server.ts` — forespørselsvalidering; `mind/storage.ts` — grenser.

**Avgrensning:** Grensebetingelsene er bekreftet i koden; en 2 001-handlings ekspedisjon er ikke manuelt gjennomspilt her.

### LD-16 · P2 · Et avklaringssvar fra AI sletter teksten spilleren skulle presisere

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Kode. Hovedspillets `askRelic` viser `aiFeedback` ved et gyldig fallback-/avklaringssvar og kjører deretter `setText("")`. Tutorialen beholder teksten. Nettverksfeil som går direkte til `catch` følger ikke samme gren.

**Rett:** Behold forespørselen ved avklaring, regelkonflikt, begrensning og mislykket tolkning. La spilleren redigere den. Avbryt et pågående svar når teksten erstattes, slik tutorialen allerede gjør.

**Ferdig når:** «Endre dette i planen» kan besvares ved å redigere teksten som fortsatt står der. Et gammelt svar overtar ikke ny tekst som er skrevet mens AI-en tenkte.

**Hvor:** `mind/client.tsx` — `askRelic`, tekstfeltenes `onChange`; sammenlign `tutorial/tutorial-client.tsx`.

### LD-17 · P2 · Tutorialens objekter kan ikke velges systematisk med tastatur

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Kode og synlig kontrollstruktur. Brettets objekter har knapp-roller, men `tabIndex={-1}`. Piltastene brukes til bevegelse. Enter undersøker bare det allerede valgte objektet. Første leksjon har egne knapper for Milo og Gary; den har ikke en tilsvarende tastaturvei til alle objektene. Hovedspillets objektliste hjelper der, men finnes ikke som generell liste i tutorialen.

**Rett:** Gi brettet forutsigbar tastaturnavigasjon mellom objekter, eller en fullverdig tilgjengelig objektliste. Skill fokus, valgt objekt og bevegelse.

**Ferdig når:** En spiller kan velge lys, bjelle, vitne, rapportvei og boss uten mus, og fokus flytter seg synlig. En inspeksjon skal ikke kreve at man tilfeldigvis allerede har valgt riktig objekt.

**Hvor:** `mind/board.tsx` — SVG-treffflater og tastatur; `tutorial/tutorial-client.tsx` — valgkontroller.

### LD-18 · P2 · Lange planer avkortes uten tydelig beskjed

- [x] Implementert; se endringsoversikten og sluttkontrollen øverst.

**Bevis:** Reproduksjon (`truncatedPlan`) + kode. Fire lange bevegelsesetapper etterfulgt av en frigjøring blir til 48 steg uten frigjøringen; den avkortede planen regnes fortsatt som lovlig når den ikke har grensen `free-target`. `compilePlan` tar høyst 16 ønskede operasjoner og slutter å legge til steg etter 48, også når mye av kapasiteten er gange. Planbyggeren viser ikke denne grensen ved utvidelse. Med `free-target` kan avkortingen i stedet gjøre planen ugyldig.

**Rett:** Avvis overlang plan med forklaring, eller del den i uttrykkelige etapper som spilleren godkjenner. Ikke la ønskede handlinger forsvinne stille.

**Ferdig når:** Ingen handling faller bort uten beskjed; siste ønskede mål er enten med eller tydelig angitt som ikke inkludert. Test både mange handlinger og få handlinger med lang gangavstand.

**Hvor:** `mind/planning.ts` — `desired.slice(0, 16)` og `steps.length >= 48`.

## Designarbeid som bør følge rettingene

Disse fire punktene er anbefalinger fra gjennomgangen, ikke nye bekreftede motorfeil.

### UX-01 · P1 · Lær spilleren å velge, ikke bare å godkjenne

- [x] Første implementasjon; se endringsoversikten øverst.
- [ ] Brukertest med ny spiller.

Den tydeligste standardveien er fortsatt «Show a rescue plan → Execute». Egen tekst er gjemt som valgfri, og første plan presenteres som svaret. Dette er særlig uheldig når brukeren allerede opplever at de bare trykker på forslag.

**Arbeid:** Første redning skal tilby to forståelige strategier med ulike konsekvenser. La spilleren velge et mål, gjøre en meningsfull endring og se hvorfor det ble annerledes. Knytt Rooks replikk til valget: hvem prioriteres, hva lærer hun, hvem ser det? Behold ferdige eksempler som hjelp.

**Bestått brukertest:** Spilleren kan forklare sitt mål, hva Rook foreslo, hva de endret, og én konsekvens av det — uten hjelp fra utvikleren.

### UX-02 · P2 · Vis hele konsekvensen i et kort beslutningskort

- [x] Første implementasjon; se endringsoversikten øverst.
- [ ] Brukertest med ny spiller.

Helse og energi er blitt bedre forklart, men særlig angrepsplaner sier lite om resultatet for målet før godkjenning. I bossøvelsen står det generiske «These steps are possible»; skaden på bossen kommer først etterpå.

**Arbeid:** Vis mål og utfall først: «Milo blir fri», «Gary overlever», «Echo: 30 → 28», «du: 40 → 37», «Rook: 18 → 18», «dette blir sett / dette blir rapportert». Vis bare relevante felt. La detaljer ligge under.

**Bestått brukertest:** Spilleren kan forklare hva planen oppnår og hva den koster før de godkjenner. «Sett» og «rapportert» må være to ulike opplysninger.

### UX-03 · P2 · Gjør hele persongalleriet og mekanismene gjenkjennelige

- [x] Første implementasjon; se endringsoversikten øverst.
- [ ] Brukertest med ny spiller.

Milo, Rook og Kevin har nå tydeligere identitet. Flere andre fanger bruker fortsatt samme generiske figur. Gary står som «GOBLIN» på brettet, men får navnet sitt i kortet. Bossen heter «Your Perfect Echo», mens den fangne Milo-figuren heter «Milo’s Bound Echo». Den siste betegnelsen blir også beholdt når figuren er fri. Shadow Resonator og Borrowed Bell får begge merket «SOUND».

**Arbeid:** Lag ett kort navne-/rollekart for alle synlige figurer og sentrale objekter. Behold personnavn på brettet der det hjelper, og vis art/rolle under. Skill Echo-bossen tydelig fra Milo-kopien og resonatoren tydelig fra bjellefellen. Gi de øvrige fangene identitet i en prioritert senere omgang.

**Bestått brukertest:** Spilleren kan peke ut seg selv, Rook, den som skal reddes, fienden og det farlige/lure objektet uten å måtte klikke gjennom alt.

### UX-04 · P2 · Kortere vei mellom brett, valgt figur og neste handling på mobil

- [x] Første implementasjon; se endringsoversikten øverst.
- [ ] Brukertest med ny spiller.

Mobiltestene kontrollerer at siden passer i bredden. Det er ikke det samme som at den er lett å spille. [Mobilbildet fra bossøvelsen](audit/living-dungeon-2026-09-21/05-android-boss.png) viser et skalert brett og forklaringer/handlinger under dette, slik at valg og resultat lett havner i forskjellige deler av siden.

**Arbeid:** Et kompakt kort for valgt objekt nær brettet, større eller alternative treffområder, tydelig markering og et kort resultat etter turen. Unngå at spilleren må huske et navn fra brettet mens de leter langt nedenfor etter handlingen.

**Bestått brukertest:** På en liten telefon kan spilleren velge rett figur, forstå kortet, velge handling og oppfatte resultatet uten gjentatt leting opp og ned.

## Foreslått arbeidsrekkefølge

| Pakke | Innhold | Hvorfor denne rekkefølgen | Klar til neste pakke når |
|---|---|---|---|
| 1. Pålitelige egne handlinger | LD-01, LD-02, LD-05, LD-06, LD-18 | Eksperimentering må fungere før vi inviterer spilleren til mer av det | En redning kan bygges, redigeres, stoppes, undersøkes og huskes uten skjulte sideeffekter |
| 2. Én sannhet i grensesnittet | LD-07–13, LD-17, UX-02 | Spilleren må kunne stole på brett, kort, kostnader og tidslinje | Samme figur/tilstand gir samme informasjon overalt; kostnader har korrekt årsak |
| 3. Troverdig læring og motstander | LD-03, LD-04 | Dette er prosjektets sentrale særpreg | Rooks forklaringer følger faktiske hendelser; romvelgeren får bare lovlig offentlig kunnskap |
| 4. Robust AI og bedre opplæring | LD-14–16, UX-01 | Gjør modellen og tutorialen nyttige også når spilleren gjør noe annet enn eksemplet | Uklare forespørsler kan rettes, grenser forklares, siste leksjon demonstrerer strategiskifte |
| 5. Samlet presentasjon | UX-03, UX-04 | Gjør den pålitelige kjernen enkel å lese og huske | Blind brukertest på PC og telefon bestås |

LD-03 kan løses tidlig som en avgrenset retting mens resten av køen forberedes. Pakkenummer er en praktisk rekkefølge, ikke et krav om å utsette et enkelt og alvorlig funn.

## Felles krav før en sak lukkes

- Reproduksjonen over fungerer før endring, og den konkrete feilen er borte etterpå.
- Endringen virker også ved andre valg enn den vanlige foreslåtte ruten.
- Informasjonen følger valgt figur og nåværende tilstand; den beskriver ikke en fast startscene.
- Samme handling har forståelig effekt med mus, berøring og tastatur.
- Endringer i motor og historikk bevarer gamle lagringer gjennom eksplisitt migrering eller kompatibel replay. Ikke endre historiske navn og regler tilfeldig for å rette visningstekst.
- Bruk målrettede regresjonstester for mekaniske feil. En tekstendring som bare gjentar implementasjonen trenger ikke en ny omfattende testpakke.

## Opprinnelige testresultater før retting

**Enhet-/motortester:** 395 bestått, 0 feilet. Pakken omfatter mer enn bare Living Dungeon. Relevante deltester dekker blant annet 24 rom, flere Echoer, rapporter, rekonstruerbar lagring, eldre lagringer, ressursregler, AI-avslag og tutorialscener.

**Nettlesertester:** **53 bestått, 4 feilet av 57**, kjøretid 17,2 minutter. Full ekspedisjon gjennom Echo og fortsettelsen består på desktop Chromium, Android Chromium, liten iPhone/WebKit og iPhone 11 Pro/WebKit. Tutorialens tre tester består på de tre oppsettene som kjører dem. De fire feilene er **samme forsideproblem på fire enhetsoppsett**: offentlig tekst sier «relic», mens testen forventer Rook. Dette er registrert som LD-09, ikke skjult ved å endre testforventningen. Det er ikke fire forskjellige krasj eller en dokumentert feil på selve inngangsknappen.

Kjøringene er bevart som [enhetstestlogg](audit/living-dungeon-2026-09-21/unit-tests.log) og [nettlesertestlogg](audit/living-dungeon-2026-09-21/browser-tests.log). De nye funnene viser hvorfor beståtte standardløp ikke alene er nok: flere feil utløses først av egne valg og mellomtilstander.

**Nye reproduksjoner:** [Kjørbare undersøkelser](audit/living-dungeon-2026-09-21/probes.ts) og [faktiske resultater](audit/living-dungeon-2026-09-21/probes.json). De lager egne runder, bruker gyldige spillhandlinger og en simulert AI-leverandør; de endrer ikke spillets regler eller en brukers lagring.

**Ny kjøring:** Den opprinnelige `probes.json` er bevart som før-bevis. Skriptet bruker nå gjeldende regler, følger brettets rettede visibilitetsberegning og håndterer at private felt er fjernet. **Kommando:** Fra `frontend`: `node --import tsx ../audit/living-dungeon-2026-09-21/probes.ts`.

### Det som allerede fungerer, og ikke skal behandles som åpne feil

- Første tutorials inspeksjonskort følger nå valgt Milo, Gary eller objekt; egne tester bekrefter dette.
- Rook har egen fe-grafikk. Milo har egen figur og portrett. Echo bruker eksisterende bossgrafikk.
- Ressurskortet viser nå før/etter-verdier og hvordan helse og energi gjenopprettes. LD-11 gjelder tilskriving av enkelte endringer, ikke at hele denne forbedringen mangler.
- Tutorialen kan fullføres uten en tilgjengelig AI, og bevarer hovedekspedisjonen.
- Forsinkede AI-svar kan ikke overta en endret spilltilstand i de eksisterende testene.
- Den deterministiske beregningen av fangehullets hypoteser og bossforsvar bruker leverte rapporter. LD-03 gjelder den separate AI-romvelgerens inngangsdata.
- Kevin-tjenester har faktisk mekanisk effekt og bevares ved gjenåpning.

### Avgrensninger og videre kontroll

Denne gjennomgangen kan ikke bevise at alle frie AI-formuleringer, alle tilfeldige runder eller alle mobilnettlesere virker. Bredere kontroll av virkelige modellutdata, nettverksvariasjon i produksjon, langtidsspill helt opp til lagringsgrensen og testing med faktiske nye spillere gjenstår. Produksjonsstikkprøvene etter retting er dokumentert øverst. Det ble ikke utført en full sikkerhetsrevisjon, en onchain-/Monad-revisjon eller en ytelsesrevisjon av hele Delveworn.

**Neste konkrete milepæl:** En ny spiller frigjør Milo med en egen plan, forstår hva Rook lærte og hva et vitne kan rapportere, og velger en annen strategi mot Echo — uten at vi må forklare grensesnittet underveis.
