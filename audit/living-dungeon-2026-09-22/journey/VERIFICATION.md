# Fri ekspedisjon: kontroll og begrensninger

## Leveransen

En separat, versjonert spillmotor og lagring for fire sammenhengende rom. Fri tekst tolkes av ekte AI; spillmotoren kontrollerer handlingene og viser begge utfall før godkjenning. Den nye hovedinngangen er `/living-dungeon`, med separat øving på `/living-dungeon/learn`. Opprinnelig hovedspill ligger på `/living-dungeon/classic`, med uendret lagringsnøkkel og motor. Tidligere seksromsversjon, tutorial og enromsfrispill beholdes.

Rommene beholder gjenstander, vannmengder, tilstander og vedlegg ved tilbakegang. Medbrakte gjenstander følger spiller/Milo; ting som ligger igjen kan ikke brukes fra et annet rom. Garys nøkkel er et lokalt lån, mens løfter om ingen brann og ingen binding av Gary gjelder til ekspedisjonens slutt. Vitnet observerer effektene i faktisk rekkefølge og sender rapporter med to turs forsinkelse. Echo reagerer bare på leverte rapporter.

## Kontroller

- Hele enhetstestpakken: **513 bestått** (`unit-final.log`). De 12 nye scenariene dekker gjennomspilling, eksakt gjenavspilling, eiendeler, begrensede ressurser, avtaler, vitner, rekkefølge, reise og avvisning av handlinger i feil rom.
- Typekontroll og lint: se `types-final.log` og `lint-final.log`.
- Nettlesertester og reell AI-kontroll: pågår, resultater føres her før publisering.
- Den første brede nettleserrunden ble avbrutt under det gamle tolvromsspillets lange gjennomspilling, etter 11 beståtte kontroller. Dette var en bevisst avgrensning, ikke et bestått fullspill. Den avsluttende runden tester alle nye funksjoner og innganger, gjenopptakelse og tutorial i de gamle spillene; de uendrede gamle seks-/tolvromsmotorenes lange gjennomspillinger er unntatt.

AI bruker streng struktur og etterfølgende kontroll av spillregler. JSON-format alene er ikke bevis for et gyldig spillutfall; se [OpenAIs dokumentasjon om Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

## Praktiske grenser

- Fire utformede rom, ikke ubegrenset generering. AI tolker samtale, avtaler, materialer, flytting og støttede tilstander; dette er ikke en full fysikk- eller kampmotor. Umulige/manglende mekanismer skal gi et ærlig avklaringssvar.
- AI-forbindelse trengs for nye fritekstforsøk. Godkjenning av eksisterende forslag, inspeksjon, gjenopptakelse og godkjent reise skjer lokalt. Feil/tidsavbrudd endrer ikke verden.
- Opptil 120 forsøk per ekspedisjon. De siste 20 faktiske utfallene inngår i Rooks løpende kontekst; eiendeler, aktive avtaler, rom og rapporter vedvarer separat.
- Eldre lagringer importeres ikke til den nye motoren. Hver versjon åpner sin egen lagring og blir tilgjengelig på sin gamle eller eksplisitte tidligere inngang. Ingen ekte brukerekspedisjon brukes som testdata.
- Fast terningkast 0 i AI-gjennomspillingen tester aksepterte suksessgrener; det måler ikke reell vinnersjanse eller språkmodellens samlede feilrate.

## Publisering

Avventer avsluttende kontroller og beskyttet produksjonsbygg. Ingen domeneendring utføres før disse er gjennomført.
