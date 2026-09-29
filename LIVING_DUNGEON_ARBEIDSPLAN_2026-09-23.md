# The Living Dungeon – arbeidsplan etter ny gjennomgang

Dato: 23. september 2026. Vurdert kildekode: `2db9e13`, med siste spillendring `10db935`. Offentlig spill og separate øvingsrunder er kontrollert samme dag. Dette dokumentet prioriterer videre arbeid etter den tidligere leverte 20-punktslisten; det er ikke en ny liste over de samme, allerede rettede feilene.

## Gjeldende språkavgrensning – 29. september

Brukerens presisering: **Spillet er på engelsk og trenger ikke norskstøtte.** All ny spillertekst, AI-dialog, avklaring, gjenstandsnavn, eksempler og videre spilltester skal bruke engelsk. Norske utviklingsrapporter til brukeren er fortsatt greit. Historiske norske testbevis og frosne lagringsmotorer beholdes; de er ikke krav om videre norskstøtte. Ikke utvid oversettelse eller flerspråklig funksjonalitet. Nettleserens språk skal ikke endre spillspråket.

## Gjennomføring – første pakke, 23. september

Første utviklingspakke er implementert i `46cb999`: samtaleråd hentes fra journalen etter reload, minneadministrasjon bevarer utkast, inspeksjon avbryter ikke sendte stemmehandlinger, journalen valideres før overskriving, og avbrudd omfatter autorisering og provider. Pause/fartsbytte og synlig nytt lydforsøk er også rettet. Publiseringsstatus og kontrollbevis står i [leveranserapporten](audit/living-dungeon-continuity-2026-09-23/REPORT.md).

Dette dekker F01, F02, F04, F05, F10 og F11 innenfor avgrensningene i rapporten. Hele A er **ikke** ferdig: en mer omfattende samtalehistorikk og en fortsettelsesmekanisme utover journalgrensen gjenstår. Regelversjonering og F03/F07/F08/F09 er fulgt opp i pakke 2; skillet mellom faktiske hendelser og utsagn (F06) er fulgt opp i pakke 3. Funnene under beskriver den opprinnelige gjennomgangen, før denne rettelsen.

## Gjennomføring – verdensregler, andre pakke

Publisert på delveworn.app med `0c68cd9` + `81f5131`: F03 (verktøyfrigjøring og flytting av ild beholder risiko), F07 (materialreservasjon og faktisk årsak til binding/forkledning), F08 (samme reaksjon på direkte og fjernstyrt lyd) og de konkrete gjenlåns-/kapasitets-/sluttfeilene i F09. Inspeksjon viser begge ender av materialkoblinger. Rapport og publiseringskontroll: [verdensregler](audit/living-dungeon-world-rules-2026-09-23/REPORT.md).

Nye reiser bruker v5. En aktiv v4-reise får et lagret skille etter sine eksisterende hendelser; historien gjenspilles med v4 og kun fortsettelsen får v5. Innlasting alene skriver ikke til lagringen. Ni historiske journaler fra v1–v4 har identiske verdensresultater som før endringen. Eldre avsluttede reiser oppgraderes ikke. Eventuell opprydding i en allerede dobbeltbrukt snor, forkledning uten klær eller et gjenlånt verktøy forklares i journalen.

Dette er en konkret feilrettingspakke fra B, ikke hele den videre sosiale/fysiske modellen. Avstandsbasert mekanikk og eksplisitt ettergivelse av lån/gaveavtaler er fortsatt planlagt. Varig hendelsesminne er fulgt opp i pakke 3. Marin og direkte utførelse uten ekstra turbekreftelser er videreført.

## Gjennomføring – Tillys faktaminne, tredje pakke

Publisert på delveworn.app med `011a99c`: F06 og det første hendelsesgrunnlaget i D. Tillys minner rekonstrueres fra faktisk utførte steg og tilstandsendringer i den validerte journalen. Redning, overlevering, bygging, løfter, rapporter og kamp holdes adskilt fra NPC-utsagn, Tillys råd og spillerens redigerbare preferanser. Et avbrutt forløp får bare minnene for stegene som faktisk skjedde. En senere retur sletter ikke et tidligere avtalebrudd.

Viktige milepæler beholdes selv etter over 100 små handlinger; relevante eldre utsagn kan hentes frem separat. Journalen har egne seksjoner for viktige hendelser, siste utfall og ord/råd. Samme grunnlag brukes av AI, uten den gamle blandede «facts»-listen og uten dobbeltkopi av verdensdata. Ingen ny lagringsversjon eller endrede spillregler kreves; ni historiske verdener har identiske hasher. Kontrollbevis og endelig publiseringsstatus står i [minnerapporten](audit/living-dungeon-memory-2026-09-23/REPORT.md).

Dette er ikke hele D. NPC-ene har ikke fått en komplett individuell kunnskapsmodell, replikker er fortsatt fri AI-tekst, og semantisk uthenting er foreløpig avgrenset søk etter ord/person/ting. Varige fakta gir grunnlag for bedre samtaler, men full forståelse av alle parafraser er ikke garantert.

## Gjennomføring – romvisning, fjerde pakke

Publisert på delveworn.app med `478e470`: F12/F13 og inspeksjon av rampen fra UX08. Navnene følger faktisk animert posisjon, og forskjøvede navn får en linje til figuren. Festede snorer vises ved gjenstanden; materialer som brukes til binding, forkledning eller forbindelse vises ikke samtidig som løse. Inspeksjon kan følge koblingen i begge retninger. En kompakt materialliste ved rommet gjør også utelatte småting oppdagbare på mobil, uten å blokkere gulvtrykk.

Ingen endring i motor, ruteberegning eller lagringsversjon. 176 enhetstester, 58 ulike lokale nettleserscenarier og 10 offentlige kontroller er bestått. Produksjonsbygg er godkjent; publiseringsstatus og kontrollbevis står i [romrapporten](audit/living-dungeon-room-details-2026-09-23/REPORT.md).

Dette avslutter ikke hele C: liggende mobilvisning (F14), én tydelig inngang/opplæring (F15), videre visuell prioritering og fysisk iPhone/VoiceOver-kontroll gjenstår. Den synlige snorenden er presentasjon av eksisterende forbindelse, ikke ny fysikk. Enkelte materialer vises gjennom listen fremfor som separate rekvisitter på gulvet.

## Gjennomføring – mobil og inngang, femte pakke

Publisert på delveworn.app med `c2e4bea`: F14/F15. Liggende telefon beholder mobilkontrollene, med rommet til venstre og status/utfall til høyre. Utkast, opptak og opplesning beholdes under rotasjon. Stående 320-visning er tilpasset den nye hjelpen. Forsiden, metadata og veiledningen beskriver direkte forsøk; dagens separate øving er lett å finne, og eldre moduser er tydelig merket med egne regler og lagringer.

176 enhetstester og 41 scenarioer i to nettlesere (82 kombinasjoner) er bestått. Produksjonsbygg er godkjent. 16 offentlige etterkontroller er bestått, og Vercel bekrefter den publiserte utgaven som Ready. Kontrollbevis finnes i [mobilrapporten](audit/living-dungeon-mobile-entry-2026-09-23/REPORT.md).

Dette dekker den konkrete layout- og tekstfeilen i F14/F15. Fysisk iPhone/VoiceOver, brukertest av opplæringen og full F16-kontroll gjenstår. Ingen verdensregler eller lagringsformat er endret.

## Gjennomføring – fysisk kontakt, sjette pakke, 24. september

Publisert på delveworn.app med `faf99e8` + `5fd9649`: overlevering, kort håndkontakt og nærkamp krever en godkjent rute før utfallet registreres. Direkte frigjøring/binding av en person bruker også rekkevidden. Motoren og romanimasjonen bruker samme kontaktbane; hindringer kan stoppe motangrep. Tilnærming er inkludert i steget uten ekstra turbekreftelse. Tilly kan foreslå håndtrykk, berøring, kort håndholding og klem som faktiske handlinger.

Nye reiser bruker v6. Aktive v4/v5-reiser bevarer både eldre regelgrenser og hele historikken, også med komprimert journal. 192 enhetstester, 44 lokale spillkontroller, fire tale-/rotasjonskontroller og 19 offentlige kontroller er bestått. Ekte AI gjennomførte håndtrykk og overlevering i isolert øving. Publiseringsstatus og kontrollbevis står i [kontaktrapporten](audit/living-dungeon-contact-2026-09-24/REPORT.md).

Dette er første del av F. Materialbruk og konstruksjoner trenger fortsatt en mer fullstendig fysisk modell; enkelte øvrige tilnærminger er presentasjon. Håndkontakt er en kort gest, ikke en varig følgeavtale. NPC-initiativ, fysisk rapportlevering og målrettede hjelpeoppgaver gjenstår.

## Gjennomføring – materialer og fysiske steg, sjuende pakke, 24. september

Publisert på delveworn.app med `4601ffb`: nødvendige materialer hentes fra faktisk sted før bruk. Bygging foregår ved arbeidsbordet, deretter bæres resultatet til valgt plass. Neste handling fortsetter fra riktig sluttposisjon. Bindinger og koblinger løsnes ved sitt festepunkt; eksplisitt løsnet materiale blir med i sekken. Mislykkede forsøk beholder innsamlede materialer uten å bruke dem opp. Journalen skiller innsamling fra den mislykkede effekten.

Nye reiser bruker v7, med en tredje historisk grense for aktive v4/v5/v6-lagringer. 206 enhetstester, 46 lokale spillkontroller og fire talekontroller er bestått, og produksjonsbygget er godkjent. Sju v6-journaler har identiske verdenshasher som før. 21 offentlige etterkontroller er bestått, inkludert en ekte AI-prøve der innsamling og slukking skjedde på én tur. Publiseringsstatus og kontrollbevis står i [materialrapporten](audit/living-dungeon-material-reach-2026-09-24/REPORT.md).

Dette fullfører den avgrensede materialdelen av F, ikke full fysikk. Plassering bruker fortsatt rommets soner. Enkelte automatiske NPC-bevegelser er fortsatt presentasjon, og Milo har ennå ingen selvstendig hente-/holdeoppgave.

## Gjennomføring – Milos hjelpeoppgave, åttende pakke, 24. september

Publisert på delveworn.app med `643285c`: Milo kan få ett konkret henteoppdrag, gå til en virkelig gjenstand og levere den først når han er nær spilleren. Spilleren kan gjøre andre ting, gå et nytt sted, vente, stoppe oppgaven eller gi ham en annen. Henting og overlevering skjer i separate faser. Gjenstanden er reservert mens oppgaven pågår; avbrytelse flytter den ikke ut av Milos hender. Hindret vei gir ventestatus, og romskifte eller manglende handleevne avslutter oppgaven.

Samme mekanisme er demonstrert med vann i Watch Room og Kevins hammer i Stores. Journalen og Tilly får faktiske oppgave-/overleveringshendelser. Den kompakte mobilstatusen har stopp og vent. Nye reiser bruker v8; gamle v4–v7-reiser bevarer historien gjennom en fjerde regelgrense. 223 enhetstester, 44 lokale nettleserkontroller og produksjonsbygget er godkjent. 30 offentlige etterkontroller er bestått, inkludert to ekte AI-forsøk som ga Milo riktig oppgave og fullførte overleveringen. Utgaveinformasjon og kontrollbevis står i [hjelperapporten](audit/living-dungeon-milo-help-2026-09-24/REPORT.md).

Dette dekker én gjenbrukbar oppgavetype fra F. Milo fortsetter når en romhandling bruker tid, ikke mens spilleren bare inspiserer, går fritt eller venter uten å handle. Varig håndholding, en holdeoppgave for snorer, fysisk rapportlevering og mer individuelle NPC-initiativ er fortsatt videre arbeid.

## Gjennomføring – Milo holder porten, niende pakke, 24. september

