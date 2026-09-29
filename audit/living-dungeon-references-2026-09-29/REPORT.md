# Samtalereferanser etter inspeksjon – 29. september 2026

Kildecommit: `2ee8ad9`. Produksjonskandidat: `dpl_2XfFaeXhJ4631goqLGVCaeMUZApJ`, https://delveworn-4k2m3g4kn-crypto-mickle.vercel.app. Bygg/TypeScript bestod; kandidaten er promotert til https://delveworn.app. Domenet ble deretter kontrollert med Vercel inspect og 12 beståtte offentlige nettlesertilfeller. Mobilskjermbildene av spørsmålet og utfallet er visuelt gjennomgått. Se `inspect.log`, `public-browser.log`, `public-mobile-question.png` og `public-mobile-outcome.png`.

## Problem og retting

En uavklart forespørsel beholdt teksten og Tillys spørsmål, men ikke hva spilleren pekte på da forespørselen ble sendt. Etter å ha inspisert Milo ble han den eneste sendte referansen selv om «Ask him a question» opprinnelig gjaldt Gary. Dette var et bekreftet tap av kontekst; nettleserens deterministiske stub gjenskapte feil samtalepartner. Det er ikke fremstilt som en observert produksjonssamtale med ekte AI.

Hvert uavklart forsøk beholder nå sin egen `selected` ved siden av den gjeldende inspeksjonen. Tolken får beskjed om å knytte tidligere pronomen til riktig forsøk, bruke en ny inspeksjon ved et nytt pekende svar og respektere uttrykkelige rettelser. Ingen låsing av hele samtalen til første figur. «Change my approach» tømmer fortsatt avklaringskjeden.

Panelet viser hva spilleren pekte på da og hva som er valgt nå. Når man vender tilbake til et uavklart spørsmål på mobil, fokuseres ikke tekstfeltet automatisk: spørsmålet forblir synlig før spilleren velger å skrive.

Nye felt valideres og avgrenses til figurer/gjenstander som finnes i rommet eller følget. Gamle åpne klienter uten feltet godtas. Dette er midlertidig samtalekontekst, ingen lagringsmigrering eller endring i verdensregler. Engelsk språk, modeller, Marin-oppsett og kvoter er uendret.

## Kontrollbevis

- Før retting: tre enhetstester feilet på manglende støtte og validering. Én lokal nettlesertest fikk `milo` der referansen skulle bevare `gary`. Se `unit-before.log` og `browser-before.log`.
- 37 relevante enhetstester bestod: referansevalidering/API-overføring, eksisterende verdensregler, eldre kontekstformat og provider-feil. Se `unit.log`.
- 36 forskjellige lokale Chromium/WebKit-tilfeller bestod: avklaring, inspeksjon, ny retning, sene avbrutte svar, retry og tale til tekst. Etter den siste fokusrettelsen bestod de 22 berørte samtaletilfellene på nytt. De er ikke telt som 22 ekstra ulike tester. Se `local-browser.log` og `final-local-browser.log`.
- Mobilbreddene 320/390, liggende 844/932 og stor tekst inngår. Skjermbilder av mobilspørsmålet og skrivebordsvisningen er manuelt gjennomgått. Automatisk WebKit er ikke en fysisk iPhone.
- Typekontroll, avgrenset ESLint, `git diff --check` og Vercels produksjonsbygg bestod.
- Tre begrensede, ekte AI-forespørsler mot kandidaten bestod, med nye syntetiske lagringer og uten å utføre noe i brukerens spill. Ingen ekte STT/TTS-kall ble gjort. Nettlesertesten bruker simulert mikrofon og PCM-lyd.

### Ekte AI-tilfeller

1. Gary var valgt ved «Ask him a question». Etter inspeksjon av Milo førte spørsmålet om frigivelsesvilkår fortsatt til Garys svar. Bare samtale, ingen utilsiktet avtale eller frigivelse.
2. «Actually ask Milo what he was doing when he got caught» byttet uttrykkelig til Milo. Garys tidligere referanse tvang ikke samtalen tilbake.
3. Bjellen var valgt ved ønsket om å knytte til en snor. Etter valg av tau og «Use this one» ble nøyaktig `connect(bell, rope)` foreslått. Ingen ringing eller andre fysiske handlinger ble lagt til.

Se `real-ai.json` for de faktiske svarene. Målt rundt 7,5–10 sekunder per CLI-prøve inklusive CLI-overhead; dette er tre stikkprøver, ikke en p95-måling eller bevis for at sporadiske provider-feil er borte.

Arbeidet brukte OpenAI Docs om [manuell samtalekontekst](https://developers.openai.com/api/docs/guides/conversation-state). Den lokale feilen og kontrollresultatene bygger på repoet og testene, ikke dokumentasjon som bevis for modellens faktiske oppførsel.

## Avgrensning og gjenstående kontroller

Ingen ekte brukerlagringer ble åpnet, erstattet eller migrert. Nettleserprøvene brukte ferske separate øvingsøkter med kontrollverdier i hoved- og ekspedisjonsslottene. Arkiverte reiser og deres replay-regler er uendret.

Fysisk iPhone, ekte mikrofon og hørbar opplesning, tastatur, låseskjerm, VoiceOver og fem menneskelige førstegangstestere er fortsatt uutført. Ingen testinvitasjoner er sendt. Automatiseringen forblir PAUSED; denne leveransen følger brukerens nye «fortsett».
