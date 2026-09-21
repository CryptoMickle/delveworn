# Validering

- `unit.log`: 409/409.
- `typecheck.log`, `lint.log`: ferdige uten feil.
- `desktop-e2e.log`: 19 passerte, 2 foreldede forventninger i visningstester.
- `journey-e2e.log`: 2/2, erstatter disse to forventningene; full ekspedisjon gjennom Echo og fortsettelsen.
- `mobile-e2e.log`: 38 passerte, 2 kjøringer med gamle sikt-/gulvforventninger under oppdateringen.
- `hits-e2e.log`: 9/9, endelige sikt-, gulv- og ansiktstreffkontroller på PC/Android/iPhone, inkludert de to berørte mobiltestene.

Til sammen er hver av de 61 planlagte kombinasjonene av scenario og nettleser kontrollert med vellykket resultat. Av disse er hele ekspedisjonen kjørt på PC. De øvrige 20 scenariene er kjørt på alle tre nettlesertyper. Tester med simulert API-bortfall eller sent svar bruker testprofiler, ikke brukerens ekspedisjon. Visuell kontroll er også gjort i den integrerte nettleseren.

De siste endringene i navneskiltenes tegnelag er kontrollert visuelt med Echo; spillreglene er uendret.