Publisert på delveworn.app med `4c0d79c`: Milo kan hente tau eller trestøtte, gå til en intakt port og holde den åpen mens spilleren gjør noe annet. Ved lukket port gjør han seg klar uten å åpne eller gi tillatelse. Stopp, ny ordre, flytting, kamp, skade, materialbruk og romskifte slipper grepet; en fiendtlig vakt kan da stenge igjen. Materialet beholder sin faktiske eier.

Samme oppgavemekanisme er demonstrert med tau hos Gary og hylleplanker hos Witness. Rommet viser støtten fra Milos hånd til porten, en egen holdebevegelse og tilgjengelig stopp. Journal, inspeksjon og Tilly skiller mottatt ordre, forberedelse og faktisk støtte. 241 enhetstester, 42 lokale nettleserkontroller og produksjonsbygg er godkjent. 15 offentlige kontroller består, inkludert to ekte AI-forespørsler i et sammenhengende forløp fra oppgavestart til støtte og frigjøring. Åtte tidligere v8-verdener gir identiske verdenshasher. Dette er en ny oppgavetype innen v8; eldre henteordrer endrer ikke resultat. Utgaven er Ready på delveworn.app. Publiseringsstatus og kontrollbevis står i [holderapporten](audit/living-dungeon-milo-hold-2026-09-24/REPORT.md).

Dette dekker den avgrensede holdeoppgaven, ikke vilkårlig fysikk eller alle støttefunksjoner. Varig følgeavtale/håndholding, mer individuelle motiver og fysisk rapportlevering gjenstår. Holdestart er fortsatt en trygg ordre som gis før eventuelle risikohandlinger.

## Gjennomføring – fysisk rapportlevering, tiende pakke, 24. september

Publisert på delveworn.app med `89cf4ac`: Witness registrerer en rapport, bærer den langs en fysisk rute og leverer på en egen senere tur ved kanalen. Spilleren kan distrahere, sperre vei, slåss eller stenge kanalen før levering. Oppgaven fortsetter ved romskifte. Witness vender tilbake til porten etterpå og kan ikke stenge den fra avstand. Rom, inspeksjon, journal og Tilly bruker samme rapportstatus; Echo får mottiltak bare av leverte rapporter.

Nye handlinger bruker v9 med en eksplisitt historisk grense. Ni fangede v8-forløp gjenskapes nøyaktig. Gamle rapporter som allerede var underveis beholder sin opprinnelige nedtelling. Ingen ny bekreftelse eller turkostnad for fri gange er innført. 258 enhetstester, 42 lokale nettleserkontroller og sju offentlige kontroller består, inkludert to ekte AI-forespørsler som først forklarer og deretter stopper rapporten. Produksjonsbygg, TypeScript og ESLint er godkjent. Kontrollbevis og publiseringsstatus står i [rapportleveringen](audit/living-dungeon-witness-delivery-2026-09-24/REPORT.md).

Dette er én konkret NPC-oppgave fra F/G, ikke en generell planlegger eller full individuell kunnskapsmodell. De eksisterende rapporttypene og observasjonsreglene er beholdt. Fysisk iPhone/VoiceOver og førstegangstesting gjenstår fortsatt.

## Akutt talerettelse – 28. september

Publisert på delveworn.app med `670fc89`: Tillys opplesning bygger opp en kort lydbuffer før første ord og samler små nettverkspakker på en sammenhengende lydklokke. Ved en faktisk strømstans bygges mer lyd opp før ny start. Replikker og hendelser leses i sin opprinnelige rekkefølge; viktighet brukes kun til å velge hva som får plass i det korte svaret. Avbrutte strømmer kan ikke blande seg inn i neste opplesning.

Begge brukerfeil er gjenskapt før rettelsen. 46 enhetstester, 50 ulike lokale nettleserkombinasjoner og 12 offentlige kontroller består. To offentlige prøver bruker ekte Marin-lyd og bekrefter sammenhengende planlagte lydblokker i Chromium og iPhone-WebKit. Produksjonsbygg, TypeScript og ESLint er godkjent. [Talerapporten](audit/tilly-playout-2026-09-28/REPORT.md) dokumenterer utgave, bevis og begrensninger.

Marin, pitch, tempo, pausebehandling, spillregler og lagringer er beholdt. Dette erstatter ikke en akustisk test på fysisk iPhone eller garanterer ubrutt lyd ved lengre nettverksstans. Videreutviklingen av sosiale avtaler nedenfor er fortsatt neste spillfunksjon; den er ikke startet i denne feilrettingen.

## Gjennomføring – gaver og ettergitte løfter, ellevte pakke, 28. september

Publisert på delveworn.app med `64d6066`: Kevin kan gi den lånte hammeren permanent, og personer kan ettergi ett konkret aktivt løfte. Eierskap, besittelse og returplikt er adskilt. En gave opphever giverens aktive returplikt for akkurat den tingen; andre løfter og tidligere brudd beholdes. Senere flytting gjør ikke gaven om til lån. En senere uttrykkelig ny avtale gjelder fortsatt. Fysisk overlevering krever rekkevidde og vises i rommet; inspeksjon, journal, Tilly og avslutningen bruker samme resultat.

Seks fangede v9-journaler gjenskapes med identiske verdenshasher. Eksisterende eldre tester består også. Gavefeltet skapes kun av den nye handlingen; gamle utsagn om gaver omskrives ikke. Ingen ny lagringsversjon eller erstatning av brukerens ekspedisjon er nødvendig. 267 tester i hele friekspedisjonspakken og en etterfølgende kontroll med 24 avtale-/dialogtester består; de overlapper og dekker til sammen 268 ulike enhetstester. 24 lokale og 13 offentlige nettleserkontroller består. Produksjonsbygg, TypeScript og ESLint er godkjent.

To ekte AI-forespørsler i samme separate øving ordnet gaven og lot Tilly korrekt forklare etterpå at hammeren nå var spillerens, uten aktiv returplikt. [Gaverapporten](audit/living-dungeon-gifts-2026-09-28/REPORT.md) dokumenterer publisering, kontroller og avgrensninger. Marin og den nye lydbufferen er beholdt.

Dette er NPC → spiller-gaver av ting med kjent eier og ettergivelse av en bestemt aktiv plikt, ikke generell handel eller alle typer eierskifte. NPC-er får ikke automatisk høyere tillit av å ettergi et løfte. Oppfordringen til korte, fullførte begrunnelser er presisert i AI-kontrakten; de to ekte svarene hadde hele setninger. En bredere språklig evaluering gjenstår.

## Gjennomføring – Milo følger og venter, tolvte pakke, 28. september

Publisert på delveworn.app med `cee3b1e`: Milo kan få en varig, frivillig beskjed om å følge spilleren eller vente der han står. Følging bruker ekte ruter rundt rommets hindringer. Både spiller og Milo starter en omdirigert vandring ved sine synlige føtter. «Vent her» midt i vandringen lagrer disse posisjonene før ordren utføres. Fri gange koster fortsatt ingen tur og avanserer ikke henteoppdrag, ild, løfter eller rapporter. Ordren tar ett steg uten ekstra bekreftelse.

Venting beholdes ved reload og sperrer romskifte til Milo blir kalt tilbake. Følgeavtalen fortsetter ved romskifte; hindret vei gir tydelig ventestatus. Ny hente-/holdeoppgave erstatter følgeavtalen, og ny følgeordre avbryter den gamle oppgaven uten å flytte gjenstander ut av Milos hender. Kamp, binding, nederlag eller eksplisitt ny plassering avslutter avtalen. Inspeksjon og en kort statuslinje gir følge/vent-knapper; AI kan foreslå samme ekte handlinger. Journalen skiller ordren fra replikker som bare lover å følge.

Ingen gamle handlinger aktiverer denne mekanismen. Nye oppgaver er opt-in innen v9; frie følgebevegelser lagrer sluttposisjon etter samme prinsipp som tidligere handlingsscener og støttes også i komprimert journal. Seks fangede v9-forløp og eksisterende historiske tester gir samme resultat. 282 tester i hele Journey-pakken og en etterfølgende kontroll med 21 bevegelses-/følgetester består (283 ulike tester til sammen). 36 ulike lokale nettleserkombinasjoner er godkjent etter målrettet sluttkontroll. Produksjonsbygg, TypeScript og ESLint er godkjent. 25 offentlige kontroller består, inkludert to ekte AI-ordrer og to ekte Marin-prøver. Vercel bekrefter den aktive utgaven som Ready. Publisering og kontrollbevis dokumenteres i [følgerapporten](audit/living-dungeon-company-2026-09-28/REPORT.md).

Dette er varig følge/vent, ikke vedvarende håndholding, eskortering av alle NPC-er eller vilkårlige arbeidsoppgaver. Milo bruker eksisterende kunst og bevegelseskomponenter. Fysisk iPhone/VoiceOver, førstegangstestere og full måling av stemmekjedens ventetid gjenstår.


## Gjennomføring – presis gjenstandsplassering, trettende pakke, 28. september

Plasseringspakken i `a975b0f` + `95cc1c6` lar Tilly foreslå at en faktisk løs ting settes **ved en bestemt figur/gjenstand** eller **mellom to av dem**. Motoren velger et tilgjengelig gulvpunkt og kontrollerer henting, bæring og nedsetting. Skjermen dekker bare en faktisk synslinje; en plassert klokke tiltrekker vakten til den virkelige lydkilden. Gjenstanden følger ikke automatisk ankeret hvis personen flytter seg senere. Rom, inspeksjon, gjenstandsliste og journal viser samme resultat.

Koordinatene beregnes av motoren fra en ny eksplisitt handling i v9 og gjenspilles fra journalen. Gamle soneplasseringer får ingen nye koordinater. Lagring, pakking og retur til tidligere rom bevarer plasseringen. Festede materialer må frigjøres først; gulvplassering lager ingen gave, ekstra vann, åpnet port eller ny byggeegenskap. Milos aktive oppgave avbrytes bare hvis spilleren faktisk tar over hans materiale. Navneetiketter unngår de nye gulvgjenstandene.

Publisert og bekreftet Ready på delveworn.app. 299 forskjellige enhetstesttilfeller, 16 lokale nettleserkombinasjoner og 26 offentlige kombinasjoner er bestått; de 15 berørte offentlige plasserings-/talekombinasjonene er gjentatt på siste utgave. Ett tidligere Marin-kall fikk tidsavbrudd før lydstart; nye ekte kall besto på begge plattformer. Kontrollbevis og begrensninger: [plasseringsrapporten](audit/living-dungeon-placement-2026-09-28/REPORT.md). Dette er en avgrenset utvidelse av E/F. Vilkårlige koordinater fra AI, rotasjon/stabling, skyving av fast inventar og automatisk sammensatt bygg-og-plasser er ikke innført.

## Gjennomføring – sammenhengende bygg og bruk, fjortende pakke, 28. september

Publisert på delveworn.app med `20dc26b`: én beskjed kan bygge en skjerm og plassere den mellom spilleren og vakten, eller lage en lydkilde, sette den ved døren og bruke den. Senere steg refererer bare til faktisk fullførte konstruksjoner i samme forespørsel. Henting, materialforbruk, bygging, bæring og plassering vises i riktig rekkefølge. «Meg/her» beholder utgangspunktet fra da spilleren ba om handlingen, fremfor å flytte seg automatisk til byggebenken.

Ved feil beholdes den ferdige gjenstanden i sekken eller på sitt virkelige gulvpunkt, og resten av sekvensen stopper. Tillys korte svar prioriterer faktisk plassering/lyd og forklarer avbruddet; det bruker mindre plass på generelle fremtidige byggemuligheter. Vitnets rapport og lydreaksjon bruker én synlig rute i disse nye sekvensene. En rapportbærer går et avgrenset stykke, ikke helt frem via en skjult teleportering.

