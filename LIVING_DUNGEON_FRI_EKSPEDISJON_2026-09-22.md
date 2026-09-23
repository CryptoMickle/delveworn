# Living Dungeon: fri ekspedisjon

Autorisert av brukeren: bygg videre på frispillet som fundament for neste hovedversjon. Behold gamle ekspedisjoner og lagringer.

## Leveranse

Fire sammenhengende rom: Garys vaktrom, Kevins lager, vitnearkivet og Echo. Gjenstander, konstruksjoner, gjenværende vann, avtaler og faktiske minner følger med. Rommene husker hva spilleren la igjen og kan besøkes på nytt. Bare medbrakte ting er tilgjengelige i neste rom.

Garys nøkkel skal tilbake før man forlater vaktrommet når det er lovet. Løfter om ingen nye branner eller ingen binding av Gary varer gjennom ekspedisjonen. Vitnet rapporterer observerte hendelser gjennom en fungerende kanal, med synlig forsinkelse. Echo tilpasser forsvaret etter rapporter som faktisk er levert.

Ny hovedinngang på /living-dungeon. Opprinnelig ekspedisjon blir tilgjengelig på /living-dungeon/classic med identisk lagring. Seksromsversjonen, tidligere tutorial og frispillrommet beholdes. Ny læringsmodus bruker en separat lagring og lærer inspeksjon, egen idé, forhåndsvisning, forsøk og reise uten å kreve én bestemt løsning.

## Kontrollkrav

Ingen endringer i frosne motorer. Ingen teleporterende gjenstander, ressursduplisering eller handlinger mot ting i andre rom. Eksakte forhåndsvisninger inkluderer automatiske følger. Reiser må godkjennes, koster tid og avbryter gamle forslag. Full journal skal kunne spilles av identisk. Korrupte lagringer og endringer fra en annen fane må ikke overskrives. Ekte AI testes bare i isolerte verdener. PC/mobil, full gjennomspilling og gamle ekspedisjonsinnganger kontrolleres før publisering.

## Status

Publisert på https://delveworn.app/living-dungeon: fire sammenhengende rom, reiser begge veier, medbrakte materialer, vedvarende løfter, faktiske rapporter og Echos reaksjon, ny læringsmodus, nye innganger og portretter. 515 enhetstester og 50 nettleserkontroller bestått. Feil med AI som gjentok allerede inngåtte løfter ble funnet i ekte testing og rettet. Ni ekte AI-forsøk og fire godkjente reiser gjennom alle rom er kontrollert. En ekstra isolert AI-samtale samt hovedside og læringsmodus er bekreftet på offentlig domene. Sluttløftenes registreringstidspunkt er også rettet og kontrollert ved eksakt gjenavspilling.

Kontrolljournal: [VERIFICATION.md](audit/living-dungeon-2026-09-22/journey/VERIFICATION.md).


## Neste prioritering

Utvid friheten med flere konkrete kombinasjoner av gjenstander og tydelige NPC-motiver. Behold kravet om faktiske følger: en ny mekanisme skal vises i verden, kunne kontrolleres før godkjenning og huskes i senere rom. Fortsett å redusere mobilskrolling og gjøre sammenhengen mellom medbrakte ting, ideer og konsekvenser tydelig. Ingen endring av utgitte motorers gamle lagringsregler; bruk ny versjon ved regelendringer.

Brukeren har nå bedt om en konkret plan for mindre skrolling på iPhone. [Mobilplanen](LIVING_DUNGEON_MOBILPLAN_2026-09-22.md) prioriterer rom på startskjermen, direkte tilgang til Rook og ett panel om gangen for handling, inspeksjon og ting. Etter brukerens forslag inngår også en enkel diktasjonsknapp med redigerbart tekstutkast, slik at tastaturet kan holdes lukket mens spilleren forteller ideen. Planen er ikke implementert.

## Større romvisning — publisert 22. september

Rommet får hovedplassen på PC, med et smalere handlingspanel. På mindre skjermer plasseres rommet over kontrollene; på telefon bruker det hele bredden og får større figurer. Tidligere tutorial og romforhåndsvisning er også utvidet. En breddefeil før valg av figur ble oppdaget ved kontroll på offentlig domene og rettet. Spilleregler og lagringer er uendret.

14 nettleserkontroller samt to oppfølgingsrunder på PC og iPhone bestått; produksjonsbygg og visuell kontroll på delveworn.app fullført. [Kontrolljournal](audit/living-dungeon-2026-09-22/room-size/VERIFICATION.md).

