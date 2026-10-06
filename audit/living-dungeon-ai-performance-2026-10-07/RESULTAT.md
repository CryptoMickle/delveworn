# Living Dungeon: AI-arbeid og faktisk svartid, 7. oktober 2026

**Publisert og offentlig kontrollert:** `bc86940`, `dpl_EbiTNgsHSiRzDBQT7BgZWU38QJAv`, READY/production på [delveworn.app](https://delveworn.app/living-dungeon). Første kontrollversjon ble holdt tilbake fordi en virkelig køprøve mistet en eksplisitt begrensning; den negative prøven beholdes uendret. [Publisert identitet og forbruk](PUBLISHED.json), [kildehashene](SOURCE_HASHES.json).

## Endringer

- Kompakt HTTP-tolking bruker kortere instruksjoner uten å velge bort ferdigheter etter søkeord. Alle spillmekanikker, eierskap, samtykke, historikk, rettelser og prioriteringen av senere regler beholdes. Historisk ikke-kompakt instruksjonstekst beholder eksakt SHA-256 `6ccc17398ede81b802f5a0a752ed6011a2a3f8d2fbc15e73a2f9d2c7ea26ab80`.
- Den uendrede utviklerinstruksen settes i en eksplisitt cachegrense for dokumenterte moderne API-nøkkelmodeller. Spillerens aktuelle tekst/verden kommer etter grensen. Dette gjenbruker beregning, ikke spillutfall. Planfinansiering, eldre/ukjente modeller og caller-eide cacheinnstillinger er bevart. Ingen oppvarmingskall eller nye automatforsøk.
- Eksakt oppplukking av en aktuell, løs, trygg og ueid gjenstand fra originalens kjente lager kan gå direkte gjennom motoren uten modellkall. Original ID og uendret fullt navn må stemme. NPC-eierskap, brann, bindinger, materialkoblinger, reserverte ting, duplikater, spillerlagde navn, samtaleoppfølging og sammensatte/uklare ønsker går til AI. Samme vanlige én-tursutfall, animasjon og lagring brukes.
- Den virkelige prøven viste at «Do not attack anyone» kunne forsvinne fra den fremtidige køen. En ny, smal kontroll av eksplisitt negativ ordlyd avviser et slikt bortfall og bruker den eksisterende ene korrigeringen. Et gjentatt bortfall gir ingen kjørbar handling. Kontrollen produserer ingen ekstra handling eller tillatelse, og er ikke en generell kontroll av semantisk likhet eller global rekkevidde.

Spillerens kreativitet skal forbli sentral. Modellen brukes fortsatt til kreative metoder, dialog, korte kontekstuelle svar og planlegging av flere ønsker. Ingen lagringer eller motorkonsekvenser er omskrevet; Marin, kvoter og produksjonsmodell beholdes. Ingen modelltrening er utført.

## Virkelig API-prøve

Tre ulike arbeidsoppgaver per variant, med én gjentatt materialoppgave i en annen syntetisk lagring. Hver celle er én observasjon, ikke p50/p95, et produksjonsgjennomsnitt eller en kausal hastighetsmåling. Baseline bruker offentlig fetch, private kandidater autentisert CLI-curl. CLI-oppstart inngår ikke i HTTP-tiden. Fullstendige providerfaser/tokens står i [MEASUREMENTS.json](MEASUREMENTS.json); alle rå forespørsler og svar er bevart.

| HTTP-svartid | Før: Terra | Kompakt/cache: Terra | Prøve: GPT-6 Luna |
| --- | ---: | ---: | ---: |
| Stoff rundt klokke, kald | 7270 ms | 5221 ms | 4863 ms |
| Nøkkel → Milo → ut, ingen angrep | 5072 ms | 4420 ms | 4903 ms |
| Yes til faktisk lagret nøkkelavtale | 3810 ms | 5070 ms | 5873 ms |
| Stoff rundt klokke, cache observert | 4324 ms | 4296 ms | 4911 ms |

Første kompaktkandidat går fra 108283 til 99230 instruksjonsbytes (8,36 %). Etter den eksplisitte købegrensningen er sluttmålingen 99714 bytes: 7,91 % færre enn referansen. APIets inputtokens går fra 27923 til 26211 i materialprøven (1712, ca. 6,1 % færre). Baseline hadde allerede 22796 cachede tokens; kandidatens tre varme prøver hadde 21084. Begge hadde nøyaktig 5127 ikke-cachede inputtokens i den varme materialprøven. Reduksjonen er altså i den gjenbrukbare instruksjonen, ikke denne prøvens aktuelle verdenssuffiks.

Svartiden er blandet. Selv den første kalde HTTP-forbedringen kan ikke tilskrives raskere AI: providerfasen går der fra 2737 til 3680 ms. Dette dokumenterer mindre inputarbeid og cachetreff, ikke en generell hastighetsgevinst. Luna var stort sett tregere i de varme prøvene; den er ikke valgt som produksjonsmodell.

Den første kompakt/cache-køprøven er **semantisk underkjent**: første oppplukking var riktig og motoren godtok strukturen, men senere tekster mistet «Do not attack anyone». Ingen av forslagene ble utført. Materialprøvene og Yes bevarte sine hensikter. Lunas fire snevre prøver bevarte hensiktene; Yes overfører i tillegg nøkkelen som del av det faktisk aksepterte lånet, som reglene tillater, men resultatet er ikke identisk med de andre. Fire smale prøver er utilstrekkelig dokumentasjon på generell modellkvalitet.

[BUDGET.json](BUDGET.json) er lukket med 12 primærforespørsler og 12 observerte providerforsøk, ingen ukjente og ingen tale-/transkripsjonskall. Den påviste publiseringssperren er kontrollert separat i [RELEASE_VALIDATION_BUDGET.json](RELEASE_VALIDATION_BUDGET.json): ett sluttsvar med bevart begrensning, 2 providerforsøk og 13253 ms. Mellomresponsen/den eksakte live-korrigeringsårsaken er ikke lagret, så denne må ikke oppgis som verifisert. Ingen handling er utført. Rammen er lukket; det ubrukte offentlige oppplukkingsforsøket er flyttet til [FINAL_PROMPT_VALIDATION_BUDGET.json](FINAL_PROMPT_VALIDATION_BUDGET.json), med én avgrenset kontroll av den presiserte førstegangsinstruksen og én regelkontroll. Ingen tidligere ramme er gjenåpnet.

## Endelig kontroll og publisering

Etter den korte førstegangsinstruksen bevarer den virkelige sluttprøven den eksakte begrensningen i **begge** fremtidige handlinger på ett providerforsøk. Første handling er fortsatt bare et dristig forsøk på å ta nøkkelen; ingen tillatelse, angrep, frigjøring eller reise legges til. HTTP-tiden er 9718 ms, med 0 cachede tokens på den nye prefiksteksten. Dette er én korrekt kald prøve uten ekstra korrigering, ikke en generell hastighetsgevinst. Den bruker 26318 inputtokens mot 27927 i baseline-køprøven: 1609 færre, ca. 5,8 %.

Den offentlige, virkelige `Pick up the brass bell.`-forespørselen svarer på **1016 ms**, `source: rules`, **0 providerforsøk** og gyldig motorforslag. Forslaget utføres ikke av API-prøven, og den syntetiske lagringen er uendret. Den vanlige animerte utføringen og reload kontrolleres separat i nettleseren.

Alle tre prøvebudsjetter er lukket: **14 primære AI-forespørsler, 15 observerte providerforsøk og én ekstra regelforespørsel med 0 providerforsøk**. Ingen ukjente forsøk, tale-/transkripsjonsforsøk eller gjenåpnede historiske rammer. Primærgruppene er 12 sammenligningsprøver + én kontroll av kørettingen + én kontroll av førstegangsinstruksen. Modellen fra Luna-prøven er ikke publisert.

Sluttdomenet peker bekreftet til `https://delveworn-f64nw3708-crypto-mickle.vercel.app`; Vercel oppgir 45 sekunders bygg. Én avgrenset feil-loggkontroll over de siste ti minuttene returnerte ingen loggposter. Dette er et kontrollutvalg, ikke en garanti mot fremtidige feil.

## Kontrollbevis

- Første målrettede rotgruppe: 160/160. Etter kørettingen består hele den relevante rotgruppen 166/166 i én kjøring. Siste instrukspresisering består i 34/34 relevante kontroller, inklusive én ny kontraktkontroll; disse overlapper rotgruppen. Oppplukkingsgrensen har 11/11 overlappende etterkontroller. Tallene summeres ikke til et kunstig totaltall.
- Migrerte provider-mockprøver: første brede kjøring 593/596. To utdaterte konvoluttstørrelse-fixturer er rettet med bevart transportgrense; en åpningstest feilet identisk på frosset HEAD. De tre tilfellene og øvrig berørt providergruppe består 39/39 målrettet. Hele 596-gruppen er ikke omskrevet til grønn eller kjørt samlet igjen. Den brede opprinnelige loggen og frosset HEAD-feil er bevart. Agentens andre 104/104 og instruksjonskontroller overlapper disse gruppene og skal ikke legges oppå dem som nye unike tester.
- Lokal nettleserkontroll på produksjonsbygg: 30/30, desktop Chromium og emulert liten WebKit-mobil. De samme offentlige 30/30 består etter publisering; dette er overlappende kontroll, ikke 60 nye ulike tilfeller. Oppplukking, én gangs lagring/reload, kø mot faktisk endret verden, risiko/avbrudd, ombestemmelse, samtykkepause, historisk dialog og feilet tilbakelesing/retry dekkes. Alle AI-/mediaresponser er simulerte i disse nettleserprøvene; andre lagringsplasser har bevarte sentinelverdier.
- Den første lokale HTTP-kjøringen beholdes med feil. WebKit kunne ikke laste CSP-oppgraderte HTTPS-ressurser fra en HTTP-server; en midlertidig lokal TLS-proxy løste dette uten endring i appens CSP. Lokal analytics-404 er eksplisitt simulert i testharnessen, med øvrige feilkrav bevart. Historisk dialog-fixture sammenlignes med den allerede eksisterende lagringsoppgraderingen, ikke ved å fjerne felter. Midlertidige nøkler/proxy er fjernet.
- Root og egen reviewer har sett ferske lokale og offentlige desktop-/mobilbilder for oppplukking; købilder er også vurdert lokalt. Ingen renderer-/grafikkendring i pakken; venstre fakkeltekst er fortsatt delvis klippet av eksisterende mobilkamera.
- Typekontroll, avgrenset lint og produksjonsbygg består på sluttkoden etter både køkontroll og instrukspresisering.

Fysisk iPhone, faktisk mikrofon/endpointing, hørbar Marin, VoiceOver, TV og menneskelig innlevelse er uutført. Automatiske prøver erstatter ikke disse.

## Kilder og praktisk avgrensning

Implementeringen er kontrollert mot OpenAIs [prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) og [latency optimization](https://developers.openai.com/api/docs/guides/latency-optimization), og primærdokumentasjonen for [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna). Den eksisterende strukturerte Responses-ruten og motorens validering er beholdt. Ingen API-nøkler, tokens eller brukerens virkelige ekspedisjoner brukes i kontrollmaterialet.

## Neste avgrensede arbeid

Denne ytelsesbestillingen avsluttes etter kontrollert publisering. Et fremtidig modellbytte trenger et mer representativt kreativt evalueringssett og stabile målinger; dagens prøve gir ingen grunn til å bytte. Eksisterende kontroll av faktisk Voice play og observasjon av en førstegangsspiller står fortsatt åpen. Ingen ny endeløs ønskeliste eller modelltrening settes i gang her.
