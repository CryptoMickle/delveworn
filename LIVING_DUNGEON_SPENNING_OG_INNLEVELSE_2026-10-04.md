# Arbeidsplan for spenning og innlevelse i Living Dungeon

Dato: 4. oktober 2026. Status: anbefalt utviklingsplan, ikke implementerte eller publiserte endringer. Utgangspunktet er spillkode `c65c93a` og sluttkontrollen `6b50de5`. Den forrige tekniske planen er avsluttet; dette dokumentet beskriver en ny, avgrenset designrunde.

**Utvidet arbeidsplan:** [Hele reisen med elleve rom og tolv leveransepakker](LIVING_DUNGEON_HELHETLIG_ARBEIDSPLAN_2026-10-04.md) er nå den styrende planen for denne utviklingsrunden. Dette dokumentet beholdes som grunnlag for den første designhypotesen og åpningsprøven.

**Anbefaling: Gi den eksisterende reisen en personlig grunn til å fortsette, la personer reagere synlig på spillerens egne løsninger, og prøv dette i tre rom før resten av kampanjen endres.** Første hypotese er et løfte Milo har gitt Thud. Det kan gi redning, hjemlengsel, humor og et frivillig valg om å hjelpe noen som fortsatt sitter igjen. Effekten på faktisk spilleglede er ukjent til mennesker har prøvd det.

**Spillerens kreativitet skal forbli sentral.** Historien skal gi egne ideer betydning. Spilleren må kunne avvise våre forslag, finne en rask løsning, oppnå begge sider av et tilsynelatende dilemma eller velge en kort, tilfredsstillende avslutning.

## Hva vi vet og hva vi antar

Milo hjelper nå fysisk med reparasjoner, kan følge tett og kan vente eller reise hjem. Avtaler, materialbruk, rapporter og Thuds hjemreise har faktiske, lagrede følger. Echo har et synlig, endelig mottiltak etter en levert ildrapport. Disse funksjonene skal brukes videre, ikke bygges på nytt.

De fem simulerte spillerrollene avdekket reelle brudd i egne forsøk. Den sosiale rollen beskrev Kevins takk som en belønning, og Milo og Echo som svake ledd. Senere rettinger håndterte flere av disse problemene. De gamle vurderingene er derfor verken en prøve av den siste versjonen eller dokumentasjon på menneskelig kjedsomhet.

Koden gir fortsatt grunn til tre designhypoteser:

| Grunnlag i dagens spill | Hypotese som må prøves |
| --- | --- |
| Kevin introduseres gjennom sammenrast rampe og endelig materiallager. Flere møter handler om å få adgang videre. | Personenes egne behov kan gi mer motivasjon enn en rekke praktiske hinder. |
| Gary og Kevin har varslede trekk, men disse utløses først etter mislykket tyveri eller tvang. | Enkelte fredelige forløp kan mangle usikkerhet eller forandring. Det begrunner ikke automatisk mer fiendtlighet. |
| Kortutfallet prioriterer sluttfakta, mens usendte ideer kan fortsette etter avspilling. | En betydningsfull personlig reaksjon eller ny opplysning kan få for liten plass før neste handling. Dette er ikke en ny reprodusert feil. |

Målet er at spilleren får lyst til å undersøke eller forsøke noe av egen interesse. Flere turer, mer skade, lengre dialog og høyere gjennomføringsandel er ikke mål i seg selv.

## Den personlige hovedtråden

**Nytt fortellingsforslag:** Milo lovet Thud å finne en vei ut. Han ble tatt mens han undersøkte utgangene. Etter sin egen frigjøring vil han hjem, men vet at han ikke har holdt løftet. Kartet betyr noe fordi han forsøker å finne en brukbar vei for en annen person.

Disse nye fakta må vedtas og lagres som fast bakgrunn før implementering:

- Løftet tilhører Milo. Spilleren har ingen slik gjeld før de selv uttrykkelig inngår en avtale.
- Milo kjenner Thud og vet hvor han sist var holdt. Han vet ikke hvordan situasjonen har utviklet seg etterpå.
- Kevin kjenner Thud fra arbeidet med forsyninger, men har ingen automatisk kunnskap om nåværende forhold i pens.
- Arkivet har én datert oppføring med konkret opphav som omtaler Thud i Beast Pens. Den bekrefter opplysningene ved den siste registreringen, ikke en fjern sanntidstilstand.
- Witness forfalsker ikke dokumenter som et nytt, uvarslet bakgrunnspremiss. Ingen skjult konspirasjon trengs for den første prøven.

