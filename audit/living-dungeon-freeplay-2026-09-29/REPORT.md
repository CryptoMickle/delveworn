# Frie ideer, riktige minner og samlet byttehandel – 29. september 2026

Pakke 23 i arbeidsplanen. Spillendring: `93e6a7c`. Publisert og kontrollert på [delveworn.app](https://delveworn.app/living-dungeon/adventure).

## Hva den ekte spilltesten avdekket

Fem sammenhengende forespørsler mot den tidligere offentlige utgaven avdekket tre konkrete brudd. Tilly ga et ferdig råd som en avklaring uten spørsmål; etter et mislykket avtaletilbud hevdet hun at spilleren hadde tatt nøkkelen uten å sikre samtykke; og ost-for-nøkkel ble delt slik at Gary fikk osten mens nøkkeloverleveringen alltid stoppet som ulovlig tyveri. Hele den syntetiske testreisen er lagret i `baseline.json`.

Forsøksminnet manglet forhandlingens tilbudte vilkår og om de faktisk ble godtatt. Disse opplysningene følger nå med, sammen med skillet mellom et gyldig forsøk som mislyktes og et senere steg som aldri kunne utføres. Tilly får ikke lenger bare «flytt nøkkel» som forklaring på en mislykket forhandling. Rådsmodus er presisert i både instrukser og svarskjema: et konkret råd er et gratis svar, selv om handlingen det foreslår er risikabel.

Nye AI-planer kontrolleres også med et tenkt vellykket kast før de sendes til klienten. En plan som likevel stopper på et fysisk eller sosialt krav går gjennom den eksisterende, begrensede reparasjonen. To mislykkede tolkninger utfører ingenting. Kontrollen endrer ikke historisk gjenavspilling og lover ikke at et gyldig risikabelt forsøk vil lykkes.

## Byttehandel

En ny `agreement`-handling med navn `trade` håndterer et faktisk bytte som én risikabel handling. Spilleren må bære den tilbudte gjenstanden og ha rett til å bytte den bort; motparten må holde og eie den andre. Tingene må være intakte og ledige. Hender og fysisk vei til overleveringen må være tilgjengelige. På suksess bytter begge tingene både innehaver og eier. På feil beholder begge sine ting, mens tid og reaksjoner går som før. Eventuell etterfølgende replikk følger den eksisterende tidsmodellen for samtaler.

Handel gir ingen automatisk tillatelse gjennom porten, vennskap eller nye løfter. En kjøpt nøkkel kan brukes til å frigjøre Milo, men Gary vokter fortsatt utgangen. Et bytte kan ikke bruke en lånt eller lovet gjenstand som spillerens betaling. Tidligere oppfylte løfter beholdes, og et kjøp fra långiveren avslutter bare vedkommendes aktive tilbakeleveringskrav for nettopp den mottatte tingen. Andre løfter og tidligere brudd står ved lag.

Begge overleveringene vises i rommet. Inspeksjon, faktajournal, Tilly og avslutningen skiller mellom kjøpt gjenstand, gave og lån. Et nytt bytte eller en senere gave bruker den aktuelle eieren.

## Lagring og avgrensning

Ingen lagringsnøkler, scenarioer eller historiske motorregler er endret. Den nye avtaletypen var tidligere ugyldig og kan derfor ikke endre et tidligere gyldig hendelsesforløp. En egen fixture fra den faktiske gamle feilen gjenspilles til identisk verdenshash, med osten hos Gary og nøkkelen fortsatt hos ham. Den historien omskrives ikke til en vellykket handel. Eksisterende v1–v13-regresjonskontroller inngår i testsuiten.

Den syntetiske reisen bruker kontrollert mislykket kast for feildelen og vellykkede kast for resten. Dette dokumenterer oppfølging og mekaniske utfall, ikke naturlig seiersrate eller forståelse hos førstegangsspillere. Det er ingen endring i modell, Marin, lydavspilling, kvoter eller betaling. Ingen rå stemmeopptak eller brukerens produksjonslagring brukes. Fysisk iPhone, VoiceOver og akustisk kontroll av taleoppstart gjenstår.

## Kontrollgrunnlag

Testmålet er forståelig og faktisk gjennomført spillatferd fremfor bare gyldig JSON. Både maskinelle kontroller og manuell lesing av replikkene mot spilljournalen brukes, i tråd med [OpenAIs veiledning om oppgavespesifikke evalueringer](https://developers.openai.com/api/docs/guides/evaluation-best-practices).

Hele `npm test` består med **964 tester** (`unit.log`). Nye kontroller dekker samlet og avslått handel, eierskap i begge retninger, fysisk avstand, bindende lån, opptatte materialer, bytte tilbake, senere gave, historisk lagring, komprimering, forhandlingsminne og begrenset AI-reparasjon. TypeScript og ESLint består. Lokalt produksjonsbygg og kandidatbygg består.

Åtte eksisterende nettleserkontroller av fortsettelse, rettelser og Kevin består i Chromium og iPhone-WebKit. Den nye testen består også i desktop-Chromium, Android-Chromium og iPhone-WebKit: avslag → gratis råd → vellykket bytte → korrekt journal → reload, med separate hoved- og øvingslagringer bevart. De første kjøringene hadde feil i testens 32-bits tilfeldighetsstub og en forventning om en eldre knapp; begge testfeilene ble rettet uten å endre spillet for å få dem gjennom. En senere bildekontroll måtte avgrenses til den åpne listen over viktige hendelser, fordi teksten også finnes i skjulte historikklister. Bilder er kontrollert visuelt. Nettleseremulering er ikke fysisk telefonkontroll.

Elleve ekte AI-forespørsler består i ett forløp fra Watch Room til Listening Archive (`live-candidate.json`, `live-candidate.log`). Tilly gir gratis råd; «Okay, do that» forsøker den foreslåtte avtalen; kast 99 avviser den; Tilly beskriver dette som en mislykket avtale uten å kalle det tyveri. En ny ost-for-nøkkel-idé blir en faktisk handel. «Free Milo with it» bruker riktig nøkkel, forhandler om ferdsel og åpner utgangen. Hos Kevin foreslås reparasjon eller klatring. Verktøy og lerret tas med, rampen repareres, og i arkivet følger «Do that» opp Tillys råd ved å bygge og plassere en skjerm med de faktiske materialene. Journalen viser at Witness så byggingen før skjermen kom på plass; sluttreplikken omtaler korrekt en rapport underveis som Echo ennå ikke har mottatt.

Alle de elleve svarene ble lest mot faktiske utfall, ikke bare strukturen. Ingen av dem trengte et ekstra modellkall til reparasjon. Dette er ett kontrollert forløp, ikke et bevis for alle formuleringer. Selve teksten som skal kunne leses opp er kontrollert; det er ikke tatt opp eller lyttet til et nytt TTS-lydklipp.

Etter promotering består åtte eksisterende nettleserscenarier og de to endelige handelsscenariene på det offentlige domenet, totalt **10 offentlige kontroller** (`public-initial.log`, `public-trade.log`). To separate ekte offentlige API-kall bekrefter gratis råd og riktig handel uten ekstra løfter eller porttillatelse (`live-public.json`). Totalt er det brukt fem diagnostiske kall før rettelsen, elleve kandidat-kall og to offentlige etterkontroller. Alle lagringer er syntetiske og isolerte.

## Tidsmålinger

`Server-Timing` viser samlet forespørsel, validert replay, tilgangssjekk, bygging av kontekst og hvert av maksimalt to modellkall. Headeren inneholder bare faste fasenavn og varigheter, ingen tekst eller identifikatorer. Kandidatens kommandolinje måler også Vercel-klientens oppstart; den veggtiden er ikke nettleserens ventetid. Et lite antall forespørsler er ikke grunnlag for pålitelig p95 eller kvoteendring.

Kandidatens 11 forespørsler, millisekunder:

| Fase | Min | Median | Maks |
| --- | ---: | ---: | ---: |
| Hele serverforespørselen | 3581 | 4169 | 9251 |
| Gjenavspilling av lagring | 2 | 303 | 738 |
| Tilgangssjekk | 23 | 26 | 84 |
| Bygging av kontekst | 8 | 28 | 132 |
| Første modellkall inkl. svar | 3093 | 3647 | 8144 |

Fasene summerer ikke til hele forespørselen; parsing og mekaniske kontroller bruker også tid. De to direkte offentlige etterkontrollene tok 3468 og 3614 ms fra kommandolinjen, hvorav serveren målte 3212 og 3250 ms. Dette er ikke mikrofon-til-første-lyd-målinger. Modellen står for mesteparten av ventetiden i dette lille utvalget.

## Publisering og neste steg

Før endringen: `dpl_HuBD99iGSVzfZd9LpzsVaAWSmwfC`. Kandidat: `dpl_Bo6VeBVesLXKh4PFqLbLVosz3Hkw`, `https://delveworn-auq0o2aaw-crypto-mickle.vercel.app`.

Kandidaten ble kontrollert Ready og deretter promotert. `production-final.log` bekrefter `dpl_Bo6VeBVesLXKh4PFqLbLVosz3Hkw` på delveworn.app etter publisering. Testendringene etter spillcommitten justerer bare tilfeldighetsstub og lokalisering av skrivefelt/journal i testene.

Neste arbeid bør følge faktiske nye funn fra det sammenhengende forløpet, samt korte førstegangsforløp med andre løsninger enn nøkkelavtalen. Utvidelse til flere rom, varig håndholding og generell fysikk er egne senere leveranser. 10–20 minutters spilletid må fortsatt testes med mennesker.
