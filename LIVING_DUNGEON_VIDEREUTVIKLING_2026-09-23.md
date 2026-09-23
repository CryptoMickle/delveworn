# Living Dungeon — gjennomføring av forbedringslisten

Arbeidsgrunnlag: `LIVING_DUNGEON_VURDERING_2026-09-23.md`. Brukeren har bedt om alle 20 punktene. Denne leveransen beholder malte rom, direkte utføring og fire sammenhengende rom, og utvider hva spillerens ideer faktisk kan gjøre.

## Lagring og versjoner

- Grensesnitt-, samtale- og presentasjonsforbedringer gjelder også pågående ekspedisjoner.
- Nye ekspedisjoner bruker regelversjon 4. Gamle versjoner 1–3 gjenopprettes med sine opprinnelige regler. Ingen eksisterende reise oppgraderes eller slettes automatisk.
- De nye verdensreglene prøves ved å starte en ny separat øvingsrunde eller en ny ekspedisjon. Å starte hovedreisen på nytt krever fortsatt bekreftelse.
- Tester bruker syntetiske lagringer. Brukerens produksjonsekspedisjon er ikke endret.

## Gjennomføring, punkt for punkt

| Nr. | Endring | Kontroll og avgrensning |
| --- | --- | --- |
| 1 | Valgt person/gjenstand, siste forsøk og Tillys avklaringsspørsmål følger korte svar. Et referansemerke kan fjernes. | Egen nettlesertest av «tauet» etter et spørsmål; avklaring bruker ingen tur. Uklare pronomen skal fortsatt avklares. |
| 2 | Tale sender bare den nye transkripsjonen. Et usendt tekstutkast blandes ikke inn. | Regresjonstest med et forlatt angrepsutkast og en senere muntlig samtale. |
| 3 | Korte resultater og opplesning prioriterer seier, redning, skade, overleveringer og endringer i rommet. Hele svaret bevares under «Last outcome». | Tester for redning, gaver og seier med lange samtaler/løfter foran i loggen. |
| 4 | Målet følger frigjøring, port, ødelagt rampe, kamp og seier. Ankomst spilles i rommet; avslutningen vises automatisk. | En sammenhengende fire-romsreise og gjenåpning av fullført lagring. |
| 5 | Mobilens «Write to Tilly» åpner skrivefeltet direkte. Resultatdetaljer beholdes sammenfoldet. | Tastaturfokus, utkast og panelbytte på 320/390 px og liggende skjerm. |
| 6 | Inspeksjon tilbyr samtale, gave, frigjøring, Kevin-utstyr, bandasjer og Milo-råd. | Kamp er fortsatt tilgjengelig; snakke/gave er innganger til et redigerbart ønske. |
| 7 | Fri gange avbryter ikke en ventende AI-tolkning. Svaret kontrolleres mot gjeldende verden og utføres én gang. | Forsinket AI-svar, endret posisjon, komprimert historikk og beskyttelse mot endring i annen fane. |
| 8 | Tre + duk lager skjerm; metall + tre gir brekkstang; metall + fleksibelt materiale gir fjernutløst lyd; tre gir støtte. Bjelle og snor kan kobles uten å forbruke begge. | Funksjoner avledes fra virkelige komponenter. Dette er et utvidbart sett funksjoner, ikke vilkårlig fysikksimulering. |
| 9 | Forkledning, binding og klatreline er knyttet til faktiske materialer. Materialet kan ikke samtidig brukes andre steder. | Fjerning, ild og ødeleggelse kontrollerer avhengigheter på nytt. Ost kan ikke bli en solid vegg. |
| 10 | En plassert skjerm kan blokkere linjen mellom spiller og vakt, påvirke dekning og observasjon. | Geometriske tester sammenligner begge sider av skjermen; en båret skjerm skjuler ikke rommet. Hørsel er fortsatt en forenklet romregel. |
| 11 | En plan utføres i steg. Ferdige steg beholdes når et senere steg feiler. En ikke-voldelig feil kan gi en kort åpning til neste forsøk. | Tester for delvis utføring, nye sjanser og at senere replikker ikke påstår at en mislykket overlevering skjedde. |
| 12 | Mistanke lagres per rom. Rolig venting og informasjonsutveksling uten kamp kan dempe den. | Tester for nedtrapping og reise til et nytt rom uten å arve lokal mistanke. |
| 13 | Tilly har varige, synlige preferanser som kan rettes eller glemmes uten turkostnad. Viktige hendelser lagres separat fra de siste samtalene. | Minne etter mer enn 30 handlinger, retting og sletting. Hendelser kan ikke omskrives ved å redigere en preferanse. |
| 14 | Felles løfter til NPC-er: bringe/levere tilbake en ting, ikke tenne ild, eller skåne personen. Oppfyllelse/brudd registreres og påvirker tillit. | Kevin-lån, retur, manglende retur ved avslutning og angrep som bommer. Tilly får konkrete NPC-motiver i konteksten. |
| 15 | Fysisk tilnærming og handling vises mens Tilly leser utfallet. Lydforespørselen starter samtidig med romsekvensen. Romsekvensen kan pauses, hoppes over eller spilles i dobbel fart. | Tale-/romtester, ekte Marin under aktiv romsekvens og synlig overlevering. Figurene bruker bevegelige sprites og enkle gester; dette er ikke leppesynk eller separate innspilte NPC-stemmer. |
| 16 | Figurenes navneskilt plasseres separat for å redusere kollisjoner. Tilly får en egen rund plass i mobilmenyen og på desktop. Gjenstander grupperes etter hvor de er. | Smale skjermer, figurer samlet på samme sted, lesbar tale og ingen skjult sendeknapp. Kontrollen er emulert WebKit, ikke fysisk iPhone. |
| 17 | Kamp forklares ved handlingsvalgene; Echo-varsling beskriver slag, forsvar og avvæpning. Kevin kan behandle skader én gang. | Kamp/helse/gjenoppretting testes. Ingen garanti for at alle tilfeldige kampforløp kan vinnes. |
| 18 | Fysiske steg bruker tid hver for seg. Sammenhengende samtale er én utveksling; rene preferanser er gratis. | Planer utføres direkte uten nye turbekreftelser. Tid, rapporter og delvis utføring testes. |
| 19 | Kevin-rommet har en ødelagt rampe med reparasjon eller risikabel klatrerute. Echo viser forberedelser basert på faktisk leverte rapporter. Slutten oppsummerer Milo, løfter, løsninger og sår. | Begge ramperuter, rapportgrunnlag og personlig slutt. Rampens funksjonelle illustrasjon er enkel; mer detaljert malt kunst kan komme senere. |
| 20 | Nye reiser stopper ikke ved 120 turer. Eldre hendelser pakkes tapsfritt og valideres ved full gjenavspilling. AI får ett begrenset forsøk på å reparere ugyldig tolkning. Eldre moduser samles i menyen. | Komprimering/gjenoppretting, korrupt lagring, ventende AI, responstid og reelle dialoger. Praktiske grenser på forespørselsstørrelse, 10 000 journalhendelser og eksisterende API-kvoter består. Ingen påstand om ubegrenset kapasitet. |

