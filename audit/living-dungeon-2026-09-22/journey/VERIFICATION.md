# Fri ekspedisjon: kontroll og begrensninger

## Leveransen

En separat, versjonert spillmotor og lagring for fire sammenhengende rom. Fri tekst tolkes av ekte AI; spillmotoren kontrollerer handlingene og viser begge utfall før godkjenning. Den nye hovedinngangen er `/living-dungeon`, med separat øving på `/living-dungeon/learn`. Opprinnelig hovedspill ligger på `/living-dungeon/classic`, med uendret lagringsnøkkel og motor. Tidligere seksromsversjon, tutorial og enromsfrispill beholdes.

Rommene beholder gjenstander, vannmengder, tilstander og vedlegg ved tilbakegang. Medbrakte gjenstander følger spiller/Milo; ting som ligger igjen kan ikke brukes fra et annet rom. Garys nøkkel er et lokalt lån, mens løfter om ingen brann og ingen binding av Gary gjelder til ekspedisjonens slutt. Vitnet observerer effektene i faktisk rekkefølge og sender rapporter med to turs forsinkelse. Echo reagerer bare på leverte rapporter.

## Kontroller

- Hele enhetstestpakken: **515 bestått** (`unit-release.log`). De 14 nye scenariene dekker gjennomspilling, eksakt gjenavspilling, eiendeler, begrensede ressurser, avtaler, vitner, rekkefølge, reise og avvisning av handlinger i feil rom.
- Typekontroll og lint: se `types-final.log` og `lint-final.log`.
- Nettlesertester: **50 bestått**, fordelt på PC/Chromium og liten iPhone/WebKit (`browser-checked.log`). Ny ekspedisjon spilles gjennom alle fire rom; læringsmodus, portretter, rapportforsinkelse/stans, Echos reaksjon, tilbakegang, sen AI-respons, korrupt data, endring fra annen fane og gamle innganger/lagringer kontrolleres. Hele den gamle tutorialen er også gjennomspilt på begge enheter.
- Visuelt sett gjennom vaktrommet, veiledningen, Kevin, Echo og slukket arkiv med stanset rapport. Eksempler: `desktop-watch-room.png`, `mobile-kevin.png`, `desktop-echo-adapts.png`, `desktop-stopped-report.png`.
- Reell AI: **9 aksepterte forespørsler, 4 godkjente reiser, alle fire rom og endelig flukt** (`ai-release.json`). Gary inngikk tre løfter, Milo ble frigjort, nøkkelen returnert, skjerm bygget og tatt med, Kevin kommenterte faktiske tidligere valg, og hans endelige forsyninger fulgte med. Vitnet rapporterte en ny konstruksjon; rapporten kom frem på reisen til Echo. En medbrakt bjelle skapte deretter en annen åpning. Alle tre løfter ble holdt.
- Den endelige lagringskontrollen fant at løfter ved flukt var merket med én tur for sent. Dette er rettet og testet. Alle 13 faktiske steg fra AI-gjennomspillingen er gjenavspilt med identiske konsekvenser etter rettingen; bare sluttløftenes tidspunkt endres til faktisk tur 13 (`ai-release-replay.json`, `final-state-tests.log`). Dette endrer ikke AI-forespørsler eller sjanser.
- Den første brede nettleserrunden ble avbrutt under det gamle tolvromsspillets lange gjennomspilling, etter 11 beståtte kontroller. Dette var en bevisst avgrensning, ikke et bestått fullspill. Den avsluttende runden tester alle nye funksjoner og innganger, gjenopptakelse og tutorial i de gamle spillene; de uendrede gamle seks-/tolvromsmotorenes lange gjennomspillinger er unntatt.

AI bruker streng struktur og etterfølgende kontroll av spillregler. JSON-format alene er ikke bevis for et gyldig spillutfall; se [OpenAIs dokumentasjon om Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

## Feil funnet under faktisk AI-kontroll

Første test laget en gyldig avtale, men neste svar ble avvist uten at praksisverdenen endret seg (`ai-staging.json`). Mer presis, innholdsfri diagnostikk viste at modellen kopierte tidligere aktive løfter inn i feltet for nye løfter, samtidig som den ikke foreslo noen ny forhandling (`ai-diagnostic.json`, `terms-without-acceptance`). Denne feilrunden er bevart som bevis.

Rettingen skiller nye og eksisterende avtaler i instruksjonene, og begrenser AI-svarformatet til løfter som faktisk kan inngås i dette rommet og denne tilstanden. Fra Kevin og utover kan svar ikke forhandle med en fraværende Gary. Feilkoder inneholder verken brukerens tekst, modellens avviste tekst eller nøkkeldata. Nye tester dekker både dette og ufullstendige leverandørsvar.

## Praktiske grenser

- Fire utformede rom, ikke ubegrenset generering. AI tolker samtale, avtaler, materialer, flytting og støttede tilstander; dette er ikke en full fysikk- eller kampmotor. Umulige/manglende mekanismer skal gi et ærlig avklaringssvar.
- AI-forbindelse trengs for nye fritekstforsøk. Godkjenning av eksisterende forslag, inspeksjon, gjenopptakelse og godkjent reise skjer lokalt. Feil/tidsavbrudd endrer ikke verden.
- Opptil 120 forsøk per ekspedisjon. De siste 20 faktiske utfallene inngår i Rooks løpende kontekst; eiendeler, aktive avtaler, rom og rapporter vedvarer separat.
- Eldre lagringer importeres ikke til den nye motoren. Hver versjon åpner sin egen lagring og blir tilgjengelig på sin gamle eller eksplisitte tidligere inngang. Ingen ekte brukerekspedisjon brukes som testdata.
- Fast terningkast 0 i AI-gjennomspillingen tester aksepterte suksessgrener; det måler ikke reell vinnersjanse eller språkmodellens samlede feilrate.

## Publisering

Publisert på **https://delveworn.app/living-dungeon**, med separat veiledning på **https://delveworn.app/living-dungeon/learn**.

- Kode: `14715a1`. Ferdig produksjonsbygg: `dpl_6Jufk1KVwrqiSHAjZPuMt5i9AgMq`, https://delveworn-hv158imx3-crypto-mickle.vercel.app. Vercel bekrefter READY og vellykket promotering i `deployment-final.log` og `promotion.log`.
- Hovedside og læringsmodus lest i den integrerte nettleseren på offentlig domene: `public-main.txt` og `public-learn.txt`. Ingen spillhandlinger utført i brukerens lagring.
- Ny, uavhengig AI-forespørsel på offentlig domene ga et gyldig svar på 4,3 sekunder. Den isolerte verdenen ble ett samtaleforsøk eldre, mens Milo forble fanget og ingen eiendeler ble flyttet (`ai-public.json`). Brukerens nettleserlagring ble ikke brukt.
- Den fulle AI-runden før publisering tok median 9,1 sekunder per forespørsel (maks 13,5 sekunder, inkludert kontrolltransport), uten automatiske gjentakelser. Ni vellykkede svar er en gjennomspillingskontroll, ikke en generell pålitelighetsmåling.
- Tidligere beskyttede bygg ble ikke lagt på delveworn.app. Feilbevisene og den senere rettingen er bevart ovenfor.