Nye referanser er opt-in i v9, gjenskapes ved validert gjenspilling og erstatter ikke gamle hendelser. Ingen omskriving av brukerens ekspedisjon eller ny verdensdump. 312 ulike enhetstesttilfeller er dekket av regresjonskjøring og målrettede sluttkontroller. 14 ulike lokale nettleserkombinasjoner består. Produksjonsbygg, TypeScript og ESLint er godkjent. 24 offentlige nettleserkombinasjoner består, inkludert ekte AI som gjennomførte begge bygg-og-bruk-ideene og ekte Marin på begge plattformer. Vercel bekrefter Ready-status. Kontrollbevis og avgrensninger finnes i [bygg-og-bruk-rapporten](audit/living-dungeon-craft-sequence-2026-09-28/REPORT.md).

Dette avslutter den avgrensede bygg-og-bruk-oppgaven fra E. Maksimalt seks effekter, faktiske materialfunksjoner og separate kamp-/reise-/minneforsøk gjelder fortsatt. Gjenkjennelig grafikk for alle typer nye konstruksjoner, fri fysikk/stabling og full håndtering av samtalefortsettelse etter avbrudd er ikke påstått levert.

## Gjennomføring – fortsettelse og rettelser, femtende pakke, 28. september

Publisert på delveworn.app med `2bc5d3e`: Tilly får de siste handlingsforsøkene med faktiske fullførte, mislykkede og ugjorte steg. Et kort «fortsett» etter et avbrudd bruker gjenstanden som allerede er bygget. En rettelse erstatter den gamle resten; «sett den ved Milo først, ikke ring ennå» utfører bare plasseringen. «Ring den» finner samme gjenstand etter reload. Historikken kan ikke gjøre oppbrukte materialer eller ting i et annet rom tilgjengelige.

Før rettelsen sendte en ekte AI-prøve spilleren til neste rom når den avbrutte bjelleplanen skulle fortsette. Alle fem prøvene på produksjonskandidaten består nå, inkludert rettelse med Witness markert, reload, oppbrukt felle og felle etterlatt i forrige rom. 321 enhetstester og ti lokale nettleserkombinasjoner består. Endelig offentlig kontroll og utgaveinformasjon står i [fortsettelsesrapporten](audit/living-dungeon-continuation-2026-09-28/REPORT.md).

Ingen ny lagringsversjon eller endrede motor-/taleregler. Dette er en avgrenset forbedring av A/E/H: tre nylige handlingsforsøk supplert med eksisterende faktaminne og samtaleråd. Det er ikke en selvkjørende planlegger eller en garanti for alle formuleringer. Hovedekspedisjonen er ikke brukt som testdata.

## Gjennomføring – Witness og taleoppstart, sekstende pakke, 28. september

Publisert på delveworn.app med `bc9e18a`. Witness bruker én fysisk respons på en separat lydhandling og beholder sluttposisjonen. Direkte ringing, fjernutløsning og sammenhengende bygg-og-bruk følger samme kurérrute. Sperret vei forklares uten påstått bevegelse; rapporten blir liggende til faktisk levering. Nye v10-regler gjelder bare fremtidige hendelser. Sju frosne v9-journaler gir identiske historiske verdener.

PCM-opplesning kan gjøre ett nytt forsøk hvis første lyd uteblir i åtte sekunder. Nytt forsøk er kvotert og deler den opprinnelige 20-sekundersfristen. Etter første lyd finnes ingen automatisk omstart. Målehodene viser autorisering, svarhoder, første lyd og antall forsøk, uten replikkinnhold. Marin, tempo, buffer og rekkefølge er bevart.

343 enhetstester, 24 lokale nettleserkontroller og produksjonsbygg er bestått. Sju offentlige etterkontroller, inkludert ekte Marin i begge nettlesere og ekte AI med separat ringing, er også bestått. Publiseringsstatus og begrensninger dokumenteres i [rapporten](audit/living-dungeon-sound-response-2026-09-28/REPORT.md). Den tidligere ustabile leverandørresponsen er ikke erklært permanent borte. Neste leveranse er konstruksjonsgrafikk og deretter kompakt rapportstatus på mobil.

## Brukerjustering – opplesning uten rollenavn, 28. september

Publisert med `0cd4d4e`: Tilly leser replikkene uten «You:», «Gary:» eller tilsvarende innledninger. Replikkrekkefølge, skriftlig journal og Marin-profilen er bevart. Tolv relevante enhetstester, to lokale nettleserkontroller, produksjonsbygg og ekte Marin i begge nettlesere er bestått. [Kontrollrapport](audit/living-dungeon-voice-labels-2026-09-28/REPORT.md).

## Gjennomføring – konstruksjoner og kompakt rapportstatus, syttende pakke, 28. september

Publisert på delveworn.app med `f0e5329`: byggverk velger synlig form fra motorens faktiske materialfunksjoner. Bjellefellen viser bjelle og snor, skjermen viser ramme og duk, og et bygget brekkverktøy viser tre og metall. En trestøtte har egen form. Rommet, inspeksjonen, bygge-/bæreanimasjon og materiallisten bruker samme grafikk. Skade og tildekking følger tilstanden; oppbrukte ting blir borte. Byggeanimasjonen får funksjonen idet tingen faktisk lages, også ved replay.

Rapportstatusen bruker en kort, sammenleggbar oversikt. «Delivery next turn» er synlig og fremhevet før levering; detaljer, inspeksjon og venteknapp er tilgjengelige med ett trykk. Den doble påminnelsen er fjernet når samme fysiske rapport allerede vises i rommet. Eldre rapporter underveis beholder sin egen påminnelse. Standardkortet er 58 px høyt på den testede 320-pikslers telefonen.

350 enhetstester, 28 ulike lokale nettleserkombinasjoner, TypeScript, ESLint og produksjonsbygg består. Skjerm, bjellefelle og verktøy er kontrollert gjennom bygging, inspeksjon, reload, skade og oppbruk i både Watch Room og Listening Archive. Rapportdetaljer er kontrollert ved 200 % tekst og liggende telefon. Elleve ulike offentlige kontroller består etter én ny taleprøve: første Marin-forsøk på iPhone ga 503 før første lyd etter to oppstrømsforsøk og 20 sekunder. En isolert ny prøve besto; oppstartsfeilen er derfor ikke erklært permanent løst. To ekte AI-forespørsler bygde og brukte både skjerm og bjellefelle. Publiseringsstatus og offentlige bevis står i [konstruksjonsrapporten](audit/living-dungeon-construction-art-2026-09-28/REPORT.md).

Dette endrer presentasjonen, ikke spillregler, historiske ruter eller lagringsversjon. De opprinnelige størrelsene som brukes av navigasjonen er beholdt. Marin og opplesning uten rollenavn er videreført. Grafikken viser et begrenset sett faktiske funksjoner; et oppfunnet navn gir ikke en ny figur eller evne.

## Gjennomføring – tydelige stoppunkt og stor mobiltekst, attende pakke, 28. september

Publisert kildecommit `c1921cb`. Tilnærming velger gyldige stoppunkt hvor figurer dekker hverandre mindre. Dette gjelder blant annet samtale/kontakt, overlevering, lydreaksjoner og Milos følge. Witness vurderer også mellomstopp på lengre ruter, innen samme maksimale bevegelse per tur og med fremdrift. Figurenes viste føtter er fortsatt deres faktiske posisjoner. Levering krever fortsatt ankomst og egen leveringstur.

Regelversjon 11 bevarer gamle hendelser og posisjoner før en eksplisitt oppgraderingsgrense. Innlasting alene endrer ingen lagring. Historiske referansehashverdier, komprimert journal og den første nye vandringen etter en gammel sluttvandring er kontrollert. Bundne figurer kan ikke flytte seg for å bedre visningen. Nye stoppunkt får ingen egen bekreftelse eller turkostnad.

På mobil kan handlingsraden bruke flere rader ved stor tekst, og hele «Things»/«Journal» beholdes. Innholdet reserverer den faktiske høyden. Rapportknapper er tilgjengelige over raden ved 200 % tekst, også liggende. Normal landskapsvisning, rotering av utkast og simulert tastatur er kontrollert.

363 enhetstester og 58 ulike lokale nettleserkombinasjoner består, sammen med typesjekk, lint og produksjonsbygg. Gary/Witness ved lyd, Kevin-overlevering og Milos følge er visuelt kontrollert. 11 offentlige kontroller består, inkludert ekte AI for Milos følge/vent og Marin-opplesning i begge nettlesere. Kontrollbevis og begrensninger finnes i [rapporten](audit/living-dungeon-spacing-2026-09-28/REPORT.md). Dette er ingen garanti mot all overlapping under fri gange eller animasjon, og hele rommet er fortsatt ikke synlig samtidig med all tekst ved 200 %.

## Gjennomføring – individuelle motiver og Kevins takketilbud, nittende pakke, 28. september

Kildecommits `0bc2ad4` og `26f38aa`. Gary, Kevin og Witness har egne motiver og faktiske holdepunkter i inspeksjonen og Tillys kontekst. Bare deres egne avtaler og lokale forhold begrunner reaksjonene. Pending Witness-rapporter beskrives ikke som mottatt av Echo.

Første nye konsekvensforløp: en brukbar rampe med trestøtte og en hammer som er levert tilbake under et holdt returløfte gir et konkret takketilbud fra Kevin. Tilbudet kan godtas med ett trykk eller egne ord. Aksepten gir en fysisk overlevering, eierskap, en lagret begrunnelse og én tur uten nytt tilfeldig avslag. Vilkårene sjekkes på nytt; dialog alene gir ingen gave. Vanlige gaveforespørsler og andre løsninger er fortsatt tilgjengelige.

Nye motiver er avledet kontekst, og den nye takk-handlingen endrer ingen tidligere hendelser eller historiske hasher. Holdte løfter og ekte gaver følger videre reise, retur, eksport og komprimering. 373 forskjellige enhetstester og 18 forskjellige lokale nettleserkombinasjoner består. TypeScript, lint og produksjonsbygg består. Publisert på delveworn.app som `dpl_391ECd5k7Vb7imZexVQALHyRRyHt`. Syv offentlige kontroller består, inkludert ekte AI fra spørsmål via aksept til senere minne, og Marin i Chromium/WebKit. Se [kontrollrapporten](audit/living-dungeon-npc-motives-2026-09-28/REPORT.md) for bevis og begrensninger.

## Gjennomføring – valgfri forsyningsnisje, tjuende pakke, 28. september