## Kontrollbevis

Detaljerte logger og skjermbilder samles i `audit/living-dungeon-2026-09-23/living-world/`.

- Siste enhetstest: 99 bestått; inkluderer nye verdensregler, gammel lagring og AI-validering.
- Første gjennomgang av ny helreise/mobil/grunnspill: 40 nettlesertilfeller bestått på desktop Chromium og iPhone WebKit.
- Siste kontroller av ny helreise/stemme: 30 bestått. Direkte utføring/avbrudd/annen fane/dobbeltinnsending: 12 bestått.
- Rom, bevegelse og plassering: første brede kontroll hadde 74 bestått og åtte avvik. Rettelsene er etterprøvd i `browser-systems-recheck.log` (20 bestått), `browser-combat-final.log` (desktop bestått), og `browser-combat-mobile-final.log` (2 bestått). De opprinnelige avvikene er beholdt i loggene.
- Typekontroll og ESLint bestått. Produksjonsbygg og publisering dokumenteres nedenfor.
- Ekte AI-evaluering bruker 20 varierte, isolerte situasjoner og måler ventetid. Dette er funksjonskontroll, ikke en flerspiller-belastningstest. Første runde gav 17/20 godkjente svar. Minneoppslag direkte til Tilly avdekket en manglende svartype; den er lagt til med null turkostnad og egen regresjonstest. To avtaleforespørsler feilet ved lesing av hele providersvaret. En separat rettelse øker den begrensede responskonvolutten fra 32 til 128 KB uten å øke de tillatte spillfeltene; en regresjonstest aksepterer et gyldig svar med 50 KB metadata og avviser et for stort svar. Den påfølgende komplette runden bestod 20/20. Direkte minnesvar, begge avtaler, begge ramperuter og bevisst uoppnåelige ønsker er inkludert.

Lokal måling av syntetisk journal: 1 000 turer ble redusert fra 422 872 til 72 207 byte. Full validert gjenavspilling tok median 729 ms på utviklingsmaskinen; dette viser redusert nyttelast, ikke konstant prosesseringstid. Lange økter trenger fortsatt mer optimalisering før omfattende bruk på svakere telefoner.

