# Living Dungeon – verdensregler og historisk videreføring

23. september 2026. Kode `0c68cd9` + `81f5131`. Andre avgrensede pakke i arbeidsplanen: F03, F07, F08 og de konkrete feilene i F09.

## Hva spilleren får

- Et passende brekkverktøy kan faktisk frigjøre Milo uten nøkkelen. Bold-risiko beholdes gjennom validering, prognose og utførelse. Mislykket forsøk går videre som et faktisk utfall med tidsforbruk.
- Flytting av brennende materiale beholder risikoen, også etter et enklere steg i samme plan.
- Tau og klær som allerede er i bruk kan ikke samtidig brukes som andre materialer, forkledning, verktøy eller våpen. Automatisk materialvalg og uttrykkelig materialvalg følger samme regel. Et annet ledig materiale kan fortsatt brukes kreativt.
- Binding og forkledning har en konkret materiell årsak. Å løsne, fjerne eller ødelegge årsaken avslutter virkningen. Løsnet tau ligger ved festepunktet, ikke i den bundne personens inventar.
- Direkte bjelle og fjernbjelle følger samme NPC-regler: en levende fri vakt undersøker lyden, en bundet vakt hører uten å gå, en overgitt vakt forblir overgitt, og en beseiret vakt flyttes ikke eller beskrives som gående. Scene og AI får de samme relevante evnene.
- Gjenlån av Kevins verktøy aktiverer returkravet igjen. Tidligere returbonus reverseres til gjenstanden er tilbake. Garys nøkkellån følger samme prinsipp for returbonus. Fullførte generelle løfter blokkerer ikke nye; grensen gjelder aktive løfter.
- Sluttens løftetall og fortelling tar med Kevin/Witness/Echo-avtalene, ikke bare Garys opprinnelige avtaler.
- Inspeksjon forklarer både hva et materiale brukes til og hvilket materiale som holder en person eller ting på plass.

## Bevaring av reiser

- `tests/fixtures/journey-historical-worlds.json` ble tatt fra `583112c` før motorendringer. Ni ekte syntetiske journaler dekker v1–v3 og alle fem historiske feilforløp i v4, inkludert lån. SHA-256 av hele gjenopprettede verdener er uendret.
- v5 inneholder `legacyEntries`: gamle hendelser får v4-regler, hendelser etter skillet får v5. Arkivering beholder skillet. Gratis gange kan ikke komprimere bort siste hendelse fra den historiske delen.
- En aktiv v4-reise forberedes for videreføring i minnet ved innlasting. Først ved neste lagrede handling/gange skrives v5, med eksisterende vern mot annen fane og ugyldig save. Ingen restart eller omkast av fortiden.
- Ved skillet ryddes allerede selvmotsigende materialtilstander konservativt: første gyldige bruk beholdes; en duplisert bruk slippes. Forkledning uten klær avsluttes, og gjenlånte verktøy får tilbake returkravet. Konkret forklaring vises i journalen. Dette endrer gjeldende tilstand ved skillet, ikke utfallet av tidligere hendelser.
- Avsluttede v4-reiser og v1–v3 fortsetter som tidligere. Brukerens produksjonsjournal ble ikke åpnet, erstattet eller brukt som testdata.

## Kontroller

- **152/152** relevante tester for motor, AI, dialog, kamp, navigasjon, scene, stemme, journal og lagringsvern (`unit-final.log`).
- Ny matrise: nøkkel/brekkstang, safe/uncertain/bold, suksess/feil, flerleddet plan, eksplisitt/automatisk materialvalg, feste/løsne/brenne, fire vakttilstander × to lydmåter, lån/retur/gjenlån/flukt. De ni historiske verdenshashene består. Separat siste kjøring: **39/39** (`final-rules.log`).
- Lokal nettleserkontroll av ny mekanikk: **4/4** på desktop Chromium og iPhone WebKit. Videreføring av eldre mislykket redningsforsøk, historien beholdes, ny frigjøring, reload, materialreservasjon/avvisning/løsning/gjenbruk og hovedlagringsmarkør. `combination-ui.log`. Første kjøring hadde tre feil i testenes oppslagsnavn; disse ble korrigert mot faktisk tilgjengelighetstre. Ingen motor-/lagringsfeil ble skjult.
- De øvrige **24/24** nettlesertilfellene bestod i `local.log`: fire-romsreise, direkte handling, annen fane, kansellering, samtaleutkast, lange journaler og gange under tolkning.
- TypeScript, ESLint, `git diff --check` og produksjonsbygg bestått. Mobilvisning av fortsatt eldre reise etter frigjøring visuelt kontrollert.

## Publisering og ekte AI

Første staged-bygg: `dpl_6jBhh52BjWmorZ6pMbCAjAbVMtFa`. Fem av seks ekte AI-prøver bestod: frigjøring med bygget brekkverktøy, flytting av ild, avvisning av dobbeltbruk, løsne-og-bind, og forklaring av gjenlånt hammer. Testene brukte syntetiske journaler, og kontroll av fysiske utfall brukte deterministisk testkast. `live-ai.json` og `live-ai.log`.

Den sjette prøven avdekket en feil før publisering: AI valgte en trygg ringing etter at Gary var beseiret, men fjernbjellen krevde fortsatt et risikokast. `81f5131` retter dette til samme regel som direkte lyd. Regresjonstesten dekker både overgitt og beseiret vakt uten risiko, og levende/bundet vakt med risiko. Historisk v4 beholder sitt gamle krav. Begge oppfølgingsprøvene med ekte AI bestod på endelig bygg: beseiret Gary ga et trygt trigger-forslag uten flytting; levende Gary ga en usikker lokkehandling. `live-ai-final.json` og `live-ai-final.log`.

**Publisert på https://delveworn.app** med kode `81f5131`. Endelig READY-bygg `dpl_Hp5bcxQLtSaXeb5qS1wcMR7mLD2X`, https://delveworn-afm5e036z-crypto-mickle.vercel.app. `deploy-final.log`, `promote.log` og `inspect.log` bekrefter bygg og domenet.

**10/10 offentlige nettlesertilfeller bestått** på Chromium og iPhone WebKit: hele fire-romsreisen med reload, avklaringskontekst, gange under tolkning, gammel journal som fortsetter med verktøyredning, og materiell som må frigjøres før gjenbruk. `public.log`. Offentlig mobilskjermbilde av inspeksjonen «Binding Gary. Detach before reusing.» er visuelt kontrollert. AI-forslag i nettlesertestene er simulerte; de åtte separate API-kallene over brukte ekte AI. Syv av åtte kall bestod direkte, og det ene feilede scenarioet bestod etter rettelsen.

## Avgrensninger

Dette er fortsatt et turbasert spill med regelforankret tolkning. Full kontakt-/hindermekanikk før utførelse, synlig tau i rommet, varige hendelsesminner, og uttrykkelig forhandling om ettergivelse av eksisterende lån er videre arbeid. Dagens generelle returavtale oppheves ikke bare fordi en NPC sier «gave». Løftehistorikk beholdes; AI får aktive løfter og de siste 20 avsluttede avtalene. Nye v5-lagringer krever kode som kan lese v5, også ved en eventuell fremtidig tilbakerulling. Mobilkontroller er WebKit-emulering, ikke fysisk iPhone.