## Faktiske replikker fra Gary — publisert 22. september

En regiinstruks («State his terms for Milo’s release») ble vist som Garys replikk. AI-instruksjonen og feltbeskrivelsen krever nå faktisk tale. Tydelige regiinstrukser utløser ett avgrenset omskrivingsforsøk som bare kan endre NPC-ens ord; det kan ikke endre handlinger, risiko, spillerens ord eller avtaler. Samtaler merkes som samtaler, uten «It worked» som kan mistolkes som redning eller avtale. Gamle lagringer spilles av med samme regler.

18 enhetstester, 14 nettleserkontroller og fire ekte AI-samtaler bestått, inkludert en samtale etter den historiske feilreplikken og en kontroll på offentlig domene. [Kontrolljournal](audit/living-dungeon-2026-09-22/dialogue/VERIFICATION.md).

## Proporsjonale figurer og gjenstander — publisert 22. september

Gary er nå omtrent 62 prosent av spillerens høyde og Milo omtrent 58 prosent. Kevin og vitnene har menneskehøyde, Rook er en liten fe og Echo beholder størrelsen som boss. Vannmugger, klokker, ildsteder og andre gjenstander har egne størrelser. Tomrom rundt originalbildene påvirker ikke lenger målestokken. Samme størrelsesforhold gjelder på mobil, og figurenes føtter forblir på gulvet. Den større romvisningen er beholdt.

Endringen gjelder hovedekspedisjonen, læringsmodusen, tidligere frispill og delt grafikk for tutorial og tidligere ekspedisjoner. 32 nettleserkontroller på PC/iPhone, typekontroll, kodekontroll, produksjonsbygg og visuell kontroll på offentlig domene bestått. [Kontrolljournal](audit/living-dungeon-2026-09-22/proportions/VERIFICATION.md).

## Vannflaske med malt grafikk — publisert 22. september

Det enkle flate symbolet er erstattet med egen grafikk av en slitt metallflaske med patina, kork og lærrem. Materialet samsvarer med gjenstandens eksisterende egenskaper. Flasken beholder riktig størrelse i rommet og vises større når den undersøkes. Delt grafikk i hovedekspedisjon, læringsmodus og tidligere frispill. Seks nettleserkontroller, to oppfølgingskontroller av endelig grafikk, typekontroll og kodekontroll bestått. Produksjonsbygg og visuell kontroll på delveworn.app fullført. [Grafikk, prompt og kontroll](audit/living-dungeon-2026-09-22/water-jug/ASSET.md).

## Synlig arbeidsbenk — publisert 22. september

Workspace har fått en malt arbeidsbenk av tre med jernbeslag. Vannbeholdere og klokken plasseres på bordflaten med samme proporsjoner på PC og mobil. Gjenstandene tegnes separat og forsvinner fra benken når de tas med eller festes til noe annet. Rapportkanalen er flyttet visuelt til siden av benken. Delt løsning for hovedekspedisjon, læringsmodus og tidligere frispill; ingen nye spilleregler eller endringer i lagringer. Ti nettleserkontroller, typekontroll, kodekontroll, produksjonsbygg og visuell kontroll lokalt og på delveworn.app bestått. [Grafikk, prompt og kontroll](audit/living-dungeon-2026-09-22/workspace/VERIFICATION.md).


## Veggmontert fakkel med slukket variant — publisert 22. september

Wall torch bruker nå egen malt grafikk med jernholder på steinveggen. Tent og slukket variant har samme form og plassering; slukket fakkel viser et forkullet hode uten flamme. Inspeksjonen viser riktig variant i større format og oppgir «Back wall» som sted. Delt løsning for fire rom, læringsmodus og tidligere frispill. Ti nettleserkontroller på PC/iPhone, typekontroll, kodekontroll, produksjonsbygg og visuell kontroll på delveworn.app bestått. Slukket grafikk er også kontrollert etter omlasting. [Grafikk, prompter og kontroll](audit/living-dungeon-2026-09-22/wall-torch/VERIFICATION.md).


## Arbeidsbenken integrert i rommet — publisert 22. september

