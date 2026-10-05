# Arbeidsplan for en spennende og gripende Living Dungeon

## Gjenopprettet 5. oktober kl. 21:21: tale og AI fungerer på serveren igjen

Brukeren bekreftet API-påfyll. Tre små, virkelige og isolerte prøver på **delveworn.app** besto: transkribering ga korrekt tekst (HTTP 200, 2,357 s), Marin ga gyldig PCM (HTTP 200, 2,267 s total transport / 1,761 s første lydbyte), og kreativ AI ga et motorvalidert dialogforslag (HTTP 200, `source: ai`, 3,974 s). Gary svarte relevant på inspector-bløffen uten å innvilge uforespurte handlinger. Ingen handling eller brukerlagring er utført. Dette dokumenterer serverfunksjon etter påfyll, ikke en fysisk mikrofon-/hørbarhetstest eller en før/etter-hastighetsgevinst.

**Kontrollbevis og forbruk:** [gjenopprettingsrapport](audit/living-dungeon-credit-recovery-2026-10-05/RESULTAT.md), [faktiske svar og målinger](audit/living-dungeon-credit-recovery-2026-10-05/CHECKS.json) og [avsluttet liten prøveramme](audit/living-dungeon-credit-recovery-2026-10-05/BUDGET.json). Én planforespørsel / ett providerforsøk, én transkripsjon og ett taleforsøk; ingen manuell retry. Det gamle ukjente prøveantallet er bevart uavklart og regnet konservativt. Spillkode `ad69369` er uendret og krever ingen ny publisering. Marin, modeller, kvoter og alle lagringer er beholdt.

**Neste avgrensede kontroll:** faktisk Voice play med brukerens mikrofon. Fysisk iPhone/Chrome/Safari, hørbar Marin, VoiceOver og førstegangsspillere er fortsatt uutført. Ved en ny feil følges konkret sikker feildiagnose. Denne lille rammen åpner ikke en ny ubegrenset serie betalende prøver. Øvrige eksisterende rester (malt forkledning og utvidet virkelig kø-/reparasjonsmåling) står fortsatt åpne. ChatGPT-abonnementsbruk venter på partnergodkjenning og er avslått; automasjonen forblir PAUSED. Denne nye statusen overstyrer eldre punkter nedenfor om behov for påfyll eller manglende gjenoppretting.

## Ny retning 5. oktober: valgfri bruk av spillerens ChatGPT-abonnement

**Publisert teknisk grunnlag `ad69369`:** Separat Responses-transport og betrodd finansieringsvalg gir støtte for fullførte strømmede abonnementsforslag uten endring av spillmotor eller lagringer. Konto, tillatelse, modell og utløp kontrolleres før cache; feil eller kvoter skifter aldri automatisk til vår API-betaling. Delvise/avbrutte svar kan ikke utføre handlinger. 159/159 enhets-/integrasjonsprøver (35 nye), 8/8 lokale desktop-/mobiltilfeller og de samme 8/8 offentlige etterkontrollene med simulerte AI-svar består, sammen med typekontroll, lint og produksjonsbygg. Lokale/offentlige bilder er visuelt kontrollert. delveworn.app er bekreftet READY/production til `dpl_D2Hf8rPBroMeusX4W9W4yaX6U9Nb`; abonnementsvalget er konfigurert avslått.

**Neste konkrete oppgave krever ekstern tilgang:** Delveworn er fjernhostet og må få OpenAI-partnergodkjenning. Brukeren har autorisert partnerforespørselen og bekreftet søknadsopplysningene; den er sendt, og OpenAI viser mottakskvittering. Dette er ikke partnergodkjenning. [Tilkoblingsplanen](LIVING_DUNGEON_CHATGPT_PLAN_2026-10-05.md) og [kvitteringen](audit/living-dungeon-chatgpt-plan-2026-10-05/SUBMISSION.json) dokumenterer status. Neste steg krever OpenAIs godkjente klienttilgang og kontrakt. OAuth/sesjoner, faktisk konto-modelloppdagelse og innloggingsvalg er ennå ikke implementert; offentlig rute bruker dagens API. Dette grunnlaget aktiverer ikke abonnement og løser ikke tom transkripsjonskreditt. Tale/Marin, modeller, kvoter og alle lagringer beholdes. Ingen betalte prøver; fysisk iPhone, mikrofon, hørbar tale og VoiceOver er uutført. Automasjonen forblir PAUSED. [Kontrollbevis](audit/living-dungeon-chatgpt-plan-2026-10-05/RESULTAT.md).

## Bekreftet årsak 5. oktober: API-kreditten er tom

Et nytt opptak fra brukerens fysiske iPhone-visning er fulgt til den publiserte serverloggen: route 503, upstream 429, `credit_balance_exhausted`, kategori capacity, gyldig lokalt WAV-hode og 54 700 byte sendt. OpenAIs offisielle feilkodedokumentasjon oppgir tom forhåndsbetalt API-kreditt og påfyll i Billing som løsning. Dette er ingen midlertidig forespørselsgrense; venting/gjentatt retry gjenoppretter ikke tjenesten. Det er ikke innhentet kontosaldo, beløp eller hemmeligheter.

**Neste konkrete steg krever brukerens betalingshandling:** fyll på API-kreditt i organisasjonen som den publiserte `OPENAI_API_KEY` tilhører. Ingen betaling, kredittpåfyll, kvoteendring, nytt abonnement eller ny agentkjørt API-prøve er gjort. Spillets frie tolkning bruker samme nøkkel, mens TTS kan ha en separat `OPENAI_VOICE_API_KEY`; status for dens organisasjon er ikke kontrollert. Hele feilårsaken er nå identifisert, men transkripsjon er ikke gjenopprettet eller dokumentert vellykket etter påfyll. Fysiske hørbarhets-/VoiceOver-kontroller er fortsatt uutført, og automasjonen forblir PAUSED. [Sikkert loggbevis](audit/living-dungeon-transcription-2026-10-05/confirmed-credit-error.json). Denne ferdigmeldingen om årsaken overstyrer eldre punkter om manglende ny transkripsjonslogg.

## Ny feilretting 5. oktober: transkripsjon og riktig gjenoppretting

**Publisert spillkode `a5dd755`:** Serveren skjulte tidligere alle ikke-vellykkede transkripsjonssvar bak samme generiske 502. Nå skilles tilgang, konfigurasjon, kapasitet, midlertidig begrensning og tydelig avvist lyd. Sikre logger inneholder bare status, fast feilkategori, tillatt feilkode/feltnavn, format og filstørrelse. Feilsvar leses innen 8 KB / ett sekund og samme overordnede tidsgrense; strømmer lukkes ved avbrudd. Tvetydige feil bevarer opptaket i minnet for eksplisitt retry. Bare entydige lydfeilkoder krever nytt opptak. Diktasjon respekterer også leverandørens ventetid inntil 3600 sekunder, som håndfri tale allerede gjorde. Ingen automatisk retry, modell-, Marin-, kvote- eller lagringsendring.

**Kontroll:** 65/65 regresjonsprøver, 14/14 lokale desktop-/mobilnettlesertilfeller og 14/14 overlappende offentlige etterkontroller, typekontroll, lint og produksjonsbygg består. Nye broprøver følger faktiske 44,1/48/96 kHz lydrammer gjennom segmentering, WAV-koding og serverens multipart-fil med simulert leverandør. Rommet laster uten sidefeil eller feiloverlegg. Publisert READY/production på delveworn.app som `delveworn-eleyxxsm0-crypto-mickle.vercel.app`, `dpl_C86uYCSoWoXhbDXuvHAofE7dxMav`. [Endringer og kontrollbevis](audit/living-dungeon-transcription-2026-10-05/RESULTAT.md).

**Åpent, neste avgrensede oppgave:** brukerens opprinnelige API-avvisning er ikke identifisert eller dokumentert løst. Historiske serverlogger viser mislykkede forespørsler, men koden forkastet status/årsak fra leverandøren. Be om ett faktisk nytt opptak etter sideoppdatering og les den sikre feildiagnosen; rett den påviste årsaken. Henting av alle produksjonsvariabler ble avvist av automatisk kontroll som unødvendig nøkkeltilgang og er ikke omgått. Ingen nye betalende agentprøver er gjort mens det tidligere prøveforbruket er ukjent. Fysisk mikrofon, hørbar lyd, iPhone, VoiceOver og førstegangsspillere er fortsatt uutført. Automasjonen forblir PAUSED. Denne leveransen løser diagnostikk og retry-feil, ikke et bevist avslag hos taleleverandøren.

## Ny leveranse 5. oktober: mindre tolkeoverhead og raske enkle handlinger

**Publisert spillkode `85a0d07`:** Den anbefalte rekkefølgen er gjennomført: kompakt strengt svarformat for alle 40 handlingstyper, fire doble regelblokker fjernet, felles regler foran variable korreksjoner/reparasjoner og numeriske token-/cachemålinger. Ett representativt svar er 673→459 tegn (32 % mindre); samme syntetiske forespørsel er 123 433→122 181 tegn. Dette er ikke en målt tidsgevinst for kreativ AI. Kontroller av eierskap, samtykke, materialer, dialog og kø, samt én avgrenset reparasjon, beholdes. Eksakt venting én tur og trekking/sliring av eget sverd kan gå uten modellen etter autorisering. Dialog, kreativitet, sammensatte ordre og uavklart kontekst går fortsatt til AI. Spillerens kreativitet forblir sentral.

**Kontroll:** 229/229 enhetsprøver, 48 unike lokale nettlesertilfeller og 24/24 overlappende offentlige etterkontroller består, sammen med typekontroll, lint og produksjonsbygg. Root har kontrollert lokale og offentlige desktop-/mobilbilder. To syntetiske kontroller mot faktisk offentlig server ga `source: rules`, 0 providerforsøk og 584/195 ms total varighet; dette er to prøver, ingen hastighetsgaranti. delveworn.app er bekreftet READY/production til `delveworn-i7bt1jzk3-crypto-mickle.vercel.app`, `dpl_45WNYMBRnSR5KjLi2F4YwQ23AnSp`. [Leveranse, målinger og bevis](audit/living-dungeon-latency-2026-10-05/RESULTAT.md).