En mulig engelsk Milo-replikk etter at temaet naturlig kommer opp:

> “I told Thud I’d find a way out. Now that I have one, I keep thinking about going home.”

Replikken er et eksempel på tonen, ikke en passordsetning eller obligatorisk scene. Milo skal kunne innrømme frykten, spøke og bidra. Gjentatt bønn eller skyldpåføring vil gjøre ham slitsom og svekke valgfriheten.

Det første spørsmålet betales tilbake allerede i Archive: Hvem tenker Milo på, og hva finnes det faktisk belegg for? Den senere muligheten er konkret: skaffe en brukbar rute, vende tilbake og invitere Thud ut. Dagens heis og Heart kan allerede gi dette utfallet. Governor skal ikke få oppdiktet kontroll over heis eller kjøling.

## Første spillbare prøve

Prøven endrer Watch Room, Kevin og Archive. Den fortsetter inn i eksisterende Echo og senere rom ved spillerens eget valg. Tre rom er størrelsen på utviklingsprøven, ikke et nytt tak på spillets lengde.

| Situasjon | Det spilleren skal oppleve | Konkret arbeid og frihet |
| --- | --- | --- |
| Milo og Gary | Et umiddelbart, lesbart problem, en personlighet og anledning til å være oppfinnsom. | Behold inspektørbløffen som frivillig initiativ. Vis Milos lettelse etter den redningen spilleren faktisk gjennomfører. En brukt bløff kan få “That worked? I mean—yes. Of course. Keep walking.” Andre løsninger får en kort, passende reaksjon. Ingen ny bløffplikt eller bakgrunnsmonolog. |
| Kevin | Et roligere møte der det blir tydelig hvorfor noen bryr seg om arbeidet ditt. | Presenter hvordan den ødelagte rampen hindrer Kevin i å bruke lageret. Behold reparasjon, sikkerhetsline, omvei og andre mulige løsninger. Milo kan bidra når spilleren ber om det. La takk og eventuell faktisk gave knyttes til konkret arbeid og holdt avtale. Milos løfte kan komme opp én gang, eller når spilleren spør. |
| Archive | En opplysning som endrer hva spilleren vurderer å gjøre, samtidig som de må tenke på hvem som ser egne handlinger. | Gjør den daterte Thud-oppføringen tilgjengelig gjennom inspeksjon eller samtale, uten en bestemt replikk. Vis Witness utføre den registreringen motoren faktisk har gjort. Spilleren kan undersøke, forhandle, avlede, skjule en handling, stoppe en virkelig rapport eller gå videre. |
| Ved Echo | En forståelig grunn til å velge hjemreisen eller dypet. | Den fysiske forgreningen beholdes her. Et valg om Thud i Archive er en hensikt, ikke en teleportering eller ny utgang. Kort flukt er en fullverdig slutt. Videre reise kan være et eget ønske, ikke en ordre fra oppgaveteksten. |

Rutevalget skal aldri avhenge av at spilleren har sett alle replikkene i riktig rekkefølge. Hvis Milo venter eller har reist hjem, gjentar ikke en fjern Milo scenen. Dokumentet, senere møte med Thud og lokal samtale gir sine egne faktiske kilder. Hvis dokumentet blir ødelagt før det leses, blir opplysningen ikke magisk lagt til journalen.

## Gjør reaksjoner merkbare

Førstegangsreaksjoner bør være korte og knyttet til det som skjedde: en overraskende frigjøring, et holdt eller brutt løfte, hjelp Milo faktisk ga, eller et menneskes valg om å dra. Ingen generell tillitsmåler eller ny modellforespørsel per reaksjon.

Kortutfallet skal kunne vise den viktigste fysiske følgen og én relevant personreaksjon. Detaljene forblir tilgjengelige. Skade, tap og avbrudd må fortsatt prioriteres. Reaksjonen skal ikke erstatte informasjon spilleren trenger for å forstå risikoen.

Når en faktisk ny opplysning eller et nytt tilbud gjør neste valg vesentlig annerledes, kan usendte ideer settes på vent med en kort forklaring. Spilleren kan fortsette køen eller skrive noe annet. Dette er ikke en godkjenningsboks for vanlige turkostnader. Allerede utførte delhandlinger spoles ikke tilbake, og vanlig småprat stopper ikke køen.