Benken stod over forkanten/trappen i bakgrunnsbildet. Den er flyttet inn på gulvet, gjort litt mindre og har skygge under beina samt lys som følger rommet. Benken ligger foran bakre figurer og bak figurene ved inngangen. Navn og status er flyttet over hodene så møblet ikke skjuler dem. Gjenstander beholder størrelsen og plasseringen på bordflaten; workspace-teksten følger benken. Ti nettleserkontroller og fire oppfølgingskontroller på PC/iPhone bestått, sammen med typekontroll, kodekontroll, produksjonsbygg og visuell kontroll på delveworn.app. [Kontrolljournal](audit/living-dungeon-2026-09-22/workspace-placement/VERIFICATION.md).


## Bakgrunnsfakler fjernet fra Kevins rom — publisert 22. september

De to grønne veggfaklene og de to ildstedene ved trappen var malt inn i bakgrunnen og kunne ikke brukes eller slukkes. De er fjernet sammen med lysskjæret, og erstattet av sammenhengende steinverk. Bare den faktiske, interaktive fakkelen vises i rommet. Egen Living Dungeon-bakgrunn bevarer originalgrafikken som brukes andre steder. Full gjennomspilling på PC/iPhone, visuell romkontroll, kodekontroll og produksjonsbygg bestått; nytt bilde kontrollert på offentlig domene. [Grafikk, prompt og kontroll](audit/living-dungeon-2026-09-22/kevin-background/VERIFICATION.md).


## Plassering av interaktive ting — publisert 22. september

Gjennomgang av alle fire hovedrom og den delte læringsmodusen. Figurer får egne plasser når de samles, utgangen er flyttet klar av forkanten, rapportkanalen er skilt fra utgangen og støtteplanken følger selve porten. Flyttede flasker, klokken og konstruksjoner plasseres i riktig område og unngår andre ting. Festede materialer tegnes ikke som løse gjenstander. Ild følger gjenstanden eller den som bærer den; lyd vises der den oppstod. En valgliste viser alle personer og gjenstander med plassering, også små, medbrakte og festede ting. Hvis gulvet blir for trangt, er de resterende tingene tilgjengelige i listen med en tydelig melding. Ingen endring av spilleregler eller lagringer.

36 sluttkontroller av plasseringer og 14 kontroller av ekspedisjonen på PC/iPhone bestått, sammen med typekontroll og kodekontroll. Ekstra kontroll av åpen/stoppet rapportkanal bestått. Grupper med alle figurer er kontrollert ved inngang, arbeidsbenk og utgang. Produksjonsbygg og visuell kontroll på delveworn.app bestått; vannflaske og Milo åpner riktig inspeksjon. [Kontrolljournal](audit/living-dungeon-2026-09-22/interactive-placement/VERIFICATION.md).

### Mobil og diktasjon publisert 22. september

Kompakt mobilvisning og diktasjon er nå aktivt i hovedekspedisjonen og læringsmodusen. Rommet, Rook, inspeksjon, ting, journal og reise bruker ett panel om gangen. Diktat blir et redigerbart utkast uten automatisk handling. Kilde `23c4cd6`; 70 unike nettlesertilfeller og 23 motor/dialog/lydtester kontrollert, samt ekte norsk/engelsk tale-til-tekst og offentlig WebKit-kontroll. Se mobilplanen og `audit/living-dungeon-2026-09-22/mobile-dictation/README.md`. Fysisk iPhone og overføring til den eldre tutorialen gjenstår som separat oppfølging.

### Luftigere romplassering

Etter iPhone-tilbakemelding er bord, utgang, rapportmonument og figurer fordelt over mer av rommet. Bordet står sentralt, portalen lenger bak, og figurene finner ledig gulv uten å bli tegnet gjennom bordet. Bord-/utgangstekst er plassert slik at den ikke treffer figurnavn. Alle fire rom er kontrollert på mobil og desktop. Bevis: `audit/living-dungeon-2026-09-22/room-spacing/`.

Romfordelingen er publisert på delveworn.app fra `8f179f1` og kontrollert på offentlig øvingsside i isolert WebKit.


### Feen heter Tilly

Etter brukerens navnevalg er den nåværende feen omdøpt til Tilly i hovedspillet, mobilpaneler, læringsmodus, tutorial, tidligere spillmoduser, forsidelenker og sidetekster. AI-instruksjoner bruker Tilly og kjenner igjen Rook som det tidligere navnet i gamle minner og spillerens ord. Diktasjonens navnehjelp er oppdatert. Samme grafikk og personlighet er beholdt.