**Neste avgrensede kontroll:** liten faktisk før/etter-prøve av kreativ AI, reparasjon og sammensatt ordre, inklusive token-/cachemålinger, når tidligere ukjent providerforbruk er avklart. Modellaksept og tidsgevinst for det kompakte kreative formatet er foreløpig bare kontrollert med simulerte svar. Ingen nye betalende AI-/tale-/transkripsjonskall er brukt; de to offentlige regelprøvene brukte ikke modellen. Brukerens lagringer, gamle formater, modeller, Marin og kvoter er beholdt; automasjonen forblir PAUSED. Fysisk iPhone, mikrofon, hørbar lyd, VoiceOver og førstegangsspillere, samt tidligere grafikkrester, er fortsatt uutført. Denne ferdigstatusen overstyrer eldre neste-punkter for den samme leveransen.

## Ny leveranse 5. oktober: flere handlinger fra én beskjed

**Publisert spillkode `56cb8a9`:** En sammensatt forespørsel kan bli en nummerert handlingskø fra første tolkning. Kun første handling utføres nå. Senere intensjoner sendes én om gangen etter avspilling/opplesning, med den faktiske oppdaterte verdenen. Køen vises og kan endres både i rommet og skrivepanelet på desktop/mobil. Tale gir Pause queue, Resume queue, Clear queue og Show queue. Feil, spørsmål, mottilbud og avbrudd pauser resten; normal vellykket videreføring trenger ingen ny turbekreftelse. Full kø gir ingen stille bortfall eller første utførelse. Eldre åpne klienter beholder historisk svarform; lagringsformat og gamle handlinger er uendret.

**Kontroll:** 74/74 relevante enhetsprøver, 58 unike lokale nettlesertilfeller og 34/34 offentlige etterkontroller består. Fire visuelle omkontroller er overlapp. Typekontroll, lint og produksjonsbygg består. Root og separat agent har vurdert bilder av nummererte køsteg i desktop/smal mobil. delveworn.app er bekreftet READY/production til `delveworn-p55kdnaai-crypto-mickle.vercel.app`, `dpl_Aj3V79JEijeCiBbjxQa1LKk8GsGU`. [Endringer, logger og bilder](audit/living-dungeon-compound-queue-2026-10-05/RESULTAT.md).

**Neste avgrensede kontroll:** virkelig AI-oppdeling av en sammensatt ordre, betingelse og rent låneformål i separat syntetisk øving når tidligere ukjent providerforbruk er avklart. Denne pakken bruker simulerte AI-/talesvar og ingen nye betalende kall; vilkårlig faktisk modelltolking er ikke bevist. Fysisk iPhone, mikrofon, hørbar lyd, VoiceOver og førstegangsspillerprøve er fortsatt uutført. Marin, modeller, kvoter, lagringsplasser og den ene hovedreisen er beholdt; automasjonen er fortsatt PAUSED. Tidligere grafikkrester står fortsatt i planen.

## Ny grafikkretting 5. oktober: forkledning uten flate overlegg

Brukerens brune form over spilleren var en gammel forkledningsplassholder i figurens kroppslag. Den er fjernet sammen med store vennskapshaker og distraksjonstegn. Faktisk Disguised, Wet, Distracted og Friendly vises diskret ved navnet. Våte personer får en svak fargeendring; rekvisittenes vannmarkering, malte lenker, tau og andre fysiske signaler bevares. Plaggtilknytning, virkningen av forkledning, helse og lagringer er uendret.

**Publisert spillkode `967ad9f`:** delveworn.app er bekreftet READY/production til `delveworn-5ztdeh462-crypto-mickle.vercel.app`, `dpl_2sGZkZVVH1uWAeXrtKSoeFPRitqZ`. Typekontroll, lint og produksjonsbygg består. 66/66 relevante enhetsprøver og 12/12 lokale nettlesertilfeller består. De samme 12/12 består offentlig; dette er overlappende etterkontroll. Root og separate agenter har kontrollert desktop- og mobilbilder. Ingen betalte API-kall eller brukerlagringer er brukt. [Endringer og kontrollbevis](audit/living-dungeon-character-conditions-2026-10-05/RESULTAT.md).

**Neste avgrensede grafikkoppgave:** en malt påkledd forkledning som følger spillerens kropp og gangstillinger. Den er ikke levert i denne pakken; dagens retting fjerner den påviste plassholderen og bevarer spilltilstanden. Eksisterende fysiske mikrofon-/lyd-, iPhone-, VoiceOver- og førstegangsspillerprøver er fortsatt uutført. Modeller, Marin, kvoter og den ene hovedreisen er uendret; automasjonen forblir PAUSED.

## Ny mikrofonretting 5. oktober: kort feil og hjelp for Chrome

Brukeren melder at mikrofonens tillatelsesboks uteblir i Chrome. Koden kunne tidligere kalle lydoppstartsfeil et mikrofonavslag, også før en mikrofonforespørsel. Feiltrinnene skilles nå. Rommet får en kort melding med Try again, Microphone help og Write instead. Hjelpen åpner relevante tillatelsesinstruksjoner først; full taleveiledning og meldingen om historiske lagringer ligger i Help. Skriveutkast, alle lagringsplasser og eksisterende retry-/avbruddsgrenser bevares.

**Publisert spillkode `f3bf5cb`:** delveworn.app er bekreftet READY/production til `delveworn-1hzjytlcf-crypto-mickle.vercel.app`, `dpl_6qJopV6pz4WDoJfQwcLYyc6AB1Vr`. Typekontroll, lint og produksjonsbygg består. 41/41 relevante enhetsprøver og 44 unike lokale nettlesertilfeller er kontrollert; den brede gruppen ga først 37/38 og én kort kameratest er stabilisert med uendrede krav etter spor som viste fullført gange før testens pause. Seks gjentakelser består. Offentlig etterkontroll består 20/20 (overlappende lokal dekning). [Endringer, kontrollbevis og Chrome-instruksjoner](audit/living-dungeon-microphone-recovery-2026-10-05/RESULTAT.md).

**Neste avgrensede kontroll:** tillat Microphone for delveworn.app i Chrome og, ved behov, gi Chrome mikrofontilgang i systemets personverninnstillinger; last siden på nytt og velg Start voice play. Spillet kan ikke endre den faktiske tillatelsen eller garantere en ny dialog. Brukerens konkrete årsak er ikke fastslått; simulert Listening er ikke en fysisk mikrofontest. Fysisk Chrome-/mikrofonkontroll, iPhone, hørbar lyd, VoiceOver og førstegangsspillere gjenstår i den ene hovedreisen. Ingen betalte API-kall eller brukerlagringer er brukt. Modeller, Marin, kvoter og spillregler er uendret; automasjonen forblir PAUSED.

## Ny samhandlingspakke 5. oktober: personer og ting i bevegelse

Brukerens nye bestilling er mer animasjon, særlig ved samhandling og gjenstandsbruk. Dette videreutvikler den ene hovedreisen. Den nye presentasjonen følger bekreftede handlinger: taler og lytter vender seg mot hverandre, giver og mottaker har forskjellige bevegelser, og faktiske malte gjenstander følger hender og arbeidssted. Garys nøkkelbruk, vann fra kannen, stoff som dekker en flamme, Milos støtte og spillerens reparasjon vises hver for seg. Reparasjonen kommer før den ferdige porten åpner.

Avspillingen bevarer gangstilling og gjenstandsposisjon ved Pause og fartsbytte. Replay gjentar visningen; det utfører ikke handlingen igjen. Redusert bevegelse beholder statiske signaler og faktiske utfall. Oppplukking går til riktig hånd; å ta uten tillatelse skal ikke fremstilles som en frivillig gave.

**Status:** publisert spillkode `dc78d68`, bekreftet READY/production på delveworn.app som `dpl_3FLwLHZakdoRHEy4hU2pYvebBPj9`. Produksjonsbygg, typekontroll og avgrenset lint består. 221/221 relevante enhetsprøver og 72 unike lokale nettlesertilfeller er dekket, med 18/18 siste samhandlingsprøver etter landingsrettingen. Den offentlige etterkontrollen består 24/24; denne overlapper lokal dekning. Spillregler, lagringsformater, modeller, Marin og kvoter er uendret. Ingen betalende API-prøver eller brukerlagringer brukes. [Leveranserapport og kontrollbevis](audit/living-dungeon-interaction-animation-2026-10-05/RESULTAT.md).

**Neste avgrensede steg:** denne pakken er ferdig publisert og kontrollert. Gjennomfør de eksisterende menneske-/utstyrsprøvene i den ene hovedreisen. Fysisk iPhone, mikrofon, hørbar lyd, VoiceOver og førstegangsspillere er fortsatt uutført. Animasjonene er kroppsstillinger og bevegelse av eksisterende rekvisitter, ikke en komplett ny hånd-/armrigg for alle figurer. Ingen ny parallell journey er opprettet.

## Gjeldende beslutning 5. oktober: én hovedreise

Brukeren ønsker **én bra journey**, ikke flere parallelle varianter. Den eksisterende elleveromskampanjen med Milo–Thud-tråden samles derfor som **The Living Dungeon** på `/living-dungeon`. `/living-dungeon/campaign` er en kompatibel aliasadresse med samme lagringsplass. Hjemmeside og installert inngang tilbyr ett spill; **Saved games** bevarer uttrykkelig tilgang til historiske plasser som faktisk finnes. Originalens fire-romsdata åpnes på `/living-dungeon/archive/original` med samme gamle nøkkel. Ingen lagringer konverteres, overskrives eller automatisk byttes mellom varianter.

**Brukerbeslutningen overstyrer de historiske føringene nedenfor om separat kampanje, uendret standardreise og krav om menneskelig sammenligning før valg av standard.** Det er en produktbeslutning, ikke dokumentasjon på bedre menneskelig engasjement. Spillerens kreativitet, frivillige forgreninger og mulighet for en kort avslutning står fast. Videre forbedringer hører hjemme i denne ene reisen.

**Lokal kontroll:** 23/23 enhets-/overføringsprøver og 73 unike nettlesertilfeller består. Første nettlesergruppe ga 50 bestått og én utdatert legacy-layoutforventning; den kanoniske forventningen og øvrige inngangsadaptere besto i en gruppe på 21, og originalarkivets skriving besto 2/2. Én unik mobilinstans av en desktopprøve er bevisst utelatt. Root har visuelt kontrollert fersk desktop/mobil, Saved games og stor tekst. Ingen nye betalte API-kall eller brukerlagringer er brukt; Marin og kvoter er uendret.