Bruk avstand, blikkretning og eksisterende bevegelse til å vise hvem som gjør hva. Lyd kan understreke et faktisk knepp i låsen, et treff eller en leveranse. Alt må fortsatt være forståelig uten lyd. Tilly beholder dagens Marin-stemme og avbruddsmuligheter; viktige replikker skal ikke komme først når neste situasjon allerede er i gang.

LD03 har allerede redusert rutineavspillingen. Før mer komprimering må vi se hvor folk faktisk mister tålmodigheten. Behold 2×, Done og redusert bevegelse. En lovende handling skal ikke få mer obligatorisk venting bare for å virke dramatisk.

## Én mulig scene med aktivt motspill

**Betinget andre prøve:** Hvis Archive oppleves som passivt etter den personlige omarbeidingen, prøv ett varslet trekk hos Witness. Dette skal undersøkes separat, ikke skjules i en stor pakke av samtidige endringer.

Forslag: Når en aktiv, ikke-samarbeidende Witness faktisk ser spilleren stenge rapportkanalen, reagerer vedkommende og varsler en undersøkelse av luken. Etter spillerens neste hele utførte forsøk kan Witness gå bort og forsøke å åpne den. Bevegelse, rekkevidde, hindringer, binding og distraksjon gjelder fullt ut.

Spilleren kan overtale, holde eller blokkere luken, avlede, ødelegge kanalen, forlate rommet eller velge en annen idé. Observasjon og kontroll av luken kan gi en åpning et annet sted; personen kan ikke samtidig stå og vokte en fjern dør. Hvilke muligheter flyttingen gir, må defineres og vises før scenen bygges.

Grenser som er nødvendige for at dette skal føles rettferdig:

- Den vellykkede stengingen beholder sin virkning. Allerede stoppede rapporter gjenoppstår aldri ved åpning.
- Witness får ikke kunnskap om en stenging de ikke kunne se. En vennlig, beseiret, bundet eller opptatt person får ingen ekstra evne.
- Trekket varsles én gang. Spilleren får neste hele forespørsel som reell mulighet til å svare; køen pauser ved varselet.
- Tenking, lesing, inspeksjon, fri gange, AI-venting og nettfeil driver ikke et slikt trekk fremover.
- Trekket kan bare gjennomføres når den faktiske luken kan nås og åpnes. Ingen evig gjenåpningssløyfe eller ekstra kampangrep.

Dette krever en ny uttrykkelig regelvariant. Historiske stenginger skal fortsatt ha sine gamle følger. Forkast forsøket dersom det hovedsakelig gjør at gode løsninger oppleves som annullert.

## La resten av reisen variere i formål

Følgende er retningen etter en vellykket liten prøve. Hver romgruppe får høyst én konkret omarbeiding begrunnet i observasjon. Eksisterende mekanikker og fullverdige korte avslutninger beholdes.

| Del av reisen | Ønsket opplevelse | Hva en videre leveranse må tilføre |
| --- | --- | --- |
| Watch Room | Redning, humor og et første eget påfunn. | Rask personlig tilknytning og tydelig reaksjon på spillerens metode. |
| Kevin og valgfri alcove | Pusterom, samarbeid og forberedelse. | Et personlig behov og meningsfull nytte av det spilleren velger å lage eller ta med. Unngå obligatorisk materialopprydding. |
| Archive | Oppdagelse og kontroll over informasjon. | Opplysningen om Thud og synlig lokal registrering. Eventuelt den separat prøvde Witness-scenen. |
| Echo | Oppgjør med egne tidligere handlinger. | Bruk faktisk levert kunnskap, betaling og fysisk beredskap. En kreativ fredelig løsning kan være rask og vellykket. Ingen kunstig bossmotstand bare for å forlenge spillet. |
| Works eller Pens | To ulike grunner til å gå videre. | Works gir praktisk eksperimentering og synlig virkning på heisen. Pens gir møtet med den personen man har hørt om. Begge grener forblir brukbare uten at den andre er besøkt. |
| Lift | En oppnådd mulighet og et bevisst stoppunkt. | Gjør det klart hva som virker, hvem som kan dra, og hvorfor spilleren eventuelt vil fortsette. |
| Foundry eller Office | Skape en løsning eller forhandle om myndighet. | La tidligere materialvalg, avtaler og egne mål endre løsningen. Nye oppgaver må ikke bli obligatoriske bompenger. |
| Heart og hjemreisen | Gjøre noe man nå bryr seg om, og se følgen. | Vis den valgte veien ut og personene som faktisk kom hjem. En kort gjenkjennelig scene skal komme før den lange oppsummeringen. |