Lagringsnøkler, versjoner, historiske scenarier og interne figur-ID-er er uendret. Eldre forfattertekst vises med Tilly gjennom presentasjonslaget; siterte spillernavn og selve lagringene skrives ikke om. Kontroller og publisering dokumenteres i `audit/living-dungeon-2026-09-22/tilly/README.md`.


### Tilly i bevegelse

Feen har fått rolig sveving, små sidebevegelser og lett rotasjon. Vingene beveger seg uavhengig av kropp og ansikt, med litt ulik rytme. Animasjonen bruker utsnitt av den eksisterende malte figuren; ingen nye bildefiler eller endringer i spillregler og lagringer. Felles figurvisning gir samme bevegelse i hovedrom, tutorial og eldre romvisninger. Enheter med redusert bevegelse viser en rolig, statisk fe. Kontrollbevis: `audit/living-dungeon-2026-09-22/tilly-motion/`.


### Fri gåing ved gulvtrykk

Trykk på ledig gulv flytter nå spilleren og Tilly til et konkret sted i rommet, langs en rute rundt arbeidsbenk, figurer og løse ting. Piltaster/WASD fungerer når gulvet har fokus. Trykk på personer og gjenstander beholder inspeksjon, og berøringsrulling skal ikke tolkes som gåing. Redusert bevegelse hopper direkte til målet.

Vanlig gåing er gratis utforskning: ingen AI-forespørsel, brukt tur, fremskritt i rapporter eller brann, automatisk frigjøring eller rombytte. Handlinger og reise følger eksisterende regler. Posisjonen og romområdet følger med i neste AI-forespørsel. Flytting avbryter eldre AI-svar og planer, mens utkastet beholdes. Tilly følger spilleren.

Eksisterende v1-lagringer beholdes og åpnes som før. Første gulvflytting bruker en v2-journal med egne gåoppføringer; flere bevegelser mellom handlinger samles til siste posisjon. Historiske posisjoner spilles av uten å valideres på nytt mot fremtidige endringer i romgrafikken. Brukerens egne lagringer er ikke åpnet i arbeidet. Alle kontroller bruker isolerte øvinger. Bevis: `audit/living-dungeon-2026-09-22/free-walking/`.

Gulvbevegelsen bruker nå Delveworns eksisterende `AvatarSprite`-gåanimasjon, med samme beinbevegelser og nord-/sørvendte figurer. Animasjonen er aktiv bare under bevegelsen og stopper ved ankomst eller avbrudd. Stilarket lastes også ved direkte åpning av Living Dungeon. Kontrollert på desktop og iPhone, inkludert redusert bevegelse. Bevis: `audit/living-dungeon-2026-09-22/player-walking-motion/`.

Retningen følger nå hvert strekk av den faktiske gåruten. Figuren vendes mot venstre/høyre og nord/sør med eksisterende Delveworn-regler; en akse uten bevegelse beholder siste retning. Bare spillerens grafikk speiles, ikke navn eller Tilly. Oppdateringen følger bevegelsesklokken ved svinger og pauser. Kontrollert med seks ruter på både desktop og iPhone, inkludert begge veier rundt bordet, vannrett/loddrett gange, ankomst og redusert bevegelse. Bevis: `audit/living-dungeon-2026-09-22/walking-direction/`.

### Hele gulvet og nye mål underveis

Gåområdet følger nå føttene innenfor de malte veggene (x 6–94 %, y 20–89 %) i stedet for den tidligere, trange boksen (x 10–91 %, y 35–87 %). Møbler, figurer og dører beholder hindringene sine. Helt bakerst brukes moderat perspektivskalering og navn under figuren, slik at grafikken forblir synlig.

Et nytt gulvtrykk eller en piltast under en vandring erstatter ruten fra den faktisk viste posisjonen. Den gamle bevegelsen og retningsoppdateringen avsluttes uten at gamle callbacks kan stoppe den nye ruten. Gjeldende størrelse beholdes ved rutebytte. Spilleren slipper gulvtrykk gjennom mens han går; andre objekter kan fortsatt inspiseres. Ugyldige nye mål avbryter ikke den pågående ruten. Bare siste mål lagres, uten ekstra turer eller AI-kall. Gamle lagringer bevares. Bevis: `audit/living-dungeon-2026-09-22/free-walking-retarget/`.

### Kamp som en del av det frie spillet

Tilly kan nå tolke angrep, avvæpning, forsvar og retrett. Kamp følger samme tur-/forhåndsvisningssystem som andre handlinger: ett kampgrep per tur, med mulige utfall og skade beregnet av spillmotoren. Et bomslag provoserer også målet. En fiende som fortsatt kan kjempe svarer på andre handlinger i kampen, inkludert mislykkede forsøk og samtaler. Distraksjoner, tau, overtalelse og medbrakte barrierer har fortsatt konkret verdi.

