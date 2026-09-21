# Living Dungeon — spillvalg, Rooks minner og rapportkjeden

Dato: 22. september 2026. Oppfølging av fase 3 i videreutviklingsplanen.

## Hva som er bygget

Spilleren starter nå med et eget valg i rommet: lys, distraksjon eller direkte redning. Lys og distraksjon lager en åpning, ikke en skjult komplett løsning. Spilleren kan legge til frigjøring av fangen, velge andre objekter eller beskrive en idé til Rook. Ingenting utføres før planen godkjennes.

Komplette eksempler er samlet under «Need an example? Compare complete plans». Redningene sammenlignes med faktisk beregnede turer, helse før/etter, Rooks energi før/etter, vitner og rapportlevering. Et avbrutt, dødelig eller ubetalelig forslag presenteres ikke som en fullført redning.

Vakter reagerer nå når de ser spilleren: de nærmer seg og slår når de står ved siden av. Tidligere krevde reaksjonen en alarm som vanlig gåing og frigjøring ikke utløste. Dermed kunne spilleren gå rett bort og frigjøre Milo uten kostnad, mens flere foreslåtte strategier var rene omveier.

## Konkret forskjell i et nytt Milo-rom

Fra utgangsposisjonen, med 40 helse og 16 energi:

| Fremgangsmåte | Turer | Helse etterpå | Energi etterpå | Hvem ser de viktige handlingene? |
|---|---:|---:|---:|---|
| Gå rett til Milo | 10 | 37 | 16 | Gary og Milo |
| Slukk lyset, frigjør Milo | 11 | 40 | 16 | Gary og Milo |
| Slukk lyset, distraher, skjul deg, frigjør Milo | 13 | 40 | 14 | Milo |

Alle tre frigjør Milo og skåner Gary. Den raskeste veien koster helse; mørket koster en ekstra tur; den skjulte åpningen bruker tid og energi for å vise mindre. Dette er kontrollert med fem frø og ved faktisk utførelse, ikke bare tekster i grensesnittet. Kostnadene beregnes på nytt når rommet eller posisjonen endres.

Første rom er fortsatt en introduksjon: ordinær rapportering starter senere i dagens kapittel. Vi fremstiller derfor ikke mindre synlighet her som en allerede oppnådd bossfordel. Kortere kapittel og tidligere rapportering hører til fase 4.

## Rook følger opp det du gjorde

- Oppfølgingen henter den faktiske frigjøringen fra hendelseshistorikken og oppgir om du brukte mørke, distraksjon eller direkte fremgangsmåte, og om vakten ble angrepet.
- Spilleren velger eksplisitt å huske redningen. Handlingssekvensen blir en lagret manøver; en ny formulering alene skaper ikke en evne.
- I neste rom kan Rook tilpasse denne redningen til nye personer og objekter. Spillerens eget manøvernavn beholdes.
- Spilleren kan endre grensen fra «frigjør uten å skade vakten» til «frigjør; tillat kamp hvis jeg velger det». Endringen lagres og brukes av neste plan. Den første grensen avviser angrep; den andre krever at fangen faktisk blir fri.
- En redning med lyn, sverd eller direkte fremgangsmåte blir ikke automatisk kalt «Quiet Mercy».
- Private minner og rettelser oppretter ikke fienderapporter.

## Fra handling til konsekvens

Når et fiendtlig vitne har sett noe, gir rommet en direkte inngang til sporet. «Traces» viser handlingen, det navngitte vitnet og hva som skjedde med rapporten:

- Sett, men ikke levert.
- Rapport underveis.
- Stoppet rapport eller stengt rapportvei.
- Rapport levert til fienden.
- Leverte rapporter som faktisk bidro til en tilpasning eller et bossforsvar i det nåværende rommet.

En levert rapport omtales som bevis, ikke som en automatisk garanti for et bestemt forsvar. Kilder til det nåværende forsvaret vises først. Rooks private undervisning inngår aldri i denne visningen.

## Visuelle følgefeil

Vaktens nye bevegelse gjorde to eksisterende svakheter tydelige. Figurer som deler en logisk celle vises nå forskjøvet innenfor samme celle, med separate navn og en tydelig velger ved inspeksjon. Dette flytter ikke personene i spillreglene. En høy, faststående romkolonne kan også rulle langt nok på lave laptopskjermer til at rapportknappen blir tilgjengelig.

## Lagrede ekspedisjoner

Reglene er versjonert som versjon 6 / `mind-beneath-5`. Versjon 5-motoren er bevart for historisk avspilling, sammen med eldre motorer.

Et gammelt spill beholder vaktreglene i rommet spilleren allerede er i. En godkjent plan kan derfor fullføres med samme konsekvenser som før oppgraderingen. Den nye reaksjonen gjelder fra neste rom. Oppgraderingspunktet lagres i journalformatet; gamle hendelser skrives ikke om. Planbindingen omfatter også hvilket rom de nye reglene starter i.

## Kontroller

- 417 enhets- og integrasjonskontroller bestått: komplette ekspedisjoner, planer, AI-kontrakt, rapportkilder, migrering og nye valg.
- Typekontroll og lint: bestått.
- 35 kombinasjoner av nettleser og scenario kontrollert med vellykket sluttresultat: 23 på PC, 6 på Android og 6 på liten iPhone. Hele ekspedisjonen gjennom Echo og videre er spilt på PC.
- Publisert på [delveworn.app/living-dungeon](https://delveworn.app/living-dungeon), kode `e52d43c`, deployment `dpl_CAMaogH95ZDYd7ddMNRe9bxMBnhv`. Status Ready og domenealias kontrollert.

Ekte AI-test i publisert tutorial: en 17-turers plan frigjorde Milo med 37 helse og 14 energi, nøyaktig som varslet. Dette var en gyldig, men ikke optimal plan; Rook valgte en ekstra tur via dekningen.

Bevis og kjørelogger: `audit/living-dungeon-2026-09-21/decisions/`.

## Videre arbeid

Dette er implementeringen av valgene og oppfølgingen i fase 3. Kvalitetsmålet «nye spillere kan forklare sitt eget valg og konsekvensen» må fortsatt undersøkes med spillere. Automatiserte tester kan ikke dokumentere det.

Neste hovedleveranse er fase 4: en sammenhengende ekspedisjon med omtrent seks rom, tidligere rapportering, ulike rommål og et Echo som tydelig svarer på tidligere valg. Det krever en egen versjonert scenariodefinisjon; seks rom skal ikke bare fjernes fra eksisterende lagringer.
