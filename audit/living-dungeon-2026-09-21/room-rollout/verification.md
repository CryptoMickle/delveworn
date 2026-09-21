# Validering

- `unit.log`: 409/409.
- `typecheck.log`, `lint.log`: ferdige uten feil.
- `desktop-e2e.log`: 19 passerte, 2 foreldede forventninger i visningstester.
- `journey-e2e.log`: 2/2, erstatter disse to forventningene; full ekspedisjon gjennom Echo og fortsettelsen.
- `mobile-e2e.log`: 38 passerte, 2 kjøringer med gamle sikt-/gulvforventninger under oppdateringen.
- `hits-e2e.log`: 9/9, endelige sikt-, gulv- og ansiktstreffkontroller på PC/Android/iPhone, inkludert de to berørte mobiltestene.

Til sammen er hver av de 61 planlagte kombinasjonene av scenario og nettleser kontrollert med vellykket resultat. Av disse er hele ekspedisjonen kjørt på PC. De øvrige 20 scenariene er kjørt på alle tre nettlesertyper. Tester med simulert API-bortfall eller sent svar bruker testprofiler, ikke brukerens ekspedisjon. Visuell kontroll er også gjort i den integrerte nettleseren.

De siste endringene i navneskiltenes tegnelag er kontrollert visuelt med Echo; spillreglene er uendret.

Produksjon `dpl_2VK4Zc1gnZ9ef4i66aM2V7duxJ92` er Ready og alias delveworn.app er verifisert. Ekte AI-test gjennom publisert tutorial ga en 12-trinns redningsplan. Etter godkjenning ble Milo frigjort med 40/40 helse og 14 energi, som i forhåndsvisningen. Se `production-ai-plan.txt`, `production-ai-rescue.txt` og skjermbildene. Tutorialen er deretter lastet på nytt fra starten for brukeren. Hovedspillets produksjonsside er kontrollert uten å endre ekspedisjonen.