Spilleren har 24 helse og et utstyrt sverd. Et vanlig treff gjør 5 skade; et dristig treff gjør 7 med lavere sjanse. Forsvar reduserer neste motangrep med 4 og gir en åpning på neste tur. Avvæpning reduserer motstanderens skade til 1; retrett avslutter nærkampen uten å helbrede, åpne porten eller redde Milo automatisk. Gary, Kevin og Witness overgir seg ved lav helse; Echo kjemper videre. Kamp mot Witness kan gi en rapport som lærer Echo å møte angrep og avvæpning. Nederlag avslutter forsøket og beholder journalen frem til spilleren bekrefter en ny start.

Helse og kampstatus vises i rom og inspeksjon. Inspeksjon har en knapp for å vurdere angrep; under kamp finnes raske forhåndsvisninger for forsvar, avvæpning og retrett. Fri tekst til Tilly fungerer fortsatt. Dette er første versjon av turbasert kamp; egne slag-/våpenanimasjoner og helbredelse inngår ikke.

Kampdata oppstår først når en kamp begynner. Lagringsnøkler og eksisterende v1/v2-journaler er bevart; åtte gamle journaler gjennom alle fire rom er sammenlignet direkte med forrige publiserte motor og gir identisk tilstand. Alle kontroller bruker egne øvingsrunder. Kontrollbevis og publiseringsstatus: `audit/living-dungeon-2026-09-22/combat/README.md`.

Mobilkontrollen flyttet de fire kampvalgene øverst i Tilly-panelet, slik at de er synlige uten å rulle ned bak bunnmenyen. Ekte AI er kontrollert gjennom angrep → avvæpning → retrett i én øvingsjournal, samt et faktisk angrep via iPhone-visningen på delveworn.app.


### Konsekvenser vises i rommet — publisert 23. september

Replikker vises ved den som snakker, og faktiske overleveringer, konstruksjoner, vann, frigjøring, binding, skade, porter og rapporter får reaksjoner på riktig sted. Helse, bindinger, innpakkede objekter, porter og byggverk beholder den nye tilstanden etter visningen. Små materialer og konstruksjoner har gjenkjennelige former basert på egenskapene sine. Dette er visning av motorens faktiske resultat; et mislykket forsøk kan ikke vise et oppdiktet vellykket utfall.

På mobil lukkes handlingspanelet etter godkjenning, og rommet kommer frem. Ved stemmesamtale fortsetter Tilly å lese resultatet med et lite animert portrett. Visningen kan pauses og spilles om igjen uten nye turer eller lagringsendringer. Gamle lagringer og gangruter beholdes. Safari-kontroll fanget og rettet både feilrulling og små gjenstander som kunne stjele gulvtrykk under vandring.

Kontroll og publiseringsstatus: [romhandlinger](audit/living-dungeon-2026-09-23/room-actions/README.md).


### Original Witness-grafikk og levende figurer — publisert 23. september

Witness bruker nå Miss Morgue fra det originale monstergalleriet, med samme figur i rommet og nærbilde i inspeksjonen. Den gamle Last Witness-fangen beholder sin egen identitet. Hovedekspedisjonen og læringsmodusen har ulike bevegelser for spiller, Gary, Milo, Kevin, Witness og Echo: pust, vektskifte, forsiktig vridning og vaktsomme positurer. Bundne figurer beveger seg forsiktig på stedet, beseirede figurer ligger stille, og den som snakker får en egen reaksjon. Tau følger kroppen. Tilly beholder vingebevegelsene sine.

Bevegelsene skjer på figurens nåværende plass; de innfører ikke selvstyrt vandring, nye turer eller AI-kall. Trykkflater, navn og helse ligger rolig. Spillerens eksisterende gåanimasjon, retning og omdirigering er bevart. Redusert bevegelse respekteres. Witness får proporsjoner etter originalgrafikken, mens tidligere plassering og ganghindringer beholdes for gamle lagringer.

Kontroll og publiseringsstatus: [Witness og figurbevegelse](audit/living-dungeon-2026-09-23/character-motion/README.md).

### Stemmegjenoppretting og troverdige løfter om passasje — publisert 23. september