**Publisert spillkode `75abc84`:** typekontroll, avgrenset lint og endelig produksjonsbygg består. Siste samlede lokale kontroll besto 53 tilfeller med én bevisst utelatt mobilinstans av en desktopprøve. Offentlig kontroll på delveworn.app besto de samme 53 tilfellene med samme avgrensning. Disse inngår i den lokale dekningen ovenfor og skal ikke summeres som nye unike prøver. Domenet er bekreftet READY/production til `delveworn-5e43ypbig-crypto-mickle.vercel.app`, `dpl_EZMDHGAkWQso4wfUbHBatuugzjmY`. [Ny rapport og varige kontrollbevis](audit/living-dungeon-single-journey-2026-10-05/RESULTAT.md).

**Neste konkrete oppgave krever ekstern kontroll:** én-reiseinngangen er ferdig publisert og funksjonskontrollert. Gjennomfør eksisterende menneske-/utstyrsprøver på denne ene reisen og avklar tidligere API-prøveforbruk; fysisk iPhone, mikrofon, hørbar tale/lyd, VoiceOver og førstegangsspillere er fortsatt uutført. Eldre leveranser og kontrollbevis nedenfor beholdes som historikk og skal ikke utløse nye parallelle journeys.

## Historikk før beslutningen om én hovedreise

Dato: 4. oktober 2026, oppdatert 5. oktober. Status: avgrensede tekniske leveranser publisert til og med `bb51e99`; menneskelig vurdering, fysisk utstyr og avgrenset virkelig modelloppfølging gjenstår.

## Siste ferdigstilling 5. oktober

Romlyd, spillbar Watch Room-ankomst, Garys egen frigjøring av Milo, bevart skriveutkast ved blokkert reise og korrigert Thud-beskrivelse er publisert i `f6695f2`. Den avsluttende visningsrettingen `bb51e99` gjør frigjøringen synlig uten en overflødig tekstboks over Milo. Dette følger de publiserte mobil-, tale- og desktop/fullskjermpakkene. Spillerens egne valg og alle eksisterende lagringer bevares. Den nye åpningen gjelder den eksisterende kampanjevarianten; standardreisen er ikke byttet ut.

Den brede testen ga først 1679/1684 bestått. Fem konkrete funn er rettet og etterkontrollert; dette er ikke en påstand om en ny full grønn kjøring. Produksjonsbygg og målrettet kontroll består. 72/72 offentlige nettlesertilfeller besto på `f6695f2`; 24 lokale etterkontroller og nytt bygg besto for `bb51e99`. Den siste offentlige etterkontrollen besto også 24/24. Domenet er bekreftet READY/production til `dpl_BcFNCuKJ3rMczCw7MNZPfUBntrXq`. Se [siste leveranserapport](audit/living-dungeon-sound-arrival-2026-10-05/RESULTAT.md) og [styrende flytplan](LIVING_DUNGEON_ARBEIDSPLAN_FLYT_2026-10-04.md) for gjeldende bevis og avgrensninger.

De gjennomførbare kodepunktene er ferdige. HD12/FL08 krever fortsatt faktiske mennesker og fysisk utstyr; ny virkelig modelloppfølging venter på avklart tidligere prøveforbruk. Ingen av disse merkene er fylt med automatiske testresultater. Den eksisterende automasjonen er PAUSED. Nyeste ferdigstatus her og i flytplanen overstyrer eldre «neste»-formuleringer i historikken nedenfor.

## Gjeldende arbeidsplan for de nye innlevelsesbruddene

[Arbeidsplan for bedre flyt og handlefrihet](LIVING_DUNGEON_ARBEIDSPLAN_FLYT_2026-10-04.md) konkretiserer den siste spillerprøvens funn og brukerens tillegg i ti pakker: pålitelig forhandling, forståelige nederlag, samsvar mellom dialog og sluttstatus, sverd som faktisk eiendel og pant, fullskjerm med beslutningstekst i rommet, sammenhengende talestyring, innføring ved første start, én avgrenset rytmeprototype, teknisk utgivelseskontroll og menneskelige prøver. Brukerens tillegg om spilling uten trykking er innarbeidet i FL05 og nye FL09: vanlig spilling med stemmen etter oppstart/tillatelse, synlig rom og avbrudd uten samtalepanel. FL09 prioriteres foran rytmeprototypen; eksisterende stemmenavn, kvoter og lagringer beholdes. Nye FL10 gir grunnforklaring før første handling og en spillbar introduksjon der spilleren prøver en egen idé. Innføringen kan hoppes over eller hentes frem igjen, bruker riktig betjening for valgt modus og skal ikke tvinge frem én løsning.

**Historisk status før senere mobil-, desktop- og lydpakker:** flytpakkene og observatørrettingen ble publisert som `303e20d`. Lån/kjøp-instruksjonene og korte oppfølgingssvar er presisert; avklaringspanelet holder spørsmål, svarfelt og knapper synlige. 92 regresjonstester og 12 offentlige nettleserprøver består. Ny reell modellprøve gjenstår fordi tidligere API-prøvetelling er uavklart; simulerte svar er ikke bevis på modellens faktiske tolkning. Se [leveransebevis](audit/living-dungeon-paid-loan-2026-10-04/RESULTAT.md) og den styrende flytplanen. Menneskelig vurdering og fysiske kontroller er fortsatt uutført; tidligere leveranser beholder sine kontrollbevis.

## Ny vurdering – sammenhengende spillerprøve av innlevelse

En ny rollebasert prøve har fulgt den faktiske kampanjen fra tur 0 gjennom Watch Room, Kevin, Archive, et eget gjenbesøk hos Kevin og frem til Chairman. Ti ordinære fritekstinnsendinger, ingen testmock, ingen omstart og ingen TTS. Antall underliggende providerforsøk ble ikke målt i UI; dette er ikke påstått ti modellkall. Stoppen skyldtes prøvens forhåndssatte grense, ikke et menneskelig frafall.

**Funn:** Milo–Thud-tråden, arkivets forberedelsesspor og Kevins gave etter reparasjon/tilbakelevering ga en sammenhengende følge av egne valg. Flyten ble brutt av et uklart mislykket ostebytte, ett manglende svar og at et tilbud om sverdet som pant ble avvist av spillets utstyrsmodell. I tillegg uttrykte Witness-replikken fortsatt usikkerhet etter at hun allerede hadde åpnet porten, og rampekvitteringen blandet mellomliggende og endelig plassering.

**Anbefalt neste avgrensede arbeid:** forklar og diagnostiser de observerte avbruddene, støtt det konkrete sverdpant-tilfellet med faktisk eierskap/risiko, og samordne replikker/kortresultater med sluttstatus. Dette er nye vurderingsfunn, ikke utførte rettinger. Spillet er ikke dokumentert lett oppslukende; menneske- og fysisk-utstyrsprøvene står fortsatt åpne. Ingen kode eller ny deployment ble publisert som del av vurderingen.

[Spillerprøve, prioriteringer og skjermbevis](audit/living-dungeon-engagement-retest-2026-10-04/RESULTAT.md).

## Siste pakkestatus – alle seks forbedringer etter spillerprøven levert