Den følelsesmessige belønningen kan være at Thud selv velger utgangen spilleren åpnet, eller at Milo endelig slipper å late som han hadde kontroll. Den må følge de faktiske personene og handlingene. Hvis Thud fortsatt er igjen, skal avslutningen si det nøkternt. Ikke tildel spilleren et moralsk nederlag fordi de valgte en annen reise.

## Bevar friheten som gjør AI relevant

AI skal forstå hensikt, håndtere egne formuleringer og la personer svare i sin egen stemme. Den skal ikke velge en obligatorisk dramaturgisk løsning, skrive om bakgrunnsfakta eller opprette verdensendringer med dialog alene.

For hvert endret hinder må utviklingsprøven dekke samtale, en fysisk/materialbasert idé og en annen mulig omgåelse. Dette er dekning av frihet, ikke tre knapper spilleren må velge mellom. Minst én tester skal få prøve noe utvikleren ikke foreslo.

Når en rimelig idé stopper, skill mellom feiltolkning, en faktisk manglende verdensmulighet og en tydelig fysisk begrensning. En regelutvidelse skal beskrive en gjenbrukbar egenskap eller handling. Ikke legg inn en ny fasitsetning for hvert eksempel.

Et smart forsøk som sparer materialer, beskytter begge personene eller hopper over vår planlagte scene, kan være det beste øyeblikket i spillet. Vi skal ikke kompensere med en ny skjult straff eller kreve et annet offer. Å kunne løse noe lett etter en god idé er en belønning.

## Leveranserekkefølge og avgrensning

| Steg | Konkret leveranse | Krav for å gå videre |
| --- | --- | --- |
| 1 | Fastsett de få nye Milo–Thud-faktaene, lag korte scenemanus og en tabell for tilstede, ventende, hjemme og ukjent informasjon. Forbered prøve av dagens variant. | Ingen scene krever en bestemt løsning eller hevder noe en person ikke vet. To motsatte, fullverdige sluttvalg er beskrevet. |
| 2 | Bygg én separat prøvevariant for de tre første rommene, med personlig presentasjon, den konkrete arkivoppføringen og faktiske reaksjoner. | Frie løsninger, kort flukt, fraværende Milo og gjenlasting virker. Ingen endring av gamle lagringer. Ikke bygg Witness-agendaen samtidig. |
| 3 | Prøv dagens variant og den nye varianten med forskjellige mennesker. Gjør høyst én avgrenset omarbeiding av det tydeligste problemet. | Spilleren forstår følgene og viser en egen grunn til neste valg eller til en tilfredsstillende avslutning. |
| 4 | Dersom observasjonene tilsier det, prøv Witness-trekket og presis pause av usendt kø ved nye beslutninger. | Mer interessant motspill uten tap av forståelse, frihet eller urimelig venting. Forkast det hvis det bare blir mas. |
| 5 | Tilpass den eksisterende veien fra Echo til avslutning rundt det som fungerte. Lever romgruppevis. | Tidlige opplysninger får en konkret betydning. Begge veier og korte avslutninger fungerer; ingen nyttig del bygges om bare for likhetens skyld. |
| 6 | Fullfør målrettet grafikk, lyd og fysisk mobil-/talekontroll, og publiser det som faktisk bestod. | Person, gjenstand, replikk og utfall stemmer. Den endelige menneskeprøven bruker samme versjon som publiseres. |

Manus og teknisk prototype kan forberedes mens menneskeprøven organiseres. Bred utrulling og en omarbeiding av resten av kampanjen skal vente på observasjonene. Dette er en avgrenset plan, ikke en ny liste med tjue tekniske pakker.

Første konkrete utviklingsleveranse er steg 1–2. Den skal ikke omfatte nye rom, generell NPC-planlegger, ny kampmotor, XP, ny stemmeleverandør, ombygget grid eller en motor for å angre allerede utførte delhandlinger. Nye illustrasjoner begrenses til det de endrede scenene faktisk viser og skal passe eksisterende malt Delveworn-stil.

## Hvordan vi avgjør om det ble bedre

Begynn med tre nye spillere på dagens variant og tre andre på den første prototypen. La én eller to erfarne spillere forsøke omveier og raske løsninger. Dette er et lite kvalitativt utvalg for å finne hendelser og mønstre; det gir ikke sikre prosenter eller markedskonklusjoner.