Taleopptak, opplesning og nye ideer har nå egne begrensede timekvoter, slik at lyddelen ikke bruker opp idékvoten. Feilmeldinger skiller en kort personlig pause fra full kapasitet. Et mislykket opptak kan sendes på nytt uten ny innspilling; det beholdes bare midlertidig i minnet og slettes når samtalen lukkes. Ingen automatiske forsøk. Stemmefeilen vises for seg, med tydelig kontrast på mobil; gammelt svar og tilhørende knapper ligger under «Previous reply».

AI-en får konkret informasjon om porten og vaktens samarbeidsvilje. Et vellykket forsøk på å bli sluppet gjennom skal foreslå faktiske endringer som åpner porten. En avgrenset kontroll fanger tydelige løfter om passasje som motsies av utfallet, og kan be om én korrigert replikk uten å snike inn nye handlinger. Gamle replikker og lagringer spilles fortsatt av som før; et tidligere løfte gir ikke tillatelse med tilbakevirkende kraft.

Kontrollert med 28 enhetstester, 42 ulike lokale nettlesersjekker, produksjonsbygg og 6 offentlige nettlesersjekker på desktop/iPhone WebKit. To ekte AI-forsøk i en syntetisk Witness-runde på tur 64 med mistanke 5/5 bekreftet forskjellen mellom informasjonsprat og faktisk åpning, samt korrekt mislykket utfall og gjenoppretting av journalen. Brukerens ekspedisjon er ikke brukt. Bevis og publiseringsadresse: [stemmegjenoppretting og passasje](audit/living-dungeon-2026-09-23/voice-recovery/README.md).

### Fysisk nærhet før samhandling — publisert 23. september

Spilleren går nå bort før en godkjent samtale, og enda nærmere ved overlevering og forespørsler om nærkontakt. Kevin gir ting når mottakeren er fremme; Milo kan også motta. Figurer går rundt arbeidsbenken, følger rutens retning og beholder sluttposisjonen. Et gulvtrykk kan omdirigere en automatisk tilnærming fra den synlige posisjonen.

Vakter går til lydkilder og tilbake, frigjøring skjer først etter tilnærming, og kamp, avvæpning, fakler, vann, porter, materialhenting, bygging og romreise har synlig bevegelse. Milo går ikke mens han fortsatt er bundet. Hver del av utfallet vises i riktig rekkefølge; avspillingen kan pauses, hoppes over og gjentas uten flere turer. Inspeksjon følger synlig plassering.

V1/V2-lagringer beholdes. Nye handlinger registrerer visuelle sluttposisjoner i V3, slik at videreutvikling av ruter ikke flytter figurer i gamle oppføringer. Dette endrer ikke historiske spillutfall. NPC-gange bruker eksisterende figurgrafikk med lett bevegelse; egne grep-/håndanimasjoner inngår ikke ennå.

81 enhetstester, 64 unike lokale nettlesertilfeller på desktop/iPhone WebKit, typekontroll, ESLint og produksjonsbygg bestått. Ekte AI med V3-journal kontrollert i en syntetisk Kevin-runde. Publisert fra `6ea8c14` og kontrollert med 12 offentlige samhandlingstilfeller. Bevis: [samhandling og nærhet](audit/living-dungeon-2026-09-23/interaction-staging/README.md).

### Send handlingen, se resultatet — publisert 23. september

Den aktive ekspedisjonen og læringsmodusen utfører nå et gyldig forslag direkte når spilleren sender handlingen. Den ekstra «Try it · 1 turn»-bekreftelsen er fjernet. «Try this» sender skrevet tekst; «Send to Tilly» sender tale. Tilly leser det faktiske utfallet og rommet reagerer, mens turtelleren øker. Direkte kampvalg og reise mellom rom følger samme flyt.

Vanlig diktasjon er fortsatt et redigerbart utkast. Avklaringer, ugyldige forslag og mislykkede API-forespørsler bruker ingen tur. Doble innsendinger og avbrutte eller utdaterte svar kan ikke gjenta handlingen. Eksisterende spillregler, lagringsversjoner og historikk er beholdt; vanlige risikable forsøk bruker fortsatt én tur også ved nederlag.

81 enhetstester, 114 lokale nettlesertilfeller på desktop/iPhone WebKit, typekontroll, ESLint og produksjonsbygg bestått. Kilde `c95da1c`. Publisering og offentlige kontrollbevis: [direkte handlinger](audit/living-dungeon-2026-09-23/immediate-actions/README.md).