Ekte AI-måling i siste komplette runde: median serverbehandling 3,88 sekunder, 95-persentil 6,46 sekunder, maksimum 8,17 sekunder. CLI-rundturen hadde median 7,09 sekunder inkludert Vercel-innlogging; dette er ikke målt tid fra mikrofonstart til opplesning.

En siste kontroll av sammendrag avdekket at en replikk om helse kunne komme foran en faktisk gave, og at prat om å nå overflaten kunne ligne seiersteksten. Sammendraget skiller nå dialog fra hendelser, og en egen test forhindrer falsk seiersopplesning.

## Kvalitet som fortsatt krever videre arbeid

Denne leveransen gir konkrete forbedringer på alle 20 områder. Flere åpne ideer betyr flere kombinasjoner; testene beviser de beskrevne forløpene, ikke at alle fritekstønsker lykkes eller at NPC-er aldri misforstår. Før bred invitasjon bør vi teste på fysisk iPhone og gjennomføre en separat kapasitetstest. Ekte AI-latens og eventuelle begrensninger fra denne leveransen føres nedenfor.

## Publisering

Publisert på **https://delveworn.app/living-dungeon** fra `b6fc433`.

- Bygg: `dpl_BtYwdVzEJPUDLABZaR86uCvZd7hi`, `https://delveworn-921e1amc7-crypto-mickle.vercel.app`. READY, promotering og domenets peker er bekreftet i `living-release.log`, `living-promotion.log` og `public-inspect.log`.
- Den komplette pakken med ekte AI bestod **20/20** på `ff98b91`. Den siste kodeendringen etter dette gjaldt bare sortering/gjenkjenning av faktiske resultater i opplesningen, med egen enhetstest. På det eksakte publiseringsbygget ble minne og Kevin-lån kontrollert på nytt med ekte AI: **2/2**. Se `live-ai-final.json` og `live-ai-release.json`.
- Etter promotering bestod **18/18 offentlige nettlesertilfeller** på desktop Chromium og iPhone WebKit: hele reisen, valgt referanse, korte svar, gange mens Tilly tenker, direkte handling, avbrudd og doble forespørsler. Disse API-svarene er simulert slik at nettlesertestene er gjentakbare. Se `public-browser.log` og `public-browser/`.
- Et separat ekte AI-oppslag på **delveworn.app** husket preferansen etter 31 handlinger: bestått, 3,18 sekunders målt rundtur. Det brukte en syntetisk lagring, ikke brukerens ekspedisjon. Se `live-ai-public.json`.
- Visuell kontroll: ferdig rom i den integrerte nettleseren, smal mobil, rampereparasjon, figurnavn og avslutning. Skjermbilder er under `screens/` og `public-browser/`. Ingen fysisk iPhone eller ny vurdering av Marin-stemmens klang inngikk i denne kontrollen.

### Slik prøves de nye reglene

Åpne `/living-dungeon/learn`. Dersom en eldre øvingsrunde allerede finnes, velg «Start another approach» og bekreft bare den separate øvingsrunden. Hovedekspedisjonen blir beholdt. Eksempler: knytt tauet til bjellen, lag en skjerm, be Tilly huske en preferanse, eller spør Kevin om hjelp med den ødelagte rampen.

## Etterrettelse: Tillys opplesning

Publisert fra `8d6a1eb`: gange, inspeksjon og resultatdetaljer sletter ikke lenger et ventende eller pågående lydsvar. Ny innspilling og eksplisitt lukking stopper fortsatt gammel opplesning; manuell «Listen» gir ikke dobbelt avspilling. Marin-innstillinger og eksisterende lagringer er beholdt. 34 lokale nettlesertester, 13 stemmeenhetstester, ti offentlige regresjonstilfeller og to offentlige tester med ekte Marin-avspilling bestått. Detaljer og avgrensninger: `audit/tilly-readback-2026-09-23/REPORT.md`.

Publisert timingjustering fra `10db935`: Tilly henter og spiller nå stemmen parallelt med romanimasjonen, uten å vente på «Finished». Gange og inspeksjon beholder stemmen. 34 lokale og 14 offentlige nettlesertilfeller bestått; de offentlige inkluderer ekte Marin under pågående romsekvens på både desktop og iPhone WebKit. Detaljer: `audit/tilly-concurrent-2026-09-23/REPORT.md`.

Eksisterende reiser får de nye forbedringene i samtale, mobil og presentasjon, men blir ikke automatisk gitt nye fysiske regler eller nye hindringer. Det hindrer at tidligere handlinger og lagringer får et annet utfall.