Gi nøytral instruksjon: “Play however you like. You can stop whenever you want.” Ikke be dem redde Thud, nå et bestemt rom eller fortsette for vår skyld. La førstespillet være uavbrutt der det er mulig; spør etterpå med utgangspunkt i hva de faktisk gjorde.

Registrer build, egne ideer, forventet og faktisk følge, hjelp de ba om, ventetid og hvor de selv ville fortsette eller stoppe. Unngå å tolke et praktisk avbrudd som kjedsomhet. Ved opptak brukes uttrykkelig samtykke; ikke legg rå stemme eller private lagringer i generell analyse.

Spør konkret: “What were you trying to achieve?”, “What changed because of your idea?” og “What made you choose that?” En person som foretrekker kort flukt, kan ha fått en sterkere opplevelse enn en som følger et oppdrag av plikt.

| Beslutning | Hva vi ser etter |
| --- | --- |
| Behold og utvid | Uavhengige spillere forsøker forskjellige egne ideer, kan knytte et valg til en synlig følge, og viser en egen grunn til å fortsette eller et tilfredsstillende stoppunkt. De kan beskrive minst én person som noe mer enn et hinder. |
| Endre ett øyeblikk | Samme konkrete problem gjentar seg: manglende hensikt, en frivillig hjelp oppfattes som plikt, jakt på fasitsetning, eller viktig respons blir oversett. Rett det observerte øyeblikket. |
| Forkast hypotesen | Spillerne forstår situasjonen, men viser fortsatt liten interesse etter én avgrenset omarbeiding. Ikke legg på flere rom, forklaringer og mekanikker for å redde akkurat dette grepet. |

Andelen som redder Thud, total spilletid, høflig ros, antall gjennomførte oppgaver og AI-rollers vurderinger er ikke selvstendige mål på engasjement. Simulerte spillere brukes videre til å finne logiske brudd og teste uventede ideer. Mennesker må avgjøre om opplevelsen faktisk fenger.

## Teknisk kvalitet under designarbeidet

Nye regler og fortellingsfakta får en eksplisitt variant og egne lagrede hendelser. Ingen gamle løfter, rapporter eller redninger får nye følger ved gjenlasting. Gamle og nye reiser kan beholdes side om side.

Bevar dagens modeller, Marin-oppsett og kvoter. Nye virkelige AI-prøver får et konkret kontrollbehov og et avgrenset budsjett; tidligere lukkede budsjetter gjenbrukes ikke automatisk. Rolletester og enhetstester kan ikke erstatte menneskeprøven eller fysisk iPhone, mikrofon, hørbar tale og VoiceOver.

Kontrollene skal beskytte det endrede forløpet: personenes kunnskap, tilbud mot samtykke, faktisk handling før reaksjon, stans av usendt kø, gjenbesøk uten gjentatt scene, fraværende personer og gamle lagringer. Visuell kontroll skal også bekrefte at det viktige faktisk blir sett på mobil. Antall beståtte tester skal ikke brukes som ferdigkriterium for spilleglede.

## Grunnlag

- [Forrige arbeidsplan og faktisk sluttstatus](LIVING_DUNGEON_ARBEIDSPLAN_2026-10-03.md).
- [Tre simulerte roller i åpningen](audit/living-dungeon-player-roles-2026-10-03/RESULTAT.md) og [to fortsettelser til Echo](audit/living-dungeon-social-2026-10-03/RESULTAT.md). Historiske feil her er overstyrt av senere ferdigmeldinger.
- [Siste publiserte leveranse](audit/living-dungeon-plan-closeout-2026-10-03/RESULTAT.md) og [eksakt utgivelse](audit/living-dungeon-plan-closeout-2026-10-03/release.json).
- Gjeldende kilde for åpning, motiver, agendaer og hjemreise: [opening-story.ts](frontend/app/living-dungeon/journey/opening-story.ts), [opening-rules.ts](frontend/app/living-dungeon/journey/opening-rules.ts), [npc-motives.ts](frontend/app/living-dungeon/journey/npc-motives.ts), [heart-personal.ts](frontend/app/living-dungeon/journey/heart-personal.ts).
- Presentasjonen som skal vurderes i spillprøven: [outcome-summary.ts](frontend/app/living-dungeon/journey/outcome-summary.ts), [room-events.ts](frontend/app/living-dungeon/journey/room-events.ts) og [client.tsx](frontend/app/living-dungeon/journey/client.tsx).
