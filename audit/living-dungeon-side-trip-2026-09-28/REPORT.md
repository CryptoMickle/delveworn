# Living Dungeon – valgfri forsyningsnisje

Dato: 28. september 2026. Kilde: `c7293b9` + `50e96e5`. Publisert: [forsyningsnisjen](https://delveworn.app/living-dungeon/side-trip). Endelig produksjon `dpl_ChhNMcWh2b7r2sniEvfGU5kea66f`, kandidat `https://delveworn-gfipaxbs8-crypto-mickle.vercel.app`. Kandidat og offentlig domene bekreftet Ready, se `candidate-final.log`, `promote-final.log` og `production-final.log`.

## Levert

En liten forsyningsnisje ved Kevin’s Stores er spillbar på `/living-dungeon/side-trip`. Den starter en separat øvingsreise med spilleren og en fri Milo hos Kevin. Den påstår ingen tidligere redning eller opptjent tjeneste. Hovedekspedisjonen og den ordinære øvingen har fortsatt sine egne lagringer.

- En egen synlig luke fører fra Kevins lager til nisjen. Hovedrampen mot arkivet er en annen passasje; avstikkeren er valgfri.
- Spilleren kan få tak i Kevins forsyningsnøkkel gjennom de eksisterende sosiale handlingene, eller forsøke å lirke opp luken med et båret metallverktøy eller en faktisk laget brekkstang. Nøkkelen gir sikker åpning; verktøyforsøket kan feile. Garys nøkkel passer ikke. Brukte eller ødelagte materialer kan ikke dobbelbrukes.
- Begge sider av luken deler åpen/lukket/ødelagt tilstand. En ødelagt luke forblir åpen. Innvendig kan låsen åpnes uten nøkkel, slik at en nøkkel som er lagt igjen ikke fanger gruppen inne.
- Nisjen inneholder én snor, ett stoffstykke og én bunt trespiler. Disse kan hentes, bæres, bygges med, brukes som støtte eller bli liggende til senere. De dukker ikke opp igjen etter bruk. Spillets eksisterende materialgrafikk og et eksisterende mosegrodd rommotiv er brukt.
- Milo kan hente, bære, følge eller vente. En venteinstruks må oppheves før gruppen reiser videre. Løfter om å returnere Kevins nøkkel følger reisen til den faktisk er levert tilbake.
- Reisevisningen viser tilbakeveien og merker nisjen som en avstikker på mobil. AI-konteksten bruker eksplisitte forbindelser; nisjen er ikke en ekstra hovedetasje eller en snarvei til slutten.

## Lagring

Kun denne øvingen bruker lagringsformat v12 med scenario `stores-alcove-v1` og egen nøkkel `delveworn:journey-alcove:v1`. Versjonen validerer scenario og startgrenser strengt. Nye ordinære reiser bruker fortsatt v11; ingen eksisterende reise konverteres til sidegrenen.

De fire hovedrommene beholder indeks 0–3 og avslutning 4. Nisjen bruker indeks 5, med eneste forbindelse til/fra rom 1. Historiske regler, gamle utganger og avslutning er bevart. Fire ekstra frosne verdener fra v1 og v11 har identiske før/etter-hasher (`historical-worlds.json`), i tillegg til historieregresjonene i hele testsuiten. Komprimering og eksport av den nye øvingen er kontrollert med mer enn 48 journalhendelser. Den siste sidegrentesten kontrollerer også Milos vedvarende følging i begge retninger (`side-rules-final.log`).

## Kontroller

- 384 enhetstester bestått, ingen utelatt eller feil (`unit.log`). De 11 sidegrenkontrollene dekker inn/ut, ugyldige snarveier, nøkkel/verktøy/feilslag, innvendig åpning, ødelagt lås, faktiske løfter, Milo, kamp, materialforbruk og lagring. En egen gjennomspilling når avslutningen både med og uten avstikkeren; hentede trespiler brukes på hovedrampen.
- 14 lokale nettleserkombinasjoner bestått: fire for sidegrenen og ti for eksisterende Kevin- og taleflyt (`local-browser.log`, `regression-browser.log`). Chromium og iPhone/WebKit. Taleprøvene sjekker replikkrekkefølge, buffering og avbrudd med kontrollerte lydpakker. Ekte API-prøver er bevisst utelatt lokalt.
- Skjermbilder av begge rom, 200 % tekst og liggende visning er kontrollert. Luken og tilbakeveien er tydelige og siden har ikke horisontal overflyt i de kontrollerte visningene. Større tekst krever fortsatt rulling i mobilpanelet.
- TypeScript, målrettet ESLint og siste produksjonsbygg bestått (`types.log`, `lint.log`, `build-final.log`).
- Første offentlige kontroll: seks beståtte scenarier og én AI-feil (`public-browser.log`). Tilly krevde feilaktig et nytt løfte for den allerede tillatte nøkkeloverføringen. Ingen handling ble utført. Instruksjonene er presisert i `50e96e5`: Kevin tillater vanlig overføring når han er vennlig og tilgjengelig; nytt løfte er frivillig, og ingen permanent gave oppstår av besittelse. Fem offentlige sidegrenkontroller består på den endelige utgaven (`public-final.log`), inkludert fire reelle AI-svar: ta den tilgjengelige nøkkelen uten nytt løfte → åpne luken → hent snoren → forklar etter returen hva vi tok og hva som ligger igjen. Alle handlingene bruker de faktiske ID-ene og siste spørsmål bruker ingen tur. Tilly nevner riktig at stoff og trespiler ligger igjen og at luken fortsatt er åpen. Hovedlagring og ordinær øvingslagring har uendrede kontrollverdier. Desktop-versjonen av den samme ekte AI-kjeden er bevisst utelatt; øvrige sidekontroller er kjørt i begge nettlesere. Til sammen er syv forskjellige offentlige scenario-/nettleserkombinasjoner kontrollert, med de to Marin-kontrollene fra kandidaten før den isolerte instruksjonsrettelsen.
- Begge ekte Marin-prøvene ga HTTP 200 på første forsøk. Serverens `voice_response` var 1 453,7 ms (Chromium) og 1 474,3 ms (WebKit), med henholdsvis 11 og 15 lydblokker. Største planlagte klokkegap var under 0,001 ms. Data: `public/*/real-audio-clock.json`. Dette er syntese/avspillingsklokke, ikke akustisk lytting eller samlet opptaksforsinkelse.

De første to nye enhetstestene hadde feil oppsett: Kevin var fortsatt vennlig i en påstått kamp, og spilleren stod allerede ved luken i en test som krevde tilnærmingsanimasjon. Testene ble rettet til en faktisk fiendtlig Kevin og en spiller som først går bort fra luken; spillregler ble ikke svekket. En lint-feil i testkoden er også rettet.

## Avgrensning og videre arbeid

Dette er en første liten avstikker i separat øving, ikke en endring av brukerens hovedekspedisjon. Den gir ekstra materialvalg og en tilbakevei, ingen ny NPC, automatisk belønning eller obligatorisk oppskrift. Neste trinn er å tilby samme avstikker i en ny, eksplisitt valgt ekspedisjon fra Watch Room uten å endre gamle starttilstander.

Marin, tonehøyde, tempo, rollemerking og avspillingsmekanisme er ikke endret. Sporadisk taleoppstart krever fortsatt oppfølging med reelle feildata. Denne leveransen måler ikke hele mikrofon-til-første-hørbare-ord-kjeden og er ikke en fysisk iPhone-/VoiceOver- eller førstegangsspillertest.
