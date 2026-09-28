# Living Dungeon: presis gjenstandsplassering

Dato: 28. september 2026. Spillendringer: `a975b0f` og `95cc1c6`. Neste avgrensede leveranse fra E/F i arbeidsplanen.

## Hva spilleren får

- «Sett skjermen mellom meg og vitnet» og «legg klokken ved døren» bruker virkelige ankere i rommet. Motoren velger en tilgjengelig gulvposisjon; AI bestemmer ikke koordinater.
- Spilleren henter, bærer og setter ned gjenstanden langs kontrollerte baner. Det er én handling uten ekstra turbekreftelse. Vanlig gange er fortsatt gratis.
- En skjerm kan gi faktisk dekning. Etterpå ligger den på samme sted selv om spilleren går bort. Lyd fra en flyttet klokke har samme kildeposisjon i motoren og romvisningen; en fri vakt går innen rekkevidde langs en reell bane.
- Plassering vises i rommet, inspeksjon, gjenstandslisten og faktajournalen, også når gammel og ny posisjon er innenfor samme sone. Navn flyttes bort fra de nye rekvisittene uten å flytte figurenes føtter.
- En festet snor brukt som referanse peker på sitt virkelige festepunkt. Å ta over Milos hentemateriale avslutter oppgaven; å bruke det som stedsreferanse tar ikke over materialet.

## Grenser og bevaring

Kun den nye eksplisitte `place`-handlingen i gjeldende v9 oppretter `Thing.position`. Eldre `move`-hendelser, soner, verdensresultater og journalgrenser er bevart; en ny lagringsversjon ville ikke ha endret noen tidligere gyldig handling. Koordinatene gjenskapes ved validert gjenspilling, også fra komprimert journal, og aksepteres ikke fra AI eller en lagret verdensdump.

NPC-holdte ting må skaffes før de kan plasseres. Fast inventar kan ikke bæres; opptatte materialer og forbindelser må frigjøres først. Ingen duplisering av vann, eierskap, gaveavtaler, materialer eller byggeegenskaper. Flytting av ild beholder risiko. Mislykket risikabel plassering kan etterlate en faktisk hentet ting i hånden, uten å påstå at den ble satt ned.

Plassering innebærer foreløpig **ved** eller **mellom** eksisterende ankere. Rotasjon, stabling, vilkårlig skyving av møbler, koordinater diktert av AI og sammensatt bygg-og-bruk med referanse til et ennå ikke opprettet resultat er ikke med. Ved fullt/blokkert gulv forklares hindringen; handlingen blir ikke tolket som en annen plassering i skjul.

## Kontrollbevis

- `regression.log`: alle **283 eksisterende Journey-tester** bestått. Inkluderer historiske journaler, avtaler, materialer, kontakt, følging, rapportering og tale.
- Ny fil har **16 plasseringskontroller**: skjerming, bevegelse bort fra skjermen, gulv-til-gulv-bæring, samme sone med ulik posisjon, to sammenhengende rom og retur, henting/festing, ugyldige ankere, vann/eierskap, Milo, risikabel feil, bundet vakt og journalpakking. De seks eksisterende v9-fasitenes verdenshasher er identiske. `final-unit.log` inneholder 15 av de nye kontrollene og 14 materialkontroller; `anchor-unit.log` har den siste nye testen og én gjentatt feiltilstandstest. Totalt **299 forskjellige testtilfeller**; gjentakelser er ikke summert inn.
- TypeScript, ESLint og produksjonsbygg bestått (`types.log`, `lint.log`, `build.log`; separat `anchor-types.log`, `anchor-lint.log` og Vercel-bygg etter festepunktrettelsen).
- `browser.log`: **16 lokale nettleserkombinasjoner** bestått i Chromium og iPhone-WebKit. `final-browser.log`: seks berørte visningskontroller bestått på nytt etter navneetiketter og plasseringstekst. Ekte API-prøver kjøres offentlig, ikke som lokale mock-svar.
- Visuell kontroll av skrivebord og 320 px iPhone. Skjermen er synlig og inspiserbar på sitt faktiske punkt; navneskilt dekker ikke lenger den nye skjermen. Ingen horisontal overflyt.

## Offentlig kontroll og publisering

Publisert og bekreftet Ready: `https://delveworn-5g9krduel-crypto-mickle.vercel.app`, ID `dpl_J7TZodQZfp2pTgzwjKvK9BcVJQvv`, nå på **https://delveworn.app**. `final-production.log` bekrefter aliaset. Tidligere stabil versjon før denne pakken: `https://delveworn-5azvv8xgj-crypto-mickle.vercel.app` (`dpl_Cs8vpSC9TT8QtayUm4PdcKUNUxw5`).

Første offentlige runde (`public.log`): 25 bestått, 2 bevisst utelatte duplikater av ekte AI på desktop, 1 mislykket Marin-kall på iPhone-WebKit. Nettverksspor viser HTTP 503, `code:voice_timeout`, etter 20,28 sekunder før avspillingen begynte. Det var ingen lydpakker å måle hakk/pauser i denne forespørselen. Denne hendelsen er ikke skjult som en bestått prøve eller hevdet løst av plasseringsendringen.

Siste offentlige runde (`final-public.log`) på `95cc1c6`: **15 bestått, 1 bevisst utelatt desktop-duplikat**, ingen feil. Omfatter begge skjermstørrelsers plassering/lasting, ekte AI, talerekkefølge, bufferstart, avbrudd og ny avspilling, samt ekte Marin på begge plattformer. Nye Marin-forsøk besto på omtrent 10 sekunder inklusive hele nettleserprøven. Tidsavbruddet over er en registrert driftsbegrensning, ikke dokumentasjon på at alle framtidige talekall vil lykkes.

Samlet er **26 forskjellige offentlige kombinasjoner kontrollert med bestått resultat**, hvorav de 15 berørte plasserings-/talekombinasjonene er kontrollert på nytt på siste utgave. Overlapp er ikke telt dobbelt. `final-public/.../screen.json` og `bell.json` dokumenterer de siste ekte AI-svarene.

Ekte AI svarte med én sikker `place`-handling for hvert ønske: `between` med `player/witness` for skjermen, og `near` med `archive-door` for klokken. Begge ble faktisk utført og kontrollert i øvingen. Skjermingen ble bekreftet av motoren; klokken ble ikke ringt som en ekstra, ubedt handling. Det ble også kontrollert at eksisterende følge/vent fortsatt kan tolkes av ekte AI.

Nettleserøktene bruker egen øvingslagring og en kontrollmarkør i hovedlagringen. De bruker ikke brukerens nettleserprofil eller produksjonsekspedisjon. Ekte Marin-kontroller måler sammenhengende lydplanlegging, ikke hvordan det høres ut på en fysisk telefon. Fysisk iPhone/VoiceOver og ordinære brukertester gjenstår.

## Neste leveranse

Sammenhengende bygg-og-bruk: «bygg en skjerm og sett den mellom oss» skal kunne knytte neste steg til et faktisk, validert konstruksjonsresultat. Motoren må gi resultatet en referanse; AI skal ikke gjette en framtidig ID. Bevar gjennomførte steg ved senere avbrudd og vis/opples resultatene i riktig rekkefølge. Hovedarbeidsplanen er oppdatert med dette konkrete omfanget.