Publisert med `c7293b9` + `50e96e5`: [separat øving ved Kevins lager](https://delveworn.app/living-dungeon/side-trip). En valgfri luke leder til en forsyningsnisje med snor, stoff og trespiler. Spilleren kan bruke Kevins nøkkel eller forsøke et egnet verktøy/en faktisk laget brekkstang. Milo kan hente materialer, følge eller vente. Brukte materialer kommer ikke tilbake ved nytt besøk; nye forsyninger kan brukes videre på hovedrampen. Luken har en tydelig tilbakevei og kan åpnes innenfra uten nøkkel.

Øvingen bruker v12 og scenario `stores-alcove-v1`, med egen lagringsnøkkel og fri Milo som eksplisitt starttilstand. Dagens fire-roms-reiser beholder rom 0–3, avslutning 4 og egne lagringer. Nisjen har indeks 5 og forbindelse bare til Kevins rom 1. Ingen eksisterende reise oppgraderes til denne starttilstanden. Fire ekstra frosne referanseverdener er identiske før/etter.

384 enhetstester og 14 lokale nettleserkombinasjoner består. Fem sidegrenkontroller består offentlig på endelig utgave, inkludert en faktisk AI-kjede gjennom nisjen og tilbake, med korrekt hukommelse om hentede og etterlatte ting. Første AI-prøve fant et oppdiktet obligatorisk returløfte; Tilly er rettet til å la frivillige løfter forbli frivillige. To offentlige Marin-prøver på foregående kandidat bestod med HTTP 200 og uten planlagte klokkegap over 0,001 ms; taleimplementasjonen er uendret i den siste instruksjonsrettelsen. Mobil, stor tekst, liggende visning, kompaktering og hovedruten med/uten avstikker er kontrollert. Detaljer og avgrensninger: [sidegrenrapporten](audit/living-dungeon-side-trip-2026-09-28/REPORT.md).

Dette er første separate sidegren, ikke en utvidelse av brukerens eksisterende ekspedisjon. Ingen ny NPC, full sosial modell, fysisk iPhone-kontroll eller permanent løsning på sporadisk taleoppstart er levert i denne pakken.

## Gjennomføring – full reise med valgfri omvei, tjueførste pakke, 28. september

Publisert med `f68af3d` + `1b67696`: [reisevalget](https://delveworn.app/living-dungeon/journeys) lar spilleren fortsette den eksisterende reisen eller starte en separat utvidet ekspedisjon fra Gary og en fanget Milo. Kevins forsyningsnisje ligger senere i samme reise, med virkelige materialer som kan tas med og brukes i arkivet. Omveien er valgfri; hovedløpet kan fortsatt fullføres uten den. Reiseoversikten viser materialenes faktiske plassering eller at de er brukt.

Ny v13 bruker eget scenario og egen lagringsplass. V12-øvingens start hos Kevin og alle gamle rom-/utgangs-ID-er beholdes. Ingen eksisterende reise flyttes eller overskrives. Lagringsvelgeren leser bare om reiser finnes; omstart og ugyldig lagring er kontrollert separat. Fem journaler fanget før endringen gir identisk verden etterpå.

393 enhetstester, 12 lokale nettleserkombinasjoner, åtte offentlige kontroller, TypeScript, ESLint og produksjonsbygg består. Ekte AI husker redningen og begge nøkkelreturene, bygger med nisjematerialene og forklarer senere Echos faktisk leverte rapport. [Kontrollrapporten](audit/living-dungeon-expanded-2026-09-28/REPORT.md) dokumenterer den sammenhengende kjeden, hvilke handlinger som var styrt i testen, publiseringen og avgrensningene. En reell AI-kontroll avdekket også avkuttede refleksjoner; instruksjonen og skjemabeskrivelsen prioriterer nå korte, hele svar, kontrollert på nytt med ekte AI. Marin og taleavspillingen er uendret.


## Gjennomføring – inngang og personlige avslutninger, tjueandre pakke, 29. september

Publisert med `4ed69d2`: forsiden starter den utvidede ekspedisjonen for nye spillere og tilbyr direkte fortsettelse av eksisterende lagringer. Hvis begge reiser finnes, navngis den utvidede hovedknappen og den tidligere reisen har en egen direktelenke. Nærværslesing gjenspiller eller skriver ikke data; uleselige lagringer beholdes og utilgjengelig lagring gir reisevalg.

Avslutningen bruker faktisk redningsmetode, konstruksjoner, rampeløsning og kamp, valgt/utelatt forsyningsnisje, materialstatus, løfter og rapportene som nådde Echo. Replikker og mislykkede forsøk blir ikke til bragder. Tre komplette motorforløp gir forskjellige avslutninger: sosial redning, kreativ omvei med skjerm og rapport, og kamp med helsehjelp/avvæpning. Mobil har en tydelig avslutningsknapp og korte utvidbare avsnitt. Hele hendelsesjournalen og alle ord/råd kan leses i bolker; knappen fra avslutningen åpner og fokuserer direkte på historikken.

401 enhetstester, 36 lokale nettleserkombinasjoner, 20 offentlige kontroller, TypeScript, ESLint og produksjonsbygg består. Eksisterende lagringer, korrupt/blokkert lagring, reload, små skjermer, liggende telefon og 200 % tekst er kontrollert. [Leveranserapporten](audit/living-dungeon-ending-2026-09-29/REPORT.md) dokumenterer publisering og testgrunnlag. Spillregler, lagringsformat, Tilly-modell og Marin er beholdt. Ingen nye ekte AI- eller stemmekall var nødvendige for denne presentasjonspakken. Dette erstatter ikke førstegangstesting eller fysisk iPhone/VoiceOver-kontroll.


## Gjennomføring – frie ideer og samlet byttehandel, tjuetredje pakke, 29. september

Publisert på delveworn.app med `93e6a7c`. Et ekte sammenhengende AI-forløp avdekket at råd kunne havne som avklaring, at Tilly mistolket et mislykket avtaletilbud som nøkkeltyveri, og at ost-for-nøkkel alltid kunne stoppe etter at osten var gitt bort. Forsøksminnet tar nå med tilbudte avtalevilkår og faktisk aksept, og skiller et mislykket forsøk fra et blokkert senere steg. Gratis råd har tydeligere svarinstruksjoner. Nye AI-planer som ikke kan fullføres selv ved et vellykket kast, går gjennom én begrenset reparasjon før noe utføres.

En ny avtaletype håndterer byttehandel samlet: begge eierskap og gjenstander overføres innen fysisk rekkevidde ved suksess; ved feil beholder begge sine ting. Tingene må være tilgjengelige, intakte og lovlige å bytte. Handel gir ikke automatisk vennskap eller porttillatelse. Journal, inspeksjon, Tilly og slutt viser forskjellen mellom handel, gave og lån. Gamle handlinger gjenspilles som før; også det dokumenterte gamle, avbrutte byttet har identisk verdenshash.

Hele npm-testsuiten består med 964 tester. Elleve relevante lokale nettleserkombinasjoner og ti offentlige kontroller består. Elleve sammenhengende ekte AI-svar følger råd → kort samtykke → kontrollert feil → rettelse → handel → Milo → Kevin → skjermbygging hos Witness. To offentlige AI-etterkontroller består også. Tilly skiller korrekt en rapport på vei fra kunnskap Echo allerede har. Modell, Marin, lydavspilling og kvoter er uendret. Fasevarigheter og begrensninger står i [kontrollrapporten](audit/living-dungeon-freeplay-2026-09-29/REPORT.md).

Dette er et kontrollert engelskspråklig forløp med syntetiske kast og et avgrenset utvalg ideer, ikke generell språkforståelse, målt førstegangsopplevelse eller akustisk stemmekontroll. Videre evaluering bør variere språk, løsninger og avbrytelser i den synlige klienten.

## Gjennomføring – korte svar og synlig mobilutfall, tjuefjerde pakke, 29. september

Kildecommit `0f7ae6b`. Når Tilly ber om en avklaring, får spilleren et tomt svarfelt og ser den opprinnelige beskjeden separat. Et kort «bjella» sendes sammen med riktig spørsmål, uten at spilleren først må slette hele ideen. «Change my approach» henter den tidligere beskjeden tilbake hvis feltet er tomt, og beholder en ny tekst som allerede er skrevet.

Siste utfall ligger nå i de faste mobilkontrollene, med kort tekst og ett trykk til detaljene. Råd er merket som Tillys svar. Oppsettet reserverer faktisk høyde og flytter åpen taleboble over kontrollene. Ingen ekstra turbekreftelse, ny verdensregel eller lagringsversjon. Valgt figur, utkast, eksplisitt avbrudd og inspeksjon under venting er kontrollert.

50 lokale nettleserkombinasjoner, TypeScript, ESLint og produksjonsbygg består. Åtte ekte norske AI-forespørsler i tre syntetiske reiser skiller råd fra handling, flytter bjellen uten å ringe før ny beskjed, returnerer og gir bort Kevins hammer med riktig eierskap/løfte, og stopper en konkret ventende rapport hos Witness. Disse kontrollene bruker uendret AI-server og kontrollerte suksesskast; de beviser ikke generell norsk språkforståelse. Publisert på delveworn.app som `dpl_8CwSK5ee1xGdthrX7vPVYbpaVUws`, bekreftet Ready. 24 offentlige etterkontroller består. Bevis og avgrensninger dokumenteres i [kontrollrapporten](audit/living-dungeon-conversation-ux-2026-09-29/REPORT.md).

## Gjennomføring – talekjede og sluttgjennomgang, tjuefemte pakke, 29. september

Publisert med `972c33f` + `13bf1dc`, aktiv utgave `dpl_E3AWAKQsHGNp9E3cHrZhQV4gafFd`, bekreftet Ready. En ny lokal, innholdsfri prøve måler Send → transkripsjon → AI → romrespons → planlagt første lyd. De første fire ekte kjedene målte 5,74–7,68 sekunder til planlagt lyd, men én av dem avdekket at et gjentatt spørsmål til Gary feilaktig ble Tillys oppsummering. Direkte NPC-spørsmål får nå en avgrenset svarformatkontroll og kan repareres én gang; refleksjon er fortsatt tilgjengelig for spørsmål til Tilly. Gamle saves, motor, Marin, modeller og kvoter er uendret.

973 enhetstester, 122 offentlige nettleserkombinasjoner, TypeScript, lint og produksjonsbygg består etter siste spillkodeendring. Fire visuelle mobilkontroller er kjørt om med ferdiglastede bilder og består; de overlapper regresjonen. Historiske saves, eksport, kapasitetsgrense, avbrudd, materialer/avtaler/rapporter og forskjellige avslutninger er kontrollert. Journalbenchmark ved 120/500/1000 handlinger gir median 201/597/1164 ms for full lokal gjenspilling; det er ikke en kapasitets- eller iPhone-måling.

**Ekstern sperre:** Senere ekte prøver fikk AI-, transkripsjons- og talefeil. Den innloggede OpenAI-portalen bekreftet «API requests are being blocked / Project spend limit reached», og svært lav kontokreditt. Ingen beløpsgrenser, nøkler eller betalinger ble endret. En ekte norsk kandidatprøve og første dialog etter siste publisering ga riktig Gary-svar, men hele talekjeden på siste versjon og den nye femleddede norske alternativkjeden kunne ikke sluttverifiseres. De står som blokkert, ikke bestått. Akustisk iPhone, VoiceOver og fem førstegangstestere er fortsatt uutført.

[Samlet sluttrapport](audit/living-dungeon-completion-2026-09-29/REPORT.md), [dekning av A–H og de ti scenariene](audit/living-dungeon-completion-2026-09-29/PLAN-COVERAGE.md), [manuell prøveplan](audit/living-dungeon-completion-2026-09-29/MANUELL_PROVEPLAN.md) og [talemålingens bevis](audit/living-dungeon-voice-chain-2026-09-29/REPORT.md) beskriver det som er gjort og det som faktisk gjenstår. Automatiseringen pauses fordi videre sluttverifisering nå krever ekstern API-tilgang eller mennesker, ikke fordi hele spillet er erklært feilfritt.

## Etterkontroll – API-tilgangen tilbake, 29. september

Etter brukerens beskjed om gjenopprettet API-tilgang er de to tidligere blokkerte forløpene kontrollert mot uendret produksjon. **Tre tester består:** hele STT → AI → Marin-kjeden to ganger i Chromium og to ganger i liten iPhone-WebKit, samt den femleddede norske alternativkjeden i liten iPhone-WebKit. Alle 17 reelle app-forespørsler svarer HTTP 200. Gjentatte spørsmål til Gary utføres én gang hver, og «det andre → hvorfor → inspeksjon/gange → gjør det» beholder riktig idé frem til utførelsen. Oppsummering og reload er kontrollert.

Planlagt første lyd måles til 5,17–8,33 sekunder i fire runder, uten påstand om akustisk iPhone-måling. Representative desktop- og mobilbilder er visuelt kontrollert. Ingen kode, publisering, Marin, modell, kvote, budsjett eller faktisk spillersave er endret. Aktiv kilde er fortsatt `13bf1dc`, deployment `dpl_E3AWAKQsHGNp9E3cHrZhQV4gafFd` Ready. [Bevis og avgrensninger](audit/living-dungeon-api-restored-2026-09-29/REPORT.md).

## Gjennomføring – engelsk spillspråk, tjuesjette pakke, 29. september

Etter brukerens presisering er engelsk eneste prioriterte spillspråk. Kilde `e8f28a2` tydeliggjør engelske AI-svar, råd, avklaringer og gjenstandsnavn, fjerner automatisk norsk språkvalg fra eldre Witness Gate-kode og bruker engelske eksempler i aktuelle samtale- og minnetester. Historiske bevis, lagret spillertekst, frosne replay-motorer og kompatibilitet beholdes. Arbeidsplan, manuell prøveplan og den pausede automasjonens instruks er oppdatert.

973 enhetstester, TypeScript, ESLint, produksjonsbygg og 26 relevante lokale nettleserkombinasjoner består. Stående og liggende mobil med stor tekst er visuelt kontrollert. `949cb94` retter bare en måleassert: parallell romvisning og lydstart må ikke kreve en bestemt rekkefølge på separate nettleserklokker. Ingen endring av Marin eller avspillingslogikken.

**Første kontroll, før gjenopptakelsen nedenfor – ikke publisert:** kandidat `dpl_5Sh5Hou7BM7UAsuVYsDuhmwaC9Yt` er Ready, men ekte engelsk «Continue.» fikk provider-feil. Samme feil er kontrollert mot eksisterende produksjon. OpenAI-portalen viste oppbrukt kredittsaldo ved den nye kontrollen. Videre betalte prøver er stoppet, og kandidaten er ikke promotert. Produksjon er fortsatt `dpl_E3AWAKQsHGNp9E3cHrZhQV4gafFd`, kilde `13bf1dc`. [Kontrollrapport, bevis og neste prøve](audit/living-dungeon-english-2026-09-29/REPORT.md).

## Etterkontroll – engelskpakke publisert, 29. september

**Ferdig ca. 07:20 Europe/Oslo.** De fem engelske kandidattilfellene og hele den offentlige femleddede alternativkjeden består. Konstruksjonsminne, rettelse, senere utløsning, utilgjengelige gjenstander, gratis råd, inspeksjon/gange mellom råd og utførelse, oppsummering og reload er kontrollert med virkelige AI-svar.

To provider-feil inntraff underveis selv om kreditten var tilgjengelig. `344c276` legger derfor til avgrenset, tillatt HTTP-status/feilkode/Retry-After i tekniske feilsvar, uten rå providertekst, samtalelogging eller automatisk retry. Feilens eksakte årsak er ikke bekreftet; senere gjenspilling og full samtale består. 18 målrettede enhetstester, typer, lint, produksjonsbygg og samlet 12 relevante offentlige nettlesertilfeller består. Fysisk/akustisk iPhone er fortsatt ikke testet.

**Aktiv produksjon:** `dpl_C7tRHt4hafzKoZ1LR9hFthJZoH6o`, kilde `344c276`, bekreftet Ready på delveworn.app. Totalt 17 ekte AI-app-forespørsler i denne runden, 15 gyldige AI-svar og to provider-feil; ingen ny ekte taleprøve. [Full publiseringsrapport](audit/living-dungeon-english-2026-09-29/RELEASE.md) skiller første feil fra siste beståtte forløp. Marin, modeller, kvoter, konto og faktiske lagringer er beholdt.

## Gjennomføring – gjenforsøk etter API-avbrudd, tjuesjuende pakke, 29. september

Publisert på delveworn.app med `d408143`, Vercel `dpl_4mMo2srhjJX4SxdHzrxFSjmEYpz8`, bekreftet Ready. «Retry this idea» gjenbruker mottatt tekst, opprinnelig person/gjenstand og uavklart samtale. Et talt forsøk trenger ikke nytt opptak eller ny transkripsjon. Feil vises som manglende svar, ikke som en misforståelse eller et fiktivt Tilly-svar. Retry-knappen ligger øverst i en kompakt mobilvisning; portrettet bruker et retry-symbol. Numerisk Retry-After gir synlig nedtelling. Redigering eller en faktisk verdensendring opphever det gamle gjenforsøket; avbrutte svar kan ikke utføre handlingen senere.

33 enhetstester, 36 ulike lokale nettleserkombinasjoner samlet og 14 offentlige etterkontroller består. Den endelige retry-visningen er kontrollert etter mobiljusteringene. TypeScript, ESLint og Vercel-produksjonsbygg består. Alle nye feil-, AI-, tale- og transkripsjonsprøver er simulerte; denne pakken bruker ingen betalte API-kall og bekrefter ikke årsaken til de tidligere provider-avbruddene. Marin, modeller, kvoter og alle lagringsversjoner beholdes. Kladder beholdes i den åpne siden, ikke over reload. [Rapport og kontrollbevis](audit/living-dungeon-retry-2026-09-29/REPORT.md).

Dette er en avgrenset robusthetsrettelse fra H etter brukerens «fortsett». Manuell fysisk iPhone/akustikk, VoiceOver og førstegangstestere gjenstår; ingen ny funksjonsønskeliste eller automatisk testløkke er opprettet.

## Gjennomføring – avklaring, vilkår og avtalens omfang, tjueåttende pakke, 29. september

Publisert på delveworn.app med `d013bc9` (inkluderer `34c1580` og `ff4e3ef`), Vercel `dpl_ESmpitq295i1M25Q9kHRCp4AjDHR`, bekreftet Ready. En mekanisk blokkert AI-tolkning blir en brukbar avklaring som beholder samtalen. Et rent spørsmål om Garys vilkår feiler ikke på terningkast og gir ingen avtale eller overføring. Nye nøkkelløfter kontrolleres for den observerte feilen der Gary sa spillerens replikk. En tydelig forespørsel om bare å låne nøkkelen utfører ikke senere redning eller portåpning; en uttrykkelig sammensatt beskjed kan fortsatt gjøre det.

48 enhetstester, 38 ulike lokale nettleserkombinasjoner samlet, åtte avsluttende offentlige kontroller, typer, lint og produksjonsbygg består. Mobilutfall er visuelt kontrollert. Fem ekte AI-appforespørsler med syntetisk øvingsdata avdekket først talerfeilen og deretter for omfattende utførelse; den siste kandidatprøven består med korrekt lån, riktig replikk, Milo bundet og porten lukket. Disse funnene er beholdt som førbevis, ikke skjult av beståtte strukturelle tests. Nettleserprøvene simulerer modellsvaret; ingen ny faktisk taleprøve er kjørt. [Full rapport og kontrollbevis](audit/living-dungeon-clarification-2026-09-29/REPORT.md).

Kontrollene er avgrenset til nye svar og de dokumenterte tilfellene. Historisk replay og brukerlagringer er bevart. Marin, modeller og kvoter er beholdt. Den faktiske iPhone-/akustikk- og førstegangskontrollen gjenstår.

## Gjennomføring – avreise og synlige løftebrudd, tjueniende pakke, 29. september

Publisert på delveworn.app med `24f5550`, Vercel `dpl_9P5Cf7kuWXmZpWcn7QSG5yn7EXRG`, bekreftet Ready. Reisepanelet viser et konkret forestående løftebrudd ved riktig knapp: Garys lånte nøkkel ved avreise fra første rom, og for eksempel Kevins utstyrslån ved flukt. Beregningen bruker eksisterende spillmotor og viser ingen falsk gjeld etter retur, gave eller frigitt løfte. Reisen utføres fortsatt med ett trykk.

Hver utgang har sin egen hindringstekst, så sidegangen og arkivrampen ikke blandes sammen. På mobil er romoversikten flyttet til valgfri «Route overview» under handlingene. Konsekvensen og knappen er synlige uten skrolling i den kontrollerte lille mobilvisningen.

45 enhetstester, 32 ulike lokale nettleserkombinasjoner samlet, ti offentlige etterkontroller, TypeScript, ESLint og produksjonsbygg består. Mobilbildene er visuelt kontrollert. Ingen ekte AI- eller talekall i denne pakken. [Rapport med kontrollbevis og rettede testoppsettfeil](audit/living-dungeon-departure-2026-09-29/REPORT.md). Spillregler, historiske lagringer, Marin og kvoter er uendret. Den manuelle iPhone-/akustikk- og førstegangskontrollen gjenstår.

## Gjennomføring – referanser og ombestemmelse, trettiende pakke, 29. september

**Publisert:** `2ee8ad9`, Ready-deployment `dpl_2XfFaeXhJ4631goqLGVCaeMUZApJ`, promotert og etterkontrollert på **delveworn.app**.

Et nytt, bekreftet konteksttap er rettet: ved et oppfølgingsspørsmål manglet det hva spilleren pekte på da den opprinnelige forespørselen ble sendt. Hvert uavklart forsøk beholder nå sin egen referanse, mens en ny inspeksjon fortsatt kan brukes i et nytt svar. «Change my approach» starter fortsatt en ny tilnærming. Mobilpanelet viser spørsmålet først når spilleren vender tilbake fra inspeksjon, uten å åpne tastaturet automatisk.

**Kontroll:** 37 enhetstester og 36 ulike lokale Chromium/WebKit-tilfeller bestod. De 22 berørte samtaletilfellene ble kjørt på nytt etter siste fokusrettelse. Tolv offentlige tilfeller bestod etter publisering; mobil- og skrivebordsbilder er visuelt gjennomgått. Tre begrensede ekte AI-prøver bestod: behold Gary etter inspeksjon av Milo, bytt uttrykkelig til Milo, og knytt nyvalgt tau til bjellen fra tidligere forespørsel. Typekontroll, lint, diff-kontroll og produksjonsbygg bestod. Mikrofon/opplesning i nettlesertestene var simulert; ingen ekte STT/TTS-kall eller akustisk kontroll her.

Rapport og bevis: [`audit/living-dungeon-references-2026-09-29/REPORT.md`](audit/living-dungeon-references-2026-09-29/REPORT.md). Gamle klientforespørsler godtas, ingen lagringsmigrering er innført, og engelsk språk, modeller, Marin og kvoter er beholdt.

## Gjennomføring – synlige planavbrudd, trettiførste pakke, 29. september

**Publisert:** `a046a07`, Ready-deployment `dpl_1226kkruMCS7xx1xUTGgqbe3GtFP`, promotert og etterkontrollert på **delveworn.app**.

Et bekreftet brudd i romavspillingen er rettet: Gary kunne lukke porten før et senere trinn skulle støtte den, men avspillingen viste «Finished» og utelot hvorfor trinnet ble blokkert. Rommet viser nå «Plan stopped» med den faktiske forklaringen etter de gjennomførte hendelsene. Beskjeden blir stående etter «Done». Mislykkede byggesekvenser forklarer om gjenstanden ligger i vesken eller der den ble plassert; en ny vellykket plan viser vanlig ferdigstatus. Ingen ekstra handlinger, bevegelser eller turer er innført.

Visuell kontroll avdekket også at materialmenyen kunne ligge over og fange trykk på mobilmenyen ved stor tekst. Rommets grafiske lag er nå avgrenset under den faste menyen.

**Kontroll:** 56 enhetstester, 18 lokale Chromium/WebKit-tilfeller og ti offentlige etterkontroller består. Fire regresjonstester og en mobiltest feilet før retting. TypeScript, ESLint, diff-kontroll og produksjonsbygg består; mobilportrett, landskap og større tekst er visuelt kontrollert. Replay/reload bevarer lagring, figurenes sluttposisjoner og turbruk. Ingen ekte AI-/talekall eller endring av modeller, Marin, kvoter eller lagringsformat. Fysisk iPhone og menneskelig sluttprøve gjenstår.

[Rapport og kontrollbevis](audit/living-dungeon-interruption-2026-09-29/REPORT.md).

## Gjennomføring – tydelig romtekst og sluttutfall, trettiandre pakke, 29. september

**Publisert:** `e54207d`, Ready-deployment `dpl_PR5ejSrama6qLCFpryg264bPaqSw`, promotert og etterkontrollert på **delveworn.app**.

Navn og objektstatus unngår hverandre og figurene ved hjelp av målte tekst-/figurflater og forbindelseslinjer. «CLOSED» blandes ikke lenger med «You» eller ser ut som Garys tilstand. Arbeidsbenkens etiketter følger rommets faktiske bredde i stående og liggende visning; valgt objekt beholder sin etikett. Bevegelse, pause og retargeting beholder riktige figurankre og lagrede posisjoner.

Den korte resultatvisningen viser siste faktiske utfall fremfor en tidligere del av planen. Hvis Gary lukker porten før siste trinn, står nettopp dette i kvitteringen. Hvis et senere trinn åpner den igjen, vises dette. Ren samtale viser figurens svar; full detaljvisning og opplesning beholder hele rekkefølgen.

**Kontroll:** 47 enhetstester, 42 ulike lokale Chromium/WebKit-tilfeller og 18 offentlige etterkontroller består. De 16 berørte tilfellene er kontrollert på nytt etter siste etikettendring. Opprinnelig overlapp ble reprodusert før retting. TypeScript, ESLint, diff-kontroll og produksjonsbygg består. Gary, Kevin, Witness og Echo samt stående/liggende mobil er visuelt kontrollert. Ingen nye AI-/talekall, modell-/kvoteendringer eller save-endringer i denne pakken. Fysisk iPhone og menneskelig sluttprøve gjenstår.

Bevis: [kontrollrapport](audit/living-dungeon-clarity-2026-09-29/REPORT.md).

## Gjennomføring – ombestemmelse og nøkkelbeskrivelse, trettitredje pakke, 29. september

**Publisert:** `a70f583`, Ready-deployment `dpl_4khtMwqhC6HAt37h91rQnYVZUyfE`, promotert og etterkontrollert på **delveworn.app**.

Et nytt ekte engelsk AI-forløp returnerte Kevins hammer, lånte forsyningsnøkkelen og omgjorde deretter bare nøkkellånet til gave. Eierskap, bærer, innfridd hammerløfte og opphevet nøkkelløfte stemte gjennom serialisering, reise til forsyningsnisjen, retur og reload. Visuell kontroll avdekket at nøkkelbeskrivelsen likevel fortsatt hevdet at den skulle lånes og returneres. Denne teksten beskriver nå bruksområdet; faktisk eierskap og aktuelle løfter vises fra spilltilstanden.

**Kontroll:** To ekte AI-primærforespørsler i syntetisk lagring. Åtte lokale Chromium/WebKit-tilfeller og to offentlige etterkontroller består; motstriden ble først reprodusert som feilet regresjon på produksjon. De mottatte AI-planene brukes i nettlesertesten uten nye modellkall. TypeScript, ESLint, diff-kontroll og produksjonsbygg består. Mobilens gaveinspeksjon er visuelt kontrollert. Ingen endringer i spillregler, lagringsformat, AI-prompt, Marin, modeller eller kvoter.

Bevis: [kontrollrapport](audit/living-dungeon-ownership-followup-2026-09-29/REPORT.md). Første av de tre avgrensede videre forløpene er ferdig. Materialgjenbruk/Milo og Witness/Echo gjenstår; automatisk oppfølging fortsetter.

## Sluttkontroll – materialgjenbruk og selektiv rapportering, 29. september

**Kontrollert på publisert `a70f583`**, fortsatt deployment `dpl_4khtMwqhC6HAt37h91rQnYVZUyfE`. De to siste av de tre avgrensede forløpene er gjennomført. Ingen ny feil i spillkoden ble påvist; denne leveransen legger til varige regresjonstester og kontrollbevis, uten en ny runtime-publisering.

To ekte engelske AI-forespørsler avsluttet Milos portstøtte, gjenbrukte samme tau som bjellesnor og ombestemte seg til løsnet tau og en faktisk henteoppgave. Nettleserkontrollen stoppet Milo etter opphenting, flyttet spilleren gratis og lastet på nytt. Bjellen ble hos Milo; en ny beskjed førte til fysisk overlevering på riktig avstand. Replay dupliserte ingenting. [Materialrapport](audit/living-dungeon-material-reuse-2026-09-29/REPORT.md).

To andre ekte forespørsler stoppet skjermrapporten før levering og lot senere Tilly forklare Echos faktiske kunnskap. Gjenåpning av kanalen vekket ikke den stoppede rapporten; en ny brannrapport ble levert og ga bare «Smoke-proof». Tilly skilte korrekt mellom de to rapportene og foreslo en tau-/bjelleavledning uten å handle. Journal, mottiltak, turkostnad og reload stemte. [Rapporteringskontroll](audit/living-dungeon-selective-reports-2026-09-29/REPORT.md).

**Bevis:** Fire unike offentlige Chromium/WebKit-kontroller for de to forløpene, visuelt kontrollerte mobilbilder, TypeScript, ESLint og diff-kontroll. Suksesskast og gjentatte nettlesersvar er deterministiske. De fire nye betalte AI-kallene er dokumentert separat; ingen nye modellkall brukes ved gjentatt nettleserkontroll. Samlet budsjett for alle tre forløp: **6 av 6 primærforespørsler brukt**, ingen ekstra reparasjonsprøver eller talekall. Brukerens lagringer, historiske regler, Marin, modeller og kvoter er beholdt.

## Anbefaling

Fortsett med dagens frie Living Dungeon. Kjernen er riktig: spilleren kommer med en idé, Tilly hjelper med å forstå den, og personer og ting i rommet reagerer. Neste store løft er **at samtalen, verdensreglene og det spilleren ser alltid henger sammen**. Flere rom bør komme etter dette.

AI er sentral, men blir foreløpig svekket av brudd i sammenhengen. Et konkret eksempel fra denne gjennomgangen: Tilly foreslo å bruke tauet som fjernutløser for bjellen. På oppfølgingen «Yes, do that.» svarte hun at ingen tidligere plan var registrert. Her trengs bedre samtalehukommelse, ikke en mer detaljert knappemeny.

Behold de malte 2D-rommene og fri gange. Et synlig sjakkbrett eller en overgang til 3D vil ikke løse funnene. Vi trenger et bedre underliggende system for rekkevidde, hindringer, materiell og hendelser, med tydelig visning i den eksisterende kunststilen. Vis avstand og mulige plasseringer bare når det hjelper en handling.

## Hva som allerede virker og skal videreføres

- Fire sammenhengende rom med reise, eierskap, samtaler, kamp og forskjellige utfall.
- Direkte utførelse av sendte handlinger, uten ny bekreftelse bare fordi en tur går.
- Fri bevegelse, tilnærming til samtalepartnere og synlige overleveringer.
- Tillys separate stemmeinngang, redigerbar diktasjon og manuell skriving.
- Opplesning starter parallelt med romanimasjonen. Den skal ikke tilbake til å vente på «Finished».
- v4 har byggverk, materialkoblinger, preferanser, avtaler, rampe og rapportbaserte Echo-forberedelser.
- Gamle lagringer beholder sine tidligere regler. Det er viktig, men må forklares bedre i spillet.
- Mobilens normale startvisning passer i stående format på 320, 375, 390 og 430 px i de kjørte testene.

## Kontrollgrunnlag og grenser

Denne gjennomgangen omfatter motor og lagring, AI-kontrakt og hukommelse, tale og avbrudd, rom og bevegelse, mobil, opplæring og avslutning. De tre detaljerte delrapportene er [verden](audit/living-dungeon-review-2026-09-23/world.md), [samtale og tale](audit/living-dungeon-review-2026-09-23/conversation.md) og [brukeropplevelse](audit/living-dungeon-review-2026-09-23/experience.md).

| Kontroll | Resultat | Hva det dokumenterer |
| --- | --- | --- |
| Ekte AI på `/learn`: råd → «Yes, do that.» | Samtalebrudd gjenskapt | Tilly får ikke sitt eget forrige råd med i neste oppfølging |
| Eksisterende motor-, kamp-, bevegelses- og tilnærmingstester | 52/52 bestått | Grunnfunksjoner fungerer; nye kombinasjonsfeil kan likevel eksistere |
| Offentlig mobilkontroll, fire stående bredder + 667×320 | 5/5 bestått | Startrom, vanlige paneler, utkast ved inspeksjon og sendeknapp |
| Offentlig v4-helreise, desktop + iPhone WebKit | 2/2 bestått | Rampe, minne, fire rom, slutt, reload og isolert lagring; AI-svarene er simulerte |
| Ny utkast-/rotasjonsprobe | 3/3 observasjoner bekreftet | Utkast forsvinner ved minneendring; 844×390 faller ut av mobiloppsettet; lastet 390-visning kontrollert |
| Pause → 2× under tilnærming, desktop + WebKit | Feil gjenskapt begge steder | Figuren hopper bakover og går videre selv om kontrollen fortsatt viser pause |
| Ventende tale + tre navigasjonsveier, og lydfeil etter utføring | 4/4 observasjoner bekreftet på offentlig WebKit | Things, Journal og inspeksjon avbryter stille; lydfeil vises først ved gjenåpning av boblen |
| Nye isolerte motor-/API-prober | Flere feil gjenskapt | Risiko, materialer, lån, NPC-status, minnefakta, avbrudd og journalgrense |

Grønne **observasjonsprober** betyr at den beskrevne feilen ble gjenskapt, ikke at den er rettet. Alle produksjonslagringer er urørt. Ingen spillrettelser eller ny publisering inngår i denne gjennomgangen. Ekte stemmeklang er ikke vurdert på nytt, og WebKit-emulering er ikke en fysisk iPhone-test. Tidligere kontroll av ekte Marin-avspilling finnes i `audit/tilly-concurrent-2026-09-23/REPORT.md`.

## Funn som må styre neste utviklingsrunde

Prioritet beskriver anbefalt arbeidsrekkefølge. «Offentlig» betyr gjenskapt på nettsiden i isolert øving/test. «Probe» betyr faktiske kodebaner med syntetiske data. «Kode» betyr identifisert kontrollflyt som fortsatt trenger egen spillerreproduksjon. Det er ikke dokumentert hvor ofte alle kombinasjonene oppstår i vanlig spilling.

| ID | Prioritet | Funn og konsekvens | Bevis | Leveranse |
| --- | --- | --- | --- | --- |
| F01 | P1 | Tilly glemmer eget gratis råd før «gjør det»/«hvorfor». Samtalen bryter sammen. | Offentlig ekte AI + C1 | A |
| F02 | P1 | En lovlig hendelse nr. 10 001 produserer en journal som spillet selv avviser. Siste gyldige lagring mangler vern før overskriving. | Probe W2; UI-følge fra kode | A |
| F03 | P1 | Frigjøring med bygget brekkstang og flytting av brennende ting godkjennes, men nødvendig risiko nullstilles ved utførelse. Forsøket stopper uten handling. | Probe W1 | B |
| F04 | P1 | Minneendring tømmer usendt handlingsutkast. Mobil panelnavigasjon kansellerer også en ventende muntlig handling via samme lukkelogikk. | Begge offentlig gjenskapt; UX01/02 | A |
| F05 | P1 | Pause → 2× starter vandring på nytt fra rutens begynnelse mens UI fortsatt viser pause. | Offentlig på to nettlesere; UX03 | C |
| F06 | P1 | «Viktige hendelser» blander replikker og faktiske utfall. Mange små flytt kan skyve en viktig redningshendelse ut av Tillys tilgjengelige minne. | Probe C2 | A/D |
| F07 | P2 | Tau kan brukes til bjelle og binding samtidig; en forkledning kan bestå etter at det benyttede plagget er borte. | Probe W3 | B |
| F08 | P2 | Fjernbjelle flytter Gary med 0 helse og sier at han følger lyden. Motor og animasjon er uenige. | Probe W4 | B |
| F09 | P2 | Returnert og gjenlånt utstyr beholder «kept». 40 avsluttede avtaler sperrer nye. Slutten utelater nye avtaler med Kevin/Witness. | Probe W5; kode UX11 | B/D |
| F10 | P2 | Autorisering ligger utenfor deler av tidsfristen. Avbrudd under autorisering kan likevel starte et senere provider-kall. | Probe C3 | A |
| F11 | P2 | Lydfeil etter en utført handling blir skjult i den automatisk lukkede Tilly-boblen. | Offentlig med simulert lyd503; C4 | C |
| F12 | P2 | Navneskilt følger ikke samme animasjon som kroppen. Materielle forbindelser mangler varig synlig representasjon. | Kode UX04/08 | C |
| F13 | P2 | Plankene er utelatt fra et nytt rombilde; mobilen opplyser ikke at flere løse ting finnes i Things. | Layoutprobe UX07 | C |
| F14 | P2 | 844×390 får desktopintro og mister fast mobilmeny. Sidehøyden er over tre skjermhøyder før spilling. | Offentlig WebKit; UX10 | C |
| F15 | P2 | Hjemmeside/metadata lover vurdering før handling, og gammel `/tutorial` lærer et annet spill. Gamle aktive reiser forklares ikke. | Kode UX05/06 | C |
| F16 | P2 | Tilgjengelige figurnavn mangler oppdatert tilstand; helse, frigjøring og åpen port krever nye oppslag. | Kode UX09; skjermlesertest gjenstår | C |

Detaljrapportene har fil- og linjehenvisninger, reproduksjon og avgrensning. F01 er en annen feil enn den tidligere rettede konteksten for **uavklarte spørsmål**. F04 gjelder før AI-svaret kommer, mens den tidligere opplesningsrettelsen gjaldt etter at handlingen var utført.

## Leveranse A – samtaler og handlinger man kan stole på

**Omfang: middels. Første utviklingspakke.** F01, F02, F04, F06 og F10 deles i små, uavhengig kontrollerbare rettelser.

1. Bevar en egen samtalehistorikk med spillerens spørsmål, Tillys faktisk viste svar, referenter og skillet mellom råd, avklaring og utført handling. Gratis spørsmål skal ikke drive turklokken. «Ja», «nei, den andre», «hvorfor?» og «gjør det» skal tolkes ut fra riktig svar. Ved flere foreslåtte alternativer må Tilly spørre hvilket.
2. Skill minneadministrasjon fra utførelse av en spillhandling. Remember/Correct/Forget beholder utkast, valgt figur og panelposisjon. En endring under en ventende handling må ha en uttrykkelig regel; ingen stille kansellering eller skjult blanding av gammel og ny preferanse.
3. Skill skjuling av Tilly-boblen fra kansellering av en sendt handling. Inspeksjon og lesing skal være mulig mens Tilly tenker. Eksplisitt Cancel/Stop beholder sin funksjon.
4. Beskytt lagring før commit: valider neste representasjon, behold siste gyldige save, og gi en faktisk fortsettelses-/eksportvei ved grensen. Test også strengtabell, bytegrense, lagerfeil og annen fane. Ikke løs dette bare ved å øke én konstant.
5. Bruk ett avbrudd og ett samlet tidsbudsjett gjennom autorisering, AI og eventuell reparasjon. Et allerede avbrutt kall skal ikke starte nytt arbeid senere.
6. Innfør skillet mellom **hendelse**, **utsagn**, **råd** og **spillerpreferanse** som grunnlag for neste minnearbeid. En replikk om en gave er ikke bevis for overføring.

**Ferdig når:** Ekte tekst og tale kan føre en sammenhengende femleddet samtale, også med gange og inspeksjon mellom svarene. Ingen minneendring mister utkast. Et avbrudd gir ingen senere handling. Grensetestene kan aldri erstatte en lesbar save med en ulesbar.

**Viktig avhengighet:** Fysiske regelrettelser i neste pakke kan endre replay. Avklar regelversjon og ta vare på historiske lagringsfixtures før B publiseres. A skal ikke kreve at spilleren starter på nytt.

## Leveranse B – én sammenhengende fysisk og sosial regelmodell

**Omfang: middels til stort.** F03 og F07–F09. Dette er nødvendig for at friheten skal være reell.

Samle kontrollene som i dag er spredt mellom validering, prognose og utførelse. En godkjent risikohandling skal bruke samme risiko i motoren. Tau, duk, planker og redskaper må ha ett eier-/materialforløp. Effekter som binding og forkledning må peke på årsaken som opprettholder dem.

Lag felles regler for om en NPC kan høre, observere, bevege seg, svare og slå tilbake. Bundet, beseiret, overgitt, vennlig og distrahert er forskjellige tilstander. Fjernlyd og direkte lyd skal bruke samme grunnregler.

Avtaler trenger samme livsløp på tvers av Gary, Kevin og Witness: tilbud → samtykke → utlån/gave → oppfyllelse/brudd → eventuell ny avtale. Tilbakelevert og tatt igjen skal ikke forbli oppfylt automatisk. Historiske avtaler skal ikke fylle opp kapasiteten for aktive avtaler.

**Ferdig når:** Kombinasjonsprøver består for bygge → feste → bruke → løsne → brenne; låne → returnere → låne igjen → avslutte; angripe → beseire → snakke/lokke. Ikke bare én test per enkeltfunksjon. Gamle reiser skal gi samme historiske utfall, enten via tidligere regelversjon eller en kontrollert migrasjon.

## Leveranse C – rommet blir den tydelige hovedopplevelsen

**Omfang: middels.** F05 og F11–F16. Kan delvis gå parallelt med A/B.

- **Bevegelse:** Bytt hastighet uten å rekonstruere vandringen fra start. Pause gjelder både klokke og figur. Navn forankres i figurens synlige posisjon; kollisjonsjustering må ikke skille navn fra riktig person.
- **Synlige forbindelser:** Tegn tauet til bjellen, vis bundet materiale og utløserpunkt, og fjern dem når forbindelsen brytes. Inspeksjon fra begge ender gir samme forklaring. Gjør rampen klikkbar der den faktisk er tegnet.
- **Romobjekter:** Alle viktige ting skal kunne oppdages fra rommet. En klikkbar materialhaug kan romme småting som ellers utelates. Things er et supplement, ikke eneste tegn på at en planke finnes.
- **Mobil:** Definer kompakt oppsett også for lav skjermhøyde/liggende telefon. Kontroller 844×390, 932×430, skjermtastatur, Safari-verktøylinjer, zoom og rotering med utkast/lyd i gang. Bruk en kompakt linje for ferdig romsekvens; lange resultater og historikk skal ikke gradvis skyve spillet nedover igjen.
- **Visuell prioritet:** Behold riktige proporsjoner og malt stil. På stående 390-visning finnes mye ledig flate under rommet; bruk den til en kort aktuell hendelse eller relevant tilstand når det trengs. Ikke strekk bakgrunnen eller figurene for å fylle flaten. Kevin-rampen trenger etter hvert kunst som passer bedre til steinrommet. Bord og rekvisitter skal ha en funksjon i hvert rom.
- **Tale:** Behold Marin-oppsettet og parallell tale/handling. Vis en liten «Lyd avbrutt – hør igjen» også når portrettet er lukket. Gjenavspilling skal bruke samme utfall, uten ny spillhandling eller tur. Start med god rekkefølge mellom tale og handling; presis leppesynk er lavere prioritet.
- **Tilgjengelighet:** Gi figurene korte, oppdaterte tilstandsbeskrivelser og en tekstlig romoversikt. Kontroller VoiceOver, fokusretur, redusert bevegelse og at statusmeldinger ikke snakker over hverandre.
- **Én inngang til dagens spill:** Oppdater hjemmeside og læringstekst. Merk eldre tutorial/klassiske moduser tydelig, med lenke til dagens øving. Forklar eldre aktiv lagring uten å flytte eller slette den.

**Ferdig når:** Spilleren kan forstå siste viktige hendelse fra rommet, finne neste handling og fortsette uten å åpne journalen. Ingen synlig figur hopper bakover ved fart/pause. Stående og liggende fysisk iPhone har tilgjengelige hovedkontroller, og tekstutkast overlever rotasjon og oppslag.

## Leveranse D – Tilly og NPC-ene husker det som betyr noe

**Omfang: middels til stort. Avhenger av A/B.** Videreutvikling, i tillegg til de konkrete minnefeilene.

Gi sentrale hendelser varig identitet: hvem frigjorde Milo, hvordan, hvem eier verktøyet, hvilket løfte ble brutt, og hvilken rapport kom frem. Detaljminner kan begrenses, men milepæler skal ikke forsvinne fordi en kappe flyttes mange ganger. Hent relevante hendelser etter person, ting og samtale; send ikke to kopier av hele faktalisten til AI.

Skill NPC-ens kunnskap fra allvitende verdensstatus. Gary kan tro på en løgn; Tilly og journalen må likevel kjenne forskjellen mellom påstanden og faktisk overføring. La sentrale påstander om gave, åpning, redning og skade referere til motorhendelser. Frie replikker og personlighet beholdes, mens mekaniske resultater er forankret i hendelser.

Gi figurene få, tydelige motiver med spillkonsekvens: Garys sult og frykt for sjefen, Kevins ansvar for utstyret, Witness' forhold til rapportering, Echos vurdering av konkrete spor. Generell tillit bør påvirke om personen tilbyr hjelp eller inngår avtale; mer vennlig ordlyd alene er ikke nok.

**Ferdig når:** En løgn kan huskes som løgn, en avtale kan påvirke et senere valg, og Tilly kan forklare en viktig tidligere hendelse etter 100 små handlinger. Slutten og journalen teller de samme avtalene og gir minst én konkret konsekvens av spillerens metode.

## Leveranse E – større frihet gjennom gjenbrukbare handlinger

**Omfang: stort, bygg én funksjon av gangen. Avhenger av B/D.**

Dagens fire byggfunksjoner er et godt første steg. Neste utvidelse bør gi spilleren flere muligheter av de samme materialene. Prioriter **feste, trekke, støtte, skjerme, blokkere, dempe lyd, utløse og hjelpe en annen figur**. En funksjon bør virke i minst to situasjoner, gjerne i forskjellige rom. Unngå å lage én ny spesialregel for hver formulering.

Eksempler på målbare muligheter:

| Idé | Hva verden må forstå | Synlig og varig konsekvens |
| --- | --- | --- |
| Knytt bjellen til tauet og trekk fra skjul | Festepunkt, rekkevidde, lydkilde, hvem som hører | Snor i rommet; vakten går til lydkilden; tauet er opptatt |
| Bruk planke og stoff som bevegelig skjerm | Størrelse, stabilitet, plassering, sikt | Skjermen dekker en faktisk synslinje og følger den som flytter den |
| Be Milo holde en snor mens jeg går rundt | Samtykke, evne, felles mål, separate posisjoner | Milo flytter seg og holder oppgaven inntil noe konkret avbryter |
| Bruk redskapet til lås, rampe eller sperre | Materialstyrke, verktøyfunksjon og risiko | Samme redskap har flere bruksmåter og kan skades |
| Snakk ned en kamp eller overgi deg | Motiver, trussel, tillit, aktive angrep | Motstanderen stanser/flytter seg; avtalen og tilstanden endres |

**Ferdig når:** Samme hinder kan løses med minst tre vesentlig forskjellige metoder. «Sosial», «listig» og «fysisk/kamp» må skape ulike hendelser og konsekvenser, ikke bare forskjellig fortellertekst foran samme portåpning. Kreative mislykkede forsøk kan gi en forståelig delvis effekt eller ny åpning.

## Leveranse F – avstand, kamp og NPC-initiativ betyr noe

**Omfang: stort. Avhenger av B/E og en eksplisitt ny regelversjon.**

Tilnærming fungerer i dag hovedsakelig som presentasjon etter at utfallet er avgjort. Neste steg er at motoren avgjør nødvendig bane, kontakt og rekkevidde før overlevering, håndtrykk og nærkamp. Hvis en person er innestengt eller ingen rute finnes, må verden reagere på det før handlingen hevdes utført. Vanlig prat kan foregå på samtaleavstand, roping lenger unna og overlevering ved fysisk kontakt.

Gi NPC-er små, målrettede reaksjoner: Gary undersøker en lyd, Milo følger eller hjelper etter avtale, Kevin henter et redskap, Witness går for å sende rapport. Bevegelse bør vise et formål og slutte når målet er nådd. Dekorativ patruljering som endrer sikt tilfeldig gjør ikke nødvendigvis spillet bedre.

Definer forholdet mellom fri gange og fare: utforsking kan fortsatt være gratis; forpliktende bevegelser under kamp eller mens en rapport sendes må bruke den samme, forståelige tidsmodellen som resten. Ingen ekstra turbekreftelser. Varsle en konkret fare, og vis hva som forbruker tid.

**Ferdig når:** Kontakt på tvers av utilgjengelig rom er umulig; figuren går riktig vei før gjenstanden overføres; en hindring som stopper spilleren stopper også relevante motangrep. NPC-er handler ut fra synlig tilstand, og spilleren kan avbryte en vandring uten å få dobbelt effekt.

## Leveranse G – rom med forskjellige problemer og flere veier

**Omfang: stort. Først etter at A–F har en sammenhengende, stabil kjerne.** Start med å forbedre de fire rommene, deretter én valgfri forgrening. Det er ingen grunn til å erstatte dem med en stor, uprøvd verden med én gang.

| Rom | Behold | Utvidelse | Tegn på at rommet fungerer |
| --- | --- | --- | --- |
| The Watch Room | Milo, Gary og tydelig redningsmål | Tre løsninger uten fasitprompt; Gary kan bli en senere kontakt | Ny spiller prøver en egen idé og forstår hvorfor den virket eller feilet |
| Kevin’s Stores | Pusterom, utstyr, personlighet og rampe | Meningsfullt valg mellom lån, hjelp, reparasjon og risikabel vei; en valgfri tjeneste | Spilleren forbereder en plan som faktisk hjelper senere |
| The Listening Archive | Vitner og konkrete rapporter | Fysisk rute for rapporten; mulighet til å stoppe, skjule eller villede med observerbare handlinger | Spilleren kan forklare hva Echo vet og hvorfor |
| Echo’s Threshold | Tilpasning til leverte rapporter | Synlige mottiltak, forhandling, omgåelse eller kamp med ulike avslutninger | Tidligere metode gir et forståelig hinder og et nytt strategisk valg |
| Ny sidegren | Ingen nødvendig ny hovedport | F.eks. et verksted/sidestykke med fanget skapning, ressursvalg eller alternativ rute | En selvvalgt omvei gir hjelp eller kostnad som huskes i hovedløpet |

Mål for første utvidede ekspedisjon: rundt 10–20 minutter som et **testmål**, ikke en påstand om målt spilletid. Ha minst én overraskende, men regelmessig forståelig interaksjon, én varig relasjon og et avslutningsvalg. Merkevare/konkurransefortelling bør bygge på en faktisk demonstrerbar kjede fra fri idé til konsekvens.

## Leveranse H – testere, ytelse og stabil drift

**Omfang: middels; instrumentering starter tidlig og blir en port før bredere invitasjon.**

- Mål hele stemmekjeden: send opptak → transkripsjon → tolket handling → første romrespons → første hørbare ord. Tidligere servermålinger er ikke denne brukeropplevde tiden.
- Foreløpige produktmål å validere: tekst p95 under 8 sekunder til forståelig respons, tale p95 under 12 sekunder fra sendt opptak til første oppleste ord. Mål kald/varm start, lang lagring, svakt nett og ekstra AI-reparasjon separat; juster mål med faktiske data.
- Velg eksplisitt testerkapasitet og kostnadsramme før kvoter endres. Koden har standard 300 idéforespørsler/time globalt; fem aktive spillere med én idé/minutt bruker hele dette budsjettet. Faktisk produksjonskonfigurasjon og trafikk er ikke undersøkt her.
- Gi de tre kanalene felles forståelige feil og faktisk retry-tid. Behold opptak/tekst når det er mulig, og sørg for at et lydforsøk aldri utfører handlingen en gang til.
- Innfør versjonerte checkpoints for lang journal etter at historisk replay og eksport er spesifisert. Komprimering alene løser ikke kostnaden ved full gjenavspilling.
- Lag et representativt evalueringssett for sammenhengende samtaler. Mål faktisk måloppnåelse, feilaktige påstander, unødvendige avklaringer og ubrukelige avslag, ikke bare gyldig JSON.
- Prøv på fysisk iPhone med ekte mikrofon, tastatur, avbrudd, skjermlås, rotering og VoiceOver. Dette arbeidet kan ikke erstattes med flere skjermbilder fra emulator.

**Ferdig når:** Vi vet hvor mange aktive testere systemet tåler innen valgt ramme, kan se hvor ventetiden oppstår, og kan gjenskape en rapportert feil med anonymisert testdata uten å lagre rå stemmeopptak som standard.

## Anbefalt gjennomføringsrekkefølge

| Runde | Leveranse | Konkret resultat før neste runde |
| --- | --- | --- |
| 1 | A, pluss isolert pause-/hastighetsrettelse fra C | «Hva foreslår du?» → «Gjør det» virker; utkast og save er trygge; pause oppfører seg riktig |
| 2 | B og hendelsesgrunnlag fra D | Ingen dobbeltbruk av materialer, umulig bold-handling, feil gjenlån eller beseiret vakt som går |
| 3 | Resten av C | Samme tydelige spill i portrett/landskap, synlige koblinger, riktige navn og én forståelig introduksjon |
| 4 | D + første sammenhengende del av E/F | En kreativ flerleddet plan virker på tvers av to rom og endrer en NPCs senere reaksjon |
| 5 | G, med H som kontrollport | Fire mer forskjellige rom og én god sidegren, dokumentert gjennomspilling og begrenset testinvitasjon |

Størrelsene angir relativt omfang, ikke tidsløfter. Publiser små ferdigkontrollerte pakker; ikke vent på en samlet omskriving. Dokumenter hvilke forbedringer gjelder gamle reiser, og hvilke krever en ny regelversjon. Tilby ny øving uten å erstatte hovedekspedisjonen.

## Scenarier som må følge hver relevant publisering

1. **Samtale:** Tilly gir to råd → «det andre» → «hvorfor?» → inspeksjon → «gjør det». Riktig referanse og bare tilsiktede turer.
2. **Materialer:** Tau til bjelle → forsøk å binde Gary med samme tau → frigjør materialet → bind → løsne. Visning og regler er enige.
3. **Delvis handling:** Ta verktøy → gå til Milo → forsøk frigjøring → senere steg. Ved feil beholdes bare det som faktisk ble utført.
4. **Sosialt:** Kevin-lån → retur → nytt lån → flukt. Avtale, eierskap, tillit og slutt er enige.
5. **Kamp:** Beseiret/overgitt/bundet vakt → lyd → samtale → ferdsel. Tilstander gir konsistente reaksjoner.
6. **Rapport:** Observerbar handling → rapport underveis → steng før/etter levering → Echo. Bare leverte fakta gir mottiltak.
7. **Stemme:** Send → inspiser mens Tilly tenker → handling og parallell lyd → lydfeil → hør igjen. Nøyaktig én verdensendring.
8. **Mobil:** 320/390 stående, 844/932 liggende, større tekst, tastatur og rotering midt i utkast. Viktige kontroller er synlige.
9. **Lagring:** Gamle v1–v3-fixtures, eksisterende v4, ny versjon, korrupt data, lange journaler og alle kapasitetsgrenser. Ingen ugyldig save overskriver en gyldig.
10. **Spillforståelse:** Minst fem førstegangstestere forsøker egne ideer uten muntlig hjelp. Registrer hvor de stopper og hva de tror skjedde. Målet er at minst fire kan forklare første utfall og velge neste handling; et lite utvalg er veiledende, ikke statistisk bevis.

## Sluttstatus for den avgrensede gjennomgangen

**29. september: de tre avgrensede videre forløpene er ferdig kontrollert.** Seneste publiserte spillendring er fortsatt pakke 33, `a70f583`. Gjennomgangen utvides ikke til nye oppgaver. Spillet, forespørslene, dialogen og regresjonstestene er på engelsk.

1. **Ferdig – avtaler og ombestemmelse:** Returnert hammer → nytt nøkkellån → bare nøkkelen endres til gave. Eiere, løfter, forsyningsnisje, retur og reload er kontrollert. Motstridende nøkkelbeskrivelse er rettet og publisert i pakke 33.
2. **Ferdig – gjenbruk og Milos hjelp:** Faktisk portstøtte → samme tau til bjelle → løsnet tau → Milo henter bjellen → stopp etter opphenting → reload → ny ordre og fysisk overlevering. Ingen dobbeltbruk eller skjult fullføring.
3. **Ferdig – Witness til Echo:** Skjermrapport stoppet før levering → kanal gjenåpnet → ny brannrapport faktisk levert → Echo kjenner bare brannen → Tilly forklarer og foreslår ny metode uten handling eller turkostnad.

**AI-prøvebudsjett: 6/6 primærforespørsler brukt**, fordelt 2 + 2 + 2. Ingen ekstra feilreparasjonskall, STT eller TTS. Behold Marin, modeller og kvoter. Ikke start nye betalte prøver uten et konkret kontrollbehov.

Automatisk oppfølging `living-dungeon-nattutvikling-til-08-35` er bekreftet **PAUSED** i appen etter ferdig dokumentasjons- og skjermbildekontroll. Ingen ny utviklingsoppgave er nødvendig for å fullføre denne avgrensede bestillingen.

**Gjenstår manuelt:** Fysisk iPhone med mikrofon, hørbar opplesning, tastatur, rotasjon, skjermlås og VoiceOver, samt fem førstegangstestere, er fortsatt **uutført**. Dette krever faktisk utstyr/mennesker og kan ikke erstattes av automatiske tester. Ingen invitasjoner er sendt. Tidligere historiske restpunkter skal ikke starte på nytt uten at senere ferdigmeldinger leses først.

## Neste konkrete oppgave – lengre ekspedisjon

Brukeren har etter sluttkontrollen påpekt at tre–fire rom er for kort når spillet er lært, og bedt om en plan for veien videre. Ny prioritering er dokumentert i [Living Dungeon – veien videre](LIVING_DUNGEON_VEIEN_VIDERE_2026-09-29.md). Dette er en ny innholdsutvidelse, ikke en gjenåpning av ferdigmeldte feilpakker.

Planen går fra dagens fem håndlagde rom til åtte, deretter elleve. Første leveranse gir Echo et kapittelvalg, to alternative nye rom og en felles heis med en fullverdig avslutning. Hver gren skal fungere alene. Gamle reiser og oppfylte/brutte løfter bevares; erfarne spillere får en eksplisitt, beskyttet fortsettelse.

**Første implementeringssteg:** frys representative v13-forløp, skill eksplisitte utganger og scenarioruter fra `ROOMS.length`, og bygg deretter Flooded Works som første del av det nye kapittelet. Det nye området publiseres først når begge grener og heisavslutningen er spillbare.

**Status:** Kun planlegging er utført for denne utvidelsen. Ingen runtime-kode eller produksjon er endret, ingen nye API-prøver er brukt, og eksisterende natt-automatisering forblir PAUSED. Det tidligere budsjettet på 6/6 tilhører den avsluttede kontrollen. Videre testbudsjett og akseptkrav står i den nye planen.