**Publisert:** `be77200`, deployment `dpl_35mWSVcwCX56Uf59x4vLWahHnThG`, bekreftet på [delveworn.app](https://delveworn.app/living-dungeon/campaign). Kodepakken `ec0e219` gjennomfører de seks forbedringene; `be77200` retter i tillegg de konkrete dialogbruddene som de ekte AI-prøvene avdekket.

Sammensatte resultater viser faktiske endringer og NPC-svar uten generell «It worked». Avslag og Garys inspektørbløff har tydeligere motiver og grenser i kampanjens AI-kontekst. Resultatet vises straks på mobil og desktop, og første skrivefelt/knapp passer i det kontrollerte desktop-vinduet. Arkivet gir et datert og praktisk spor om Thuds spenne. Kontekstknappene anbefaler ikke lenger arkivpapir som portstøtte, mens fritekst og gamle mekanikker er bevart.

Resultat- og talegjennomgangen retter også at en senere takk kunne skjule et tidligere avslag, og at avkorting kunne fjerne slutten av avslaget. Ny kunnskap stopper handlingskøen for ny vurdering. Historiske lesinger lærer ikke den nye arkivopplysningen bakover i tid; den har en eksplisitt ny lesehandling og et separat kunnskapsfaktum. Ingen brukerlagringer er brukt eller erstattet.

**Kontroll:** målrettede enhets-/integrasjonsgrupper, eksakt avspilling av alle fire ekte svar, TypeScript, lint og endelig produksjonsbygg består. Offentlig nettleserkontroll ga **25 bestått og 2 bevisst utelatte desktop-kontroller** på tre profiler. Tall og overlapp er spesifisert i [leveranserapporten](audit/living-dungeon-player-fixes-2026-10-04/RESULTAT.md). Første mobilavkortingsfeil, utdaterte testforventninger og en rettet testimport er bevart som bevis.

**Ekte AI:** fire hovedforespørsler, fem providerforsøk, null TTS. De avdekket fortsatt feil i Garys nøkkel-/handlingsløfte og Witness’ påstander om dør og rapport. Rettingene fjerner motstridende instruksjoner og stopper de konkrete ugyldige nye svarene før utførelse. De siste promptendringene er kontrollert med innfangede og simulerte svar, **ikke en ny betalt AI-runde**. Dette er ikke fire semantisk feilfrie AI-svar eller bevis på menneskelig engasjement. [Faktisk vurdering](audit/living-dungeon-player-fixes-2026-10-04/LIVE_REVIEW.md).

**Neste avgrensede steg:** de seks kodepunktene er gjennomført. Menneskelige førstegangsspillere, fysisk iPhone, mikrofon, hørbar Marin og VoiceOver gjenstår etter eksisterende prøveprotokoll. Modeller, Marin, kvoter og standardreise er uendret. Ingen ny automatisk utviklingsønskeliste er lagt til.

## Forrige pakkestatus – gjennomført kampanjeleveranse

**Publisert:** [The promises we carry](https://delveworn.app/living-dungeon/campaign), runtime `ee8f824`, deployment `dpl_Hf4FJzNu5kzTWNwC87tsyRc3rAdh`. Ny separat elleveromsreise med `campaignVersion: 1` og egen lagringsplass. Standardreisen og historiske lagringer er bevart.

HD01–HD08 er levert med Milo–Thud-tråd, egne attribuerte kunnskapskilder, konkrete personreaksjoner, tilstandsavhengige situasjoner og gyldige korte/lange avslutninger. HD09 har etterprøvbar oversikt over eksisterende risiko/motspill; betinget ny taktikk og Witness-agenda er ikke valgt uten menneskelig begrunnelse. HD10 har to nye malte kildegjenstander og kontroll av 24 tilstander på begge nettleserprofiler. HD11 har sammenhengende alternative forløp, ekte avgrensede AI-prøver og rettet inkonsistens i kreative treverktøy. HD12s tekniske utgivelsesdel er gjennomført; menneskeprøvene står åpne.

Kontroll: 22 grunnlags-/gren-/historiske tilfeller, 21 fortellingsprøver, 5 uavhengige motortilfeller, 4 kø-/reaksjonsprøver, 1 AI-grensetest, 12 kreative regresjoner og 4 innfangede AI-/kildeprøver. Bred journey-suite bestod 913 av 915 i første kjøring; de to testforventningene for ny lagringsnøkkel er rettet og kontrollert med 5/5. Alle opprinnelige feil bevares i bevismappen. Lokale funksjonsprøver gir 10/10 unike desktop/WebKit-tilfeller; galleriets første Alcove-feil er lukket, og kildevisning er etterkontrollert med 14/14. Typekontroll, lint og produksjonsbygg er bestått. Offentlig kontroll bestod 22/22 funksjonsprøver og 2/2 heisplateprøver på desktop/WebKit.

Fire hovedforespørsler og fire providerforsøk, null TTS. Første kreative forslag ble faktisk avvist på grunn av en motorinkonsistens; dette er rettet uten betalt omkjøring. De tre neste mekaniske AI-kontrollene bestod. En Milo-replikk la til ustøttet kronologi/kildeblanding; kildeinstruksjonen er strammet inn og kontrollert gratis. Det opprinnelige svaret står uendret, og den nye formuleringen er ikke fremstilt som live-verifisert. Modeller, Marin og kvoter er uendret.

**Neste avgrensede oppgave krever mennesker:** følg [prøveprotokollen](audit/living-dungeon-campaign-2026-10-04/HUMAN_PLAYTEST.md) med tre nye spillere på dagens standard og tre andre på den nye varianten, samt én–to erfarne med egne ideer. Kontroller fysisk iPhone, mikrofon, hørbar Marin og VoiceOver separat. Ikke gjør den nye varianten til standard eller påstå bekreftet engasjement før observasjonene finnes. Ingen obligatorisk kodeleveranse er utsatt bak en ny ønskeliste.

[Sluttrapport](audit/living-dungeon-campaign-2026-10-04/RESULTAT.md) · [HD01–HD12 og risikotabell](audit/living-dungeon-campaign-2026-10-04/PLAN_COVERAGE.md) · [Visuell kontroll](audit/living-dungeon-campaign-2026-10-04/visual-review/README.md) · [Faktisk AI-vurdering](audit/living-dungeon-campaign-2026-10-04/LIVE_SEMANTIC_REVIEW.md).

Statusen over overstyrer historiske planformuleringer nedenfor. Designhypotesen om engasjement er fortsatt uavklart.

Dette er den styrende planen for neste utviklingsrunde i **hele den eksisterende reisen med elleve rom**, inkludert forgreninger, retur, korte avslutninger, tale, mobil og gjenspilling. [Den første designplanen](LIVING_DUNGEON_SPENNING_OG_INNLEVELSE_2026-10-04.md) er grunnlaget for åpningen. [Forrige tekniske arbeidsplan](LIVING_DUNGEON_ARBEIDSPLAN_2026-10-03.md) beholder sin ferdigstatus og sine kontrollbevis. Historiske forslag til allerede utførte rettinger er ikke nye oppgaver her.

**Målet er at spilleren vil oppnå noe, finner på sin egen fremgangsmåte, merker at den betyr noe, og får lyst til å svare på det som skjer. Spillerens kreativitet skal forbli sentral.** En sterk løsning kan gjøre et rom kort, skåne alle, omgå vår scene eller avslutte reisen tidlig. Dette er ønskede utfall.

Spillet har nå mye mekanisk frihet. Den anbefalte endringen er å bruke denne friheten til tydeligere personlige interesser, forskjellige typer situasjoner og følger som blir relevante senere. Nye rom, mer dialog og mer motstand er ikke selvstendige mål. Vi skal gjøre hele reisen interessant å velge mellom, uten å kreve at alle spiller gjennom alt.

## Beslutninger som styrer arbeidet

1. Behold dagens elleve rom og forbindelser. Gi hvert område en særskilt opplevelse og en tydelig nytte av spillerens valg.
2. Prøv en personlig Milo–Thud-tråd: Milo har lovet Thud en vei ut, men ønsker selv å komme hjem. Dette er foreslått ny bakgrunn, ikke etablert spillhistorikk.
3. Gi den siste delen et eget frivillig formål: åpne brukbare rømningsveier for den neste som trenger dem. Dette bygger på den faktiske manifolden, ikke en oppdiktet redning av ukjente fanger.
4. La relasjon, kunnskap, utstyr, konstruksjoner og åpne ruter være progresjonen. Ikke legg på XP eller utstyrstall for å gi inntrykk av fremdrift.
5. Vis viktige hendelser i rommet. Kort tale, tekst og animasjon skal forklare samme faktiske utfall og gi plass til spillerens neste idé.
6. Innfør nye regler og fortellingsfakta i en separat, versjonert reise. Bevar alle gamle lagringer og muligheten til å fortsette dem.
7. Bruk menneskelige prøver til å velge mellom designforslag. Kodeprøver og simulerte spillere dokumenterer funksjon og logikk, ikke at spillet er gripende.

## Utgangspunkt og bevisgrenser

Planen bygger på lokal kode og dokumenterte leveranser ved `3e77175`; sist dokumenterte publiserte spillkode er `c65c93a`. Det er ikke gjort en ny produksjonsgjennomspilling eller en ny menneskeprøve i planarbeidet.

Allerede levert og skal videreføres: frie engelske forespørsler, kontakt og gange, kamp og retrett, kast og brann, materialbruk og gjenbruk, avtaler og eierskap, Milos konkrete hjelp og venting, faktiske rapporter, synlig ildberedskap hos Echo, Thuds hjemreise, malte materialer og maskintilstander, kortere avspilling og historikksikring. De opprinnelige Delveworn-navnene beholdes: **Miss Morgue (Witness)** og **The Chairman Below (Echo)**.

De tidligere simulerte spillerne og den tekniske gjennomspillingen har avdekket nyttige feil. De dokumenterer ikke dagens vanskelighetsgrad eller menneskelig innlevelse. Fysisk iPhone, mikrofon, hørbar Marin og VoiceOver er fortsatt egne uutførte kontroller.

Tre hypoteser skal styre de første prøvene: En person man bryr seg om kan gi mer driv enn enda en stengt port; en forståelig endring i situasjonen kan gjøre neste idé interessant; en synlig og personlig respons kan gjøre en vellykket handling mer tilfredsstillende. Ingen av disse er bevist for dette spillet ennå.

## Reisen og dens ulike avslutninger

Dette er dagens fremoverretning. Returforbindelsene beholdes; de er forenklet i kartet. Overflaten er et sluttmål, ikke et tolvte spillrom.

```mermaid
flowchart TD
  W[The Watch Room] --> K[Kevin’s Stores]
  K <--> A[The Supply Alcove]
  K --> R[The Listening Archive]
  R --> E[Echo’s Threshold]
  E --> S[Surface]
  E --> F[The Flooded Works]
  E --> P[The Beast Pens]
  F --> L[The Old Lift]
  P --> L
  L --> S
  L --> B[The Broken Foundry]
  L --> O[The Overseer’s Office]
  B --> H[The Dungeon Heart]
  O --> H
  H --> S
```

Når manifolden faktisk åpnes, finnes det i tillegg direkte overflateruter fra Works, Pens, Foundry og Office. Å åpne dem frigjør ikke lenkede personer og sender ingen automatisk hjem. Thud kan allerede komme hjem via fungerende heis; Heart skal ikke gjøres nødvendig for hans redning.

| Del | Spillerens mulige drivkraft | Ønsket rytme | Fullverdig avslutning |
| --- | --- | --- | --- |
| Watch Room til Echo | Få Milo fri, bli kjent med ham og finne en vei ut på egne premisser. | Umiddelbart problem, humor, samarbeid, oppdagelse, møte med tidligere følger. | Dra hjem ved Echo med den faktiske følgen av egne valg. |
| Works og Pens til Lift | Undersøke dypet, hjelpe Thud, eksperimentere eller finne en annen vei. | To ulike innfallsvinkler som møtes i en synlig oppnådd mulighet. | Bruk heisen hjem, med eller uten gjennomført Thud-redning. |
| Foundry og Office til Heart | Lære hva systemet gjør, skaffe handlefrihet eller la åpne rømningsveier bli igjen. | Forberedelse eller forhandling, så et eget inngrep med synlig virkning. | Dra hjem fra Heart eller en faktisk åpnet nødutgang. |

Ingen avslutning skal kalles mindreverdig fordi spilleren ikke besøkte alle rom. Etter en god kort reise kan gjenopptakelse eller en trygg fortsettelseskopi være mer interessant enn en påtvunget lang kampanje. Det eksisterende skillet mellom original og kopi må fortsatt være tydelig.

## Personene og det spilleren skal kunne oppleve med dem

Følgende er anbefalt karakterarbeid. De nye Milo–Thud-faktaene og presentasjonsgrepene må innføres uttrykkelig; de skal ikke diktes inn i eldre journaler.

| Person | Konkret interesse og motsetning | Arbeid og personlig utbetaling |
| --- | --- | --- |
| Tilly | Hjelpe spilleren med deres mål, men være ærlig om antakelser og det hun ikke vet. | La en faktisk tidligere rettelse påvirke et senere relevant forslag. Reager kort på spillerens metode når noe vesentlig skjer. Ingen automatisk fasit eller applaus etter hver tur. |
| Milo | Fremstå kompetent, komme hjem og håndtere sitt eget løfte til Thud. | Vis lettelse, humor og reelt samarbeid. La spilleren merke at hjelpen deres betyr noe, også når Milo venter eller sendes hjem. En fraværende Milo snakker ikke fra et annet rom. |
| Gary | Holde kontroll over posten og egne eiendeler. | Gjør konkrete avtaler og eksisterende varsler forståelige. En forhandling, en avvæpning og en bløff kan gi ulik lokal reaksjon uten en skjult generell tillitsmåler. |
| Kevin | Få lageret til å fungere og få lånte ting tilbake. | La faktisk arbeid og et holdt løfte gi gjenkjennelig takk og eksisterende gave. Han kan like spilleren og likevel eie tingene sine. |
| Miss Morgue | Dokumentere det hun faktisk ser og kontrollere passasjen. | Vis registrering og rapportbevegelse. La spilleren utfordre hva hun observerer eller vil gjøre, uten at vennlig samtale automatisk sletter fakta. |
| The Chairman Below | Beholde kontroll ved terskelen og få en konkret grunn til å slippe noen gjennom. | La mottatte rapporter gi spesifikk oppførsel og eksisterende fysisk beredskap. Et smart tilbud kan fortsatt løse møtet raskt. |
| Thud | Bli fri og bestemme over seg selv. | Gi ham et svar og en avreise som gjør at han oppleves som en person, også når spilleren først kom for seletøyet. Hjelp gir ikke automatisk eierskap til utstyret hans eller plikt til å arbeide for spilleren. |
| Overseer | Beholde myndighet over kontrollene. | La samtalen handle om faktisk kontroll: hvem holder seglet, hva tillatelsen gjelder, og hva spilleren vil gjøre. Ingen tankelesing eller kunnskap om Echos rapporter uten en virkelig kilde. |

Milos personlige kart skal ikke gjøres til en obligatorisk betaling. En replikk om Thud skal komme naturlig én gang eller ved spørsmål, ikke som gjentatt press. Andre kilder må gjøre reisen forståelig dersom Milo mangler. Ubesøkte rom og ukjente personers skjebne forblir ukjent.

## Arbeid i hvert av de elleve rommene

Hver romleveranse skal ha en kort situasjonsbeskrivelse, observerbare muligheter, minst én følge som er nyttig senere, og alternative gjennomspillinger. Eksemplene under er designforslag, ikke obligatoriske handlinger eller ferdig implementerte scener.

### The Watch Room

**Opplevelse:** Et menneskelig problem og en anledning til å overraske spillet fra første handling.

Behold Milos frivillige inspektørbløff og gjør Garys nøkkel, Milos låste lenke og veien videre lett å oppfatte. La figurene rette seg mot det de faktisk reagerer på. Spilleren kan spille med i bløffen, avvise den, forhandle, distrahere, bruke noe fysisk eller velge kamp. Første skjerm skal vise rommet og situasjonen fremfor en lang forklaring av systemene.

Etter faktisk frigjøring får Milo én passende reaksjon på metoden. Et senere samarbeid skal kunne vise at han er mer enn den som blir reddet. Unngå å fortelle hele Thud-historien før spilleren har fått handle.

**Ferdig når:** Minst tre vesentlig forskjellige metoder og én uforberedt idé er prøvd uten fasitsetning. Menneskeprøven viser om spilleren skjønner hva de forsøker å oppnå og hvem Milo er; hvor fort rommet løses er ikke i seg selv en kvalitetsdom.

### Kevin’s Stores

**Opplevelse:** Et pusterom der samarbeid og forberedelse gir en grunn til å bry seg om gjenstander og avtaler.

Presenter den ødelagte rampen som noe som hindrer Kevin i arbeidet. Gjør det lesbart hva som blir stående i en reparasjon, hva som er lånt, og hva spilleren kan ta med. Behold reparasjon, line, omvei og troverdige alternative konstruksjoner. Ikke innfør knapphet bare for å tvinge én løsning.

Prøv én konkret forbindelse til Archive: noe spilleren lager før Witness ser dem, er ikke automatisk en observert konstruksjon der. Ikke lov at gjenstanden eller senere bruk er usynlig. Kevins eksisterende takk, mulige hammergave og sårbehandling skal presenteres når faktiske vilkår er oppfylt, uten en ny oppdragsmeny.

**Ferdig når:** Valgt materiale, eierskap og støtte består ved retur, og spilleren kan forklare hvorfor de forberedte seg eller valgte å gå videre. En oppfinnsom løsning som både hjelper Kevin og bevarer ressurser godtas.

### The Supply Alcove

**Opplevelse:** Frivillig oppdagelse og et trygt sted å prøve en egen konstruksjon.

Gi rommet en tydelig rolle som valgfri ressurs- og forsøksplass. Vis materialegenskaper og faktiske mengder i grafikk og inspeksjon. Hovedteksten skal ikke oppliste ferdige oppskrifter. Milo kan hente, bære eller hjelpe dersom han faktisk er der og kan gjøre det.

Knytt nyttig funn til senere fri bruk: demping, skjerming, støtte eller en annen understøttet funksjon spilleren foreslår. Det skal gå an å gå inn, se seg om og forlate rommet uten en kvitteringsserie eller full tømming av gulvet.

**Ferdig når:** Et besøk kan gi en nyttig egen idé, men ingen senere fremdrift forutsetter alcove-materialer. Henting, demontering, retur og gjenlasting bevarer mengde og eierskap.

### The Listening Archive

**Opplevelse:** Oppdagelse under oppsyn, der spilleren forstår hvem som vet hva.

Legg til én konkret, datert Thud-oppføring som ny fortellingsgjenstand eller registrering. Den oppgir kilde og sist kjente forhold, ikke sanntidskunnskap. Den kan undersøkes uten et bestemt spørsmål. Milos løfte er hans; funnet registrerer ikke automatisk et spillerløfte.

Vis at Miss Morgue registrerer og faktisk frakter rapporter. Skill tydelig mellom sett, ventende, stoppet og levert. All videre tekst og Tillys forslag må bruke den riktige tilstanden. Åpne inspeksjoner kan forklare reglene; hovedpresentasjonen skal først vise situasjonen.

**Betinget nytt motspill:** Prøv den varslede undersøkelsen av en stengt conduit fra den første designplanen. Witness må ha sett stengingen, kunne nå luken og få én faktisk anledning etter spillerens neste hele forsøk. Når hun forlater porten, skal den fysiske endringen kunne utnyttes. Ingen gjenoppståtte stoppede rapporter, evig gjenåpning eller timer mens spilleren tenker.

**Ferdig når:** Spilleren kan forklare hva Echo faktisk kan vite, og kan velge samtale, kontroll av observasjon, fysisk inngrep eller videre reise. Det nye motspillet beholdes bare dersom det skaper et interessant valg fremfor å annullere løsningen.

### Echo’s Threshold

**Opplevelse:** Møte følgene av egne metoder, og deretter velge hva man vil videre.

Gjør forskjellen mellom ingen rapport, faktisk levert rapport og stoppet rapport synlig i Chairman sin første relevante reaksjon. Bruk det eksisterende endelige ildmottiltaket som modell for etterprøvbar beredskap. Ikke legg automatisk på flere mottiltak.

Møtet skal være konkret: et tilbud, en risiko, et fysisk forhold eller et kunnskapsovertak spilleren kan påvirke. En avtale må vise sin faktiske betaling og åpning. En allerede åpen port skal ikke selges igjen. Etter løsningen vises forskjellen mellom overflaten og de to veiene nedenfor, knyttet til det spilleren faktisk vet.

**Ferdig når:** Fredelig, fysisk og kampbasert løsning kan gi forståtte følger. Spilleren kan velge kort flukt uten skyldtekst. De som velger dypet, skal kunne ha en egen grunn utover at knappen ser ut som eneste fortsettelse.

### The Flooded Works

**Opplevelse:** Å få en fysisk idé til å virke og se at den endrer mer enn det aktuelle rommet.

Vis vann, pumpe og sluse som en sammenheng. Hovedpresentasjonen beskriver det man kan se: sperret vei, ødelagt pumpe, en sluse som vil tilbake. Inspeksjon og spørsmål gir nøyaktige regler. Ikke gi falskt tidspress med «rising water» når ingen slik utvikling er modellert.

La spilleren holde, kile, binde, reparere, lage en overgang eller ta Pens-ruten. Milo skal støtte den faktiske valgte løsningen og kunne bli avløst av en fysisk konstruksjon. Gjør overgangen fra bare fremkommelig vei til faktisk vannkraft synlig. Senere rom skal vise hvorfor denne forskjellen betyr noe.

**Ferdig når:** Det finnes en gjennomføring uten vannkraft og en med vannkraft, begge forståelige. Å hente tilbake en montert del har den riktige varslede følgen; den kan ikke fortsette å virke et annet sted samtidig. Ingen fast én-oppskrift-sekvens.

### The Beast Pens

**Opplevelse:** Møte personen bak en omtale, og oppdage forskjellen mellom å få et verktøy og å hjelpe noen.

La Thud ha en kort konkret respons på sin situasjon og på hvordan spilleren nærmer seg. Milos løfte kan få en personlig utbetaling her, dersom Milo er til stede og kjenner fakta. Hvis ikke, fungerer møtet på egne premisser.

Behold frigjøring, mat, forhandling, overlevering, risikabelt tyveri og muligheten til å gå videre. Seletøyet skal ikke være eneste heisløsning. Etter frigjøring må Thud kunne spørre om en brukbar vei uten å påføre spilleren et nytt løfte. En lokal invitasjon sender ham først hjem når den reelle ruten er sjekket.

**Ferdig når:** Thud kan være fortsatt fanget, fri og igjen, eller faktisk hjemme, med riktige reaksjoner og gjenstander. Spilleren får ingen automatisk moralsk dom. En rask full redning skal kunne avslutte denne personhistorien uten Heart.

### The Old Lift

**Opplevelse:** Et tydelig resultat av tidligere arbeid og et ekte valg om å stoppe eller fortsette.

Vis forskjell på reparert hånddrift og vannkraft. Knyt den fungerende heisen til spillerens konkrete materialer og arbeid fremfor et generisk «It worked». Behold muligheten til å vende tilbake for Thud, hente Milo eller dra hjem.

**Ny foreslått opplysning:** En enkel fysisk maskinplan viser at Heart-manifoldens fire nødutganger går til Works, Pens, Foundry og Office. Den forklarer hva spilleren kan velge å åpne videre nede. Dette gir en grunn til siste del også når Thud allerede er hjemme. Ingen oppdiktede fanger eller påstått katastrofe trengs.

**Ferdig når:** Spillerne kan skille mellom å ha fått en vei ut og å ville åpne flere. Både manuell og drevet rute fungerer. Heisen blir ikke et nytt obligatorisk reparasjonshinder hvis den allerede virker.

### The Broken Foundry

**Opplevelse:** Lage noe med et eget formål og navn, og bruke det til å få handlefrihet senere.

Presenter varme, skadet utstyr og løse materialer som en forståelig arbeidsplass. Behold faktisk kjøling fra Works eller flasken. Utstyr skal få funksjon gjennom reell konstruksjon og materialer, ikke fordi AI liker navnet.

La spilleren arbeide mot sitt eget mål: varmebeskyttelse, et tungt brekkverktøy eller en annen allerede understøttet konstruksjon. Vis komponentene, verktøyet som ikke forbrukes og hva som faktisk er tatt i bruk. Hvis vannkraft allerede gir ønsket tilgang til manifolden, skal Tilly kunne si at smiearbeidet er valgfritt.

**Ferdig når:** Et selvnavngitt verktøy virker i Heart etter de samme reglene som et kjent navn. Spilleren kan også gå forbi, velge Office eller bevare materialene. Utbetalingen ved bruk av verktøyet er synlig og ikke bare en ny statistikk.

### The Overseer’s Office

**Opplevelse:** Forhandle om reell myndighet, med mulighet til å omgå den.

Bygg samtalen rundt hva spilleren faktisk vil gjøre med systemet. Overseer kan verdsette kontroll og dokumenterbare avtaler uten å kreve ett bestemt bytteobjekt. La et konkret mottilbud være forståelig og mulig å avslå; ikke krev en ny sideoppgave for hvert avslag.

Skill gave, lån, overlevering og segl montert i register. Vis at personen går nær nok ved overføring, at seglet fysisk bytter plass, og at registerets signal gjelder kontrollmyndighet. Det er ingen rapportkanal fra Witness hit. Registeret gir i dagens motor generell myndighet til Heart-kontrollene. En muntlig avtale om bare å åpne nødutganger kan være et løfte, men er ikke en teknisk sperre på andre kontroller; manus og Tilly må ikke hevde det. Egen varmebeskyttelse eller kjøling kan gjøre denne forhandlingen unødvendig for spillerens mål.

**Ferdig når:** Spilleren kan få en konkret tillatelse, omgå myndigheten eller ta en reell risiko. Avtalen gir nøyaktig de handlingene den gjelder, og eierskap og montert segl stemmer ved retur. Ingen universell lydighet etter én hyggelig replikk.

### The Dungeon Heart

**Opplevelse:** Bruke det man har oppnådd til et selvvalgt inngrep og se en konkret følge.

La hovedscenen skille mellom rømningsmanifold, governor og den allerede åpne hjemveien. Før en handling skal det være mulig å forstå hva den endrer, hva som kan reverseres, og hva som blir ødelagt permanent. Bruk redskap, vannkraft eller faktisk myndighet spilleren har skaffet seg.

Hovedutbetalingen er de fire faktiske rømningsveiene. Vis endret mekanisk tilstand, hvilken forbindelse som nå er åpen, og en valgfri mulighet til å prøve ruten i et kjent rom. Hvis Thud fortsatt er igjen, kan dette gi en ny vei hjem etter lokal invitasjon. Hvis han er hjemme, er de åpne rutene fortsatt en egen fysisk endring.

**Governor-avgrensning:** Behold reversibel stans, restart og permanent ødeleggelse som valgfrie maskininngrep. Governor styrer ikke heisen eller kjølingen i dagens regler. Denne planen innfører ingen ny stor moralsk konflikt eller usynlig global virkning for å gjøre den mer dramatisk. Vis og beskriv dens faktiske omfang.

**Ferdig når:** Slutten kan knyttes til spillerens metode, hvem som faktisk kom ut og hvilke ruter som står åpne. Hjemreise uten maskininngrep fungerer. Ingen tekst lover at alle er reddet eller at ingen kan fengsles igjen.

## Avslutninger og nederlag

Lag en kort scene før detaljregnskapet, med de personene og eiendelene som faktisk er der. Bruk først én personlig følge og én gjenkjennelig følge av spillerens metode. La full journal være tilgjengelig uten obligatorisk lang opplesning.

| Utfall | Det avslutningen skal gi tilbake |
| --- | --- |
| Flukt ved Echo | Anerkjenn Milos faktiske redning og spillerens måte å komme gjennom på. Ingen antydning om at en kort reise er mislykket. |
| Flukt ved Lift | Vis at tidligere arbeid ga en brukbar hjemvei. Skill mellom Thud hjemme, fri men igjen og fortsatt fanget. |
| Hjemreise fra Heart eller nødutgang | Vis hva som ble endret og faktisk står igjen: åpne ruter, monterte deler og maskintilstand. En hjemsendt Thud trenger ikke en ny redningshistorie. |
| Spilleren alene | Vis hvem som faktisk er hjemme og hvem som fortsatt venter eller er igjen. Ingen fjernreplikk eller oppdiktet gjenforening. |
| Nederlag | Gjør årsaken og utfallet forståelig. Forklar tilgjengelig restart, arkiv eller annen faktisk viderehandling uten å endre historikken eller late som kampen ble vunnet. |

En tidligere betalt hammer skal ikke dukke opp i spillerens hånd i sluttbildet. Et navn på en gjenstand er ikke bevis på at den ble laget eller beholdt. Kort ettertekst må heller ikke beskrive ukjente personers tilstand som et observert faktum.

Dagens tap ved at spilleren eller Milo blir beseiret må inngå i vurderingen av risiko, særlig når Milo får en sterkere personlig rolle. Kontroller at skade, fare og alternativer er forståelige før et bevisst risikoforsøk, og at avslutningen ikke oppleves som en teknisk feil. Endre ikke tapsregler eller innfør automatisk gjenoppliving bare for å beskytte manus.

En eventuell retur fra overflaten skal presenteres som et nytt frivillig valg, med helse, eiendeler og tidligere følger beholdt. Den første flukten forblir en faktisk fullført hendelse. Ingen slutt skal holde tilbake den følelsesmessige utbetalingen for å presse spilleren til mer spilling.

## Følger som skal bære mellom rom

Dette er et konkret arbeidsregister for sammenheng, ikke nye automatiske oppdrag. En linje regnes først som levert når årsak, følge og senere presentasjon er kontrollert sammen.

| Tidlig valg eller funn | Senere faktisk forskjell | Arbeid som gir forskjellen betydning |
| --- | --- | --- |
| Milos faktiske redning og samarbeid | Følgesvenn, hjelp, venting eller hjemreise. | Reaksjon på metoden og senere hjelp, uten å tilskrive spilleren en usett redning. |
| Milos nye løfte og datert Thud-oppføring | Spilleren har en mulig personlig grunn til å besøke Pens. | Kildestyrt kunnskap og en frivillig oppfølging; ingen automatisk spilleravtale. |
| Kevins reparasjon, lån og retur | Bestående konstruksjon, korrekte eiendeler og eventuell faktisk gave. | Personlig takk og gjenkjennelig bruk av gaven senere; ingen materiell duplisering. |
| Bygging før eller under Witness-observasjon | Ulikt grunnlag for en mulig rapport. | Vis hva som ble sett og sendt. Besittelse alene skal ikke påstå en observert bygghendelse. |
| Rapport levert eller stanset | Echo vet forskjellige ting og kan ha endelig fysisk beredskap. | Tydelig møte med årsaken og mulighet til å endre metode. |
| Works valgt som passasje eller kraftkilde | Forskjell ved heisen, smiekjølingen og manifolden. | Vis hvilken tidligere handling som gir nåværende mulighet, og hva som skjer ved demontering. |
| Thud fri, seletøy overført eller beholdt | Forskjellig personstatus, eierskap og tilgjengelig materiale. | En selvstendig person og konkret avreise fremfor en belønningsautomat. |
| Selvlaget varmebeskyttelse eller fysisk segl | Forskjellige måter å betjene Heart på. | Synlig bruk av det spilleren faktisk skaffet, uten obligatorisk besøk i begge grener. |
| Manifold åpnet eller lukket | Fire reelle direkte ruter endres. | Gjenbesøk og faktisk utgang bekrefter virkningen. Governor holdes atskilt. |
| Spillerens rettelse til Tilly | Et senere relevant råd bygger på den lagrede preferansen. | Vis én konkret sammenheng ved behov; nye ønsker kan overstyre tidligere råd, ikke historiske fakta. |

## Spennende valg og rettferdig risiko

Kamp er allerede mulig, med forsvar, avvæpning, retrett, overgivelse, hindringer og brann. Kevin har allerede en avgrenset sårbehandling. Vi skal først undersøke hvor disse mulighetene skaper ulike valg; mer helse og skade hos motstanderen er ikke en egen forbedring.

For Gary, Witness, Echo, Thud og Overseer skal én kontrolltabell angi: hva personen vil, hva som utløser motstand, hva spilleren kan observere før risiko, hvilke flukt- og samtalemuligheter som faktisk finnes, og hva en vellykket kreativ løsning endrer. Ingen skal angripe bare fordi en fredelig spiller har hatt det for lett. En kort kamp eller fredelig løsning kan være vellykket design.

Prøv om eksisterende varsler og fysiske hindringer gir grunn til forsvar, avvæpning, retrett eller endret plassering. Dersom samme trygge angrep gjentas uten meningsfulle valg i menneskeprøven, velg høyst ett nytt, varslet fysisk trekk for én motstander. Det må kunne påvirkes med flere metoder og ha en avgrenset varighet. Ikke bygg en generell kamptaktikkmotor nå.

Forsøk kan mislykkes, koste noe og endre situasjonen. Vis den faktiske årsaken og en ny relevant mulighet fremfor samme avvisning. Ikke gi gratis ønsket utfall for å unngå skuffelse. Samtidig skal en uforstått kommando eller AI-feil ikke telle som en bevisst risikohandling.

Varsler drives av gyldige handlinger som bruker turer, aldri av tenketid, lesing, gratis gange, lydavspilling eller venting på en modell. Vanlige handlinger som koster én tur beholder direkte utførelse. Risiko- og konsekvenstekst skal stå i forhold til det som kan tapes; ingen universell ny bekreftelsesboks.

## Tempo, tale og kontroll over egne ideer

Spilleren skal kunne oppfatte situasjonen, uttrykke en idé, se den utført og velge hva de vil etterpå. Kartlegg denne sløyfen i alle tre deler, også for sammensatte handlinger og retur til kjente rom.

- Hovedvisningen viser situasjonen og observerbare egenskaper. Nøyaktige regler og foreslåtte metoder finnes gjennom inspeksjon og Tilly når spilleren ber om dem. Relevant fare skal ikke skjules for å bevare et mysterium.
- Kortutfallet viser viktig sluttfakta og, når relevant, én kort personreaksjon. Tap, skade og avbrudd skal ikke forsvinne bak en vits eller takkereplikk.
- Usendte køideer kan vente når en faktisk ny avtale, et varsel eller viktig opplysning endrer neste valg. Småprat stopper ikke køen. Bevar redigering, sletting og tydelig køstatus på desktop og mobil.
- Skille mellom å stanse opplesning, stanse animasjon, erstatte en usendt idé og angre en utført handling skal være tydelig. Planen innfører ingen tilbakespoling av allerede lagret verden.
- Behold Marin-oppsettet, riktig replikkrekkefølge, eksisterende 2× og Done, og kort rutineavspilling. Opplesningen skal følge det relevante øyeblikket, ikke først komme når situasjonen er over.
- Mål separat tid til første respons, AI-resultat, første synlige endring og ferdig avspilling. Bruk samme versjon, enhet og forsøksklasse ved sammenligning. Definer ytelsesbudsjett fra en fersk grunnmåling; tidligere seks kall er ikke en generell svartidsgaranti.

Tillys hints skal svare på det spilleren ber om: beskrivelse, idéhjelp eller konkret fremgangsmåte. Hun skal kunne gi en direkte forklaring når det ønskes. Et ubedt løsningsforslag hver tur undergraver spillerens initiativ.

## Grafikk, bevegelse og lyd gjennom hele reisen

Det er allerede levert omfattende malt grafikk og maskintilstander. Denne pakken handler om rommenes lesbarhet, særpreg og gjenstående tilstander, ikke om å bestille alle bildene på nytt.

Lag en kontaktarkoversikt for hvert rom med relevante før- og ettertilstander. Kontroller karakterproporsjoner, fotpunkt, overlapping, perspektiv, skygge, trykkflate og plass til forflytning. Interaktive ting skal skilles fra dekor, og en ødelagt, brukt, slukket, båret eller montert gjenstand skal ikke vise sin gamle tilstand. Nye Thud-opplysninger og maskinplanen trenger grafikk som passer Delveworn, hvis de blir fysiske gjenstander.

Gi romgruppene forskjellig sanselig karakter gjennom eksisterende miljøer: varm og trang åpning, roligere lager, tørt arkiv, makt ved terskelen, vann i Works, et personlig møte i Pens, høyde og bevegelse ved Lift, metall og varme i Foundry, ordnet kontroll i Office og tydelig maskineri i Heart. Dette er art direction, ikke bevis på spillmekanikker eller fare.

Bruk reell handling til å motivere bevegelser: nærme seg før samtale og overføring, frigjøre lenke ved personen, undersøke luken ved luken, bære rapporten og faktisk forlate rommet ved avreise. Eksisterende gangretning og kontakt beholdes. Stillestående personer kan ha diskret liv og blikk, men tilfeldig vandring skal ikke endre taktiske forhold uten en verdenshandling.

Rom- og handlingslyd er en konkret prioritert leveranse etter brukerens tilbakemelding 5. oktober, med første avgrensede Watch Room-pakke i [gjeldende flytplan](LIVING_DUNGEON_ARBEIDSPLAN_FLYT_2026-10-04.md#ny-prioritet-hørbare-handlinger-og-et-levende-rom). Lydene skal følge faktisk tilstand og synlige hendelser og kunne dempes. Ikke la atmosfære konkurrere med Tillys stemme. Alle nødvendige opplysninger må fungere uten lyd og uten animasjon. På mobil skal det viktigste utfallet være synlig i rommet med én tydelig vei tilbake til handling; ingen stor dialogflate over hele det hendelsen gjelder.

## Lærebarhet, tilbakekomst og gjenspilling

Nye spillere skal ha én tydelig inngang til den nye varianten, en kort forklaring av fri handling og tilgang til hjelp. Behold historiske reiser tilgjengelige uten å vise utviklingsgenerasjoner som konkurrerende hovedspill. Undervis gjennom den faktiske situasjonen, og tilby tutorial ved behov fremfor å kreve flere introduksjoner.

Ved gjenopptakelse vises kort hvor man er, eget lagret mål, siste viktige endring og eventuelle aktive varsler eller avtaler. Ikke gjenta en ferdig karaktersekvens. En gjenbesøkt person skal kjenne lokale avtaler og relevante egne hendelser, ikke hele spillerens private journal.

Belønning for gjenspilling skal først komme fra andre egne ideer, rutevalg, relasjoner og gjenbruk av materialer. Vi skal kontrollere at en andre reise kan bli meningsfullt forskjellig med samme start, uten jakt på riktig formulering.

**Betinget siste utvidelse:** Bare dersom erfarne spillere observerbart gjentar samme vei fordi startvalgene er uttømt, prøv to håndskrevne startvarianter med én tydelig endret forutsetning. Vis endringen, bevar lærte grunnregler og lagre varianten. Ikke innfør prosedyregenererte rom, skjulte regelendringer eller tilfeldig avvisning for å skape variasjon.

## Samlet leveranseliste

Tabellen beskriver den avtalte leveransen. Teknisk status og bevis står øverst og i dekningsrapporten; menneske-/utstyrsprøvene er fortsatt uutført.

| Pakke | Leveranse og avgrensning | Avhengighet | Ferdigbevis |
| --- | --- | --- | --- |
| HD01 | Felles romkart, de få nye bakgrunnsfaktaene, kunnskapskilder, personmotiver og oversikt over avslutninger. Separat versjon for nytt innhold. | Ingen. | Sceneark og sannhetstabell for tilstede, ventende, hjemme og ukjent; historiske lagringer uendret. |
| HD02 | Lærebar inngang, viktig resultat og personreaksjon, Tillys hjelp, presis køpause og gjenopptakelse. Bruk eksisterende tale og avspilling. | HD01; testes videre i romleveransene. | Kontroll av enkel/sammensatt handling, rettelse, usendt kø, talestans og mobilvisning; fersk tidsmåling. |
| HD03 | Watch Room, Kevin og Alcove etter rombeskrivelsene, med personlig redning, samarbeid og frivillig forberedelse. | HD01–HD02. | Samtale, fysisk løsning, kamp/omvei, materialgjenbruk og fraværende Milo; første menneskeprøve. |
| HD04 | Archive og Echo, datert Thud-kilde og tydelig rapportkjede. Ny Witness-agenda er et separat betinget delforsøk. | HD03 og kildemodellen fra HD01. | Ingen/stoppet/levert rapport, konkrete alternative løsninger og kort avslutning. |
| HD05 | Works og Pens, forskjellen på passasje/kraft, Milos støtte og Thud som person med egne gjenstander. | HD01–HD04 som sammenhengende grunnlag. | Begge innganger uavhengig, materialer fra ulike kilder, hjelp avbrutt/erstattet, Thud fri/igjen/hjemme. |
| HD06 | Lift som oppnådd mulighet og stoppunkt; ny etterprøvbar opplysning om nødutgangene. | HD05. | Manuell/vannkraft, retur for Thud/Milo, hjemreise og frivillig viderevalg. |
| HD07 | Foundry og Office som forskjellige veier til handlefrihet, uten obligatorisk dobbel oppgaveløype. | HD06. | Eget utstyrsnavn med faktisk funksjon, segl lånt/gitt/montert, alternative kilder til tilgang og omvei. |
| HD08 | Heart, hjemreise og nederlag, personlig kort scene før detaljert journal, synlige nødutganger og sant governor-omfang. | HD04–HD07. | Kort/mellomlang/lang slutt, alle relevante personstatus, gjenbesøk av åpnet rute og eksakt reload. |
| HD09 | Kampanjeoversikt over risiko, motstand, belønning og en eventuell avgrenset ny taktikk etter påvist behov. Ingen generell ny kampmotor. | Løpende med HD03–HD08; sluttvurderes etter dem. | Forståtte faresignaler, brukbare alternativer, reell retrett og ingen skjult straff for smart løsning. |
| HD10 | Målrettet kunst, romlig lesbarhet, stemningslyd og kontroll på fysisk mobil/tale/tilgjengelighet. | Skisser fra HD01; ferdige tilstander fra romleveransene. | Kontaktark, visuell kontroll i alle rom, tekst/lyd av/på, redusert bevegelse, fysisk utstyr der tilgjengelig. |
| HD11 | Hele kreative forløp, ombestemmelse, retur, Tilly-minner og en andre reise. Eventuelle to startvarianter er betinget. | HD03–HD10. | Uforberedte engelske ideer, videreførte følger og historisk kompatibilitet; ingen testskrevet fasitsti. |
| HD12 | Samlet menneskeprøve, avgrenset revisjon, offentlig kontroll og utgivelsesrapport. | Relevante pakker kontrollert. | Menneskelige observasjoner, tekniske bevis og kjente uutførte kontroller rapportert hver for seg. |

Teknisk hovedrekkefølge er HD01 → HD02 → HD03 → HD04 → HD05 → HD06 → HD07 → HD08 → HD11 → HD12. HD09 og HD10 følger romarbeidet og avsluttes før HD11/HD12. Dokumentasjon og sceneskisser for alle områdene kan gjøres tidlig; det er ikke nødvendig å vente med å beskrive siste del.

Første implementeringsleveranse er HD01–HD03 med egen spillbar variant. Den første menneskeprøven av HD03 vurderer inngang, samarbeid og egne ideer. Milo–Thud-hypotesen vurderes først samlet når HD04s opplysning og valget ved Echo også er prøvd. Deretter justeres de senere rommenes utforming før bred omarbeiding. Hvis deltakere ennå ikke er tilgjengelige, kan scenearbeid, teknisk kontroll og isolerte prototyper fortsette; vi skal ikke erklære hypotesen bekreftet eller gjøre en utestet stor variant til standardreisen.

Det settes ingen dato eller åttetimersgaranti før oppgavene er estimert fra den faktiske prototypen. Arbeidet fullføres pakkevis. Hver leveranse oppgir endret opplevelse, kode/utgivelse, kontrollbevis, kjente begrensninger og én neste avgrenset oppgave.

## Prøver av den faktiske spilleropplevelsen

Første runde bruker tre nye spillere på dagens variant og tre andre på åpningen i den nye. La én eller to erfarne spillere prøve egne omveier. Dette er kvalitativ feil- og designleting, ikke et statistisk eksperiment. Ikke bland gjentatte prøver fra samme person med uavhengige førstegangsinntrykk.

Deretter prøves de dypere delene med deltakere som frivillig vil videre. For å kontrollere rom som få naturlig når, kan vi bruke separat merket delprøve med syntetisk inngangstilstand. Den prøven sier noe om forståelse og lokale valg, ikke om naturlig motivasjon til å komme dit. Teknisk grendekning og menneskelig vurdering føres separat. Teknisk kontroll skal dekke alle hovedgrenene fra start til en valgt slutt. Menneskelige delprøver kan undersøke hvert område, men bare frivillig sammenhengende spilling viser om folk selv vil fortsette dit. En maskintestet gren uten menneskeprøve kan være teknisk ferdig og står fortsatt som uavklart for engasjement.

Før utgivelsesbeslutningen fylles denne oversikten med faktiske resultater. Alle menneskeprøver i den nye planen er foreløpig uutført.

| Del som må vurderes | Teknisk status for ny variant | Menneskelig status for ny variant |
| --- | --- | --- |
| Watch, Kevin, Alcove, Archive og kort Echo-slutt | Teknisk kontrollert; se sluttrapport | Uutført; skill inngangsprøve fra hel åpning. |
| Works og vannkraft frem til Lift eller videre | Teknisk kontrollert; se sluttrapport | Uutført; merk fri gjennomspilling eller styrt delprøve. |
| Pens, Thud og manuell heis eller alternativ hjemvei | Teknisk kontrollert; se sluttrapport | Uutført; vurder også frivillig avslag på redning. |
| Foundry til Heart med eget utstyr | Teknisk kontrollert; se sluttrapport | Uutført; prøv egen idé, ikke bare oppgitt oppskrift. |
| Office til Heart med faktisk myndighet | Teknisk kontrollert; se sluttrapport | Uutført; kontroller forstått avtale og kontroll. |
| Retur, valgt slutt og nederlag | Teknisk kontrollert; se sluttrapport | Uutført; skill tilfredsstillende slutt fra bare forstått status. |

Spilleren skal kunne stoppe, dra hjem, velge kamp eller ignorere Thud. Ikke fortell dem hvilken figur de skal bry seg om. Bruk engelsk nøytral introduksjon: “Play however you like. You can stop whenever you want.” Still spørsmål etterpå om hva de forsøkte, hvorfor de valgte det, og hva de mener forandret seg.

Registrer versjon, tidligere erfaring, enhet, eget mål, egne ideer, forventet og forstått følge, behov for hint, meningsløs venting, selvvalgt viderevalg og stoppårsak. Et praktisk avbrudd er ikke kjedsomhet. Et raskt, tilfredsstillende sluttvalg kan være bedre enn pliktmessig lang spilling. Opptak krever samtykke; rå stemme og private brukerlagringer er ikke standard testdata.

| Beslutning | Grunnlag |
| --- | --- |
| Behold | Uavhengige spillere uttrykker egne mål og ideer, oppfatter følgene og kan beskrive en person eller situasjon som betydde noe for valget. Videre spilling eller et tilfredsstillende stopp har en egen begrunnelse. |
| Rett ett konkret øyeblikk | Samme forvirring, fasitjakt, oversette konsekvens eller ufrivillige plikt opptrer flere ganger. Rett det observerte problemet og prøv igjen. |
| Forkast et nytt grep | Etter én avgrenset revisjon er situasjonen forståelig, men gir fortsatt liten interesse eller svekker friheten. Fjern eller erstatt grepet fremfor å stable flere mekanikker over det. |
| Ikke konkluder | Manglende deltakere, bare simulerte roller, feil variant eller store tekniske problemer gjør engasjement uavklart. Rapporter dette uten å telle automatiske tester som innlevelse. |

Endelig vurdering må omfatte åpning, minst ett frivillig viderevalg, et senere gjensyn med egne følger og en faktisk avslutning. En person som ikke vil spille videre, skal ikke overtales til å gi planen det resultatet vi ønsker.

## Teknisk kontroll og utgivelse

Hver rompakke kontrolleres for tillatelse, lokal kunnskap, material- og gjenstandsbevaring, faktisk bevegelse, samtalerekkefølge, gamle lagringer og gjenbesøk. Nye historier må ha tilstand som gjør at en engangsreaksjon ikke utløses på nytt ved reload eller når den ikke passer.

Den avsluttende dekningsmatrisen skal omfatte: kort sosial flukt; kreativ fysisk vei; kamp med avbrudd, retrett og nederlag; Works til vannkraft; Pens til hånddrift; Thud hjemme både før og etter Heart; Foundry uten Office; Office uten Foundry; åpne og lukkede nødutganger; reversibel og permanent governor-stans; Milo med, ventende og hjemme; lånte og egne monterte deler; ingen, stoppede og leverte rapporter; kø, taleavbrudd og gjenopptakelse. Ikke prøv hele kryssproduktet mekanisk; velg meningsfulle kombinasjoner og egne regresjoner for sårbare grenser.

AI skal tolke engelske frie ideer og gi personer særegne, faktabaserte svar. Motoren avgjør og lagrer verdensendringer. Vi må prøve parafraser, uventede materialvalg og ombestemmelse, ikke bare de setningene vi selv skrev i scenemanuset. Rimelige ideer som avvises klassifiseres som tolkningsfeil, manglende generell handling eller reell fysisk begrensning. Bare de to første kan begrunne en avgrenset utvidelse.

Behold modeller, Marin og kvoter uten dokumentert grunn. Ekte AI- og talekall får en avgrenset ramme for et konkret kontrollbehov og registrert forbruk; innfangede svar brukes til gratis regresjoner. Ingen ny modell foreslås bare for å skjule en svak situasjon.

Kandidatutgivelsen kontrolleres med passende tester, typer/lint/bygg og faktiske nettleserforløp. Visuelt kontrolleres alle endrede rom og sluttilstander på desktop og liten mobil. Fysisk iPhone, mikrofon, hørbar tale og VoiceOver rapporteres som uutført når de ikke kan prøves. Publiserte tekniske forbedringer skal beskrives som det de er; «spillet er nå gripende» krever egne menneskelige observasjoner.

Gamle produksjons-, øvings-, sidegren- og historiske lagringer skal verken åpnes for analyse uten behov eller flyttes, overskrives eller slettes av dette arbeidet. Nye mekanikker må kunne leses også ved en senere tilbakeføring; gammel motor uten støtte for nye hendelser er ikke en trygg generell angreknapp.

## Når planen er ferdig

Planen er teknisk ferdig når alle elleve rom og de relevante avslutningene har den beskrevne sammenhengen, de valgte pakkene er levert med kontrollbevis, og betingede forslag uttrykkelig er beholdt eller forkastet. Det er ikke nødvendig å implementere et nytt fiendetrekk eller startvarianter for å lukke planen.

Menneskelig vurdering er ferdig først når de avtalte prøvene er gjennomført og resultatet kan beskrives ærlig. Målet er dokumenterte tegn på interesse, egne initiativ og forståtte følger gjennom mer enn åpningen. Det er ikke en garanti for at alle vil like spillet.

Arbeidet skal ikke utvides automatisk til flere rom, nye valutaer, ferdighetstrær, en generell AI-regissør eller en uendelig serie nye ønsker. Hvis én grunnidé ikke fenger, må vi kunne forkaste den. Denne planen har tolv avgrensede leveransepakker og et tydelig sluttpunkt.

## Kilder og videre arbeidsgrunnlag

- [Første designplan og prøve av åpningen](LIVING_DUNGEON_SPENNING_OG_INNLEVELSE_2026-10-04.md).
- [Tidligere tekniske leveranser og faktisk sluttstatus](LIVING_DUNGEON_ARBEIDSPLAN_2026-10-03.md) og [sluttrapport](audit/living-dungeon-plan-closeout-2026-10-03/RESULTAT.md).
- [Romdefinisjoner](frontend/app/living-dungeon/journey/rooms.ts), [de siste tre rommene](frontend/app/living-dungeon/journey/heart-rooms.ts) og [faktiske forbindelser](frontend/app/living-dungeon/journey/side-trip.ts).
- [Åpning](frontend/app/living-dungeon/journey/opening-story.ts), [personmotiver](frontend/app/living-dungeon/journey/npc-motives.ts) og [opprinnelige navn](frontend/app/living-dungeon/character-identity.ts).
- [Works og Lift](frontend/app/living-dungeon/journey/deep-rules.ts), [Heart-regler](frontend/app/living-dungeon/journey/heart-rules.ts), [Thuds hjemreise](frontend/app/living-dungeon/journey/heart-personal.ts) og [avslutninger](frontend/app/living-dungeon/journey/ending.ts).
- [Kamp](frontend/app/living-dungeon/journey/combat.ts), [rapportlevering](frontend/app/living-dungeon/journey/report-delivery.ts), [kortutfall](frontend/app/living-dungeon/journey/outcome-summary.ts), [avspilling](frontend/app/living-dungeon/journey/room-events.ts) og [klient/kø](frontend/app/living-dungeon/journey/client.tsx).
- [Simulerte åpningsprøver](audit/living-dungeon-player-roles-2026-10-03/RESULTAT.md), [sosiale fortsettelser](audit/living-dungeon-social-2026-10-03/RESULTAT.md) og [tidligere menneskeprotokoll](audit/living-dungeon-opening-2026-10-03/HUMAN_PLAYTEST.md). Senere ferdigmeldinger overstyrer historiske feil og gjennomføringsrekkefølger.
