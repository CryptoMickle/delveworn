# Avreise med forståelige konsekvenser

29. september 2026. Publisert kilde `24f5550` på delveworn.app. Vercel `dpl_9P5Cf7kuWXmZpWcn7QSG5yn7EXRG`, `https://delveworn-ie7kwm54u-crypto-mickle.vercel.app`, bekreftet Ready etter promotering.

## Det som er rettet

Reiseknappen utfører avreise direkte. Før denne endringen viste den ikke det konkrete løftebruddet som ville følge av å ta Garys lånte nøkkel med ut. På mobil var rommets generelle påminnelse også bak reisepanelet. Nå står «Leaving now breaks a promise» og det faktiske løftet ved riktig reiseknapp. Den samme kontrollen viser Kevins uoppgjorte utstyrslån ved flukt, men ikke ved vanlig tilbakegang mellom rom.

Konsekvensene kommer fra spillmotorens eksisterende kontroll av den konkrete reisen. Returnert nøkkel, gave og frigitt løfte gir ikke falsk beskjed om brudd. Nøkkel lagt på gulvet eller båret av Milo er fortsatt ikke returnert til Gary. Et blokkert reisesteg viser hindringen, ikke et løftebrudd som ennå ikke kan skje. Visningen endrer ingen verdensdata, tur eller lagring.

Hver forbindelse har nå sin egen forklaring. Den låste sidegangen blandes ikke sammen med den stengte rampen til arkivet. Reiseknapp og forklaring er knyttet sammen med tilgjengelig beskrivelse for hjelpemidler. Skjermleserens faktiske uttale er ikke kontrollert.

På mobil kommer reisevalgene først. Romoversikten er flyttet til en valgfri «Route overview» nedenfor. Konsekvens og reiseknapp er synlige ved åpning i testens lille iPhone-visning, uten å skrolle. Ett trykk utfører fortsatt reisen; ingen ny bekreftelsesboks er lagt til.

## Kontrollbevis

- **45 enhetstester består** (`unit.log`). De dekker faktiske avreiseutfall, retur og nytt lån, gave, frigitt løfte, nøkkel hos Milo eller på gulvet, Kevins frist ved flukt, blokkert reise og historiske regler.
- **32 ulike lokale nettleserkombinasjoner består samlet:** åtte nye avreisekontroller og 24 eksisterende kontroller av sidegang, lagringsvalg og sosial, kreativ og kampbasert avslutning. Åtte avreisekontroller og to eksisterende kontroller med stor tekst/liggende skjerm ble kjørt igjen etter siste mobiljustering (`local-final.log`, `large-text.log`). Gjentakelser telles ikke som nye tilfeller.
- **Ti offentlige etterkontroller består** på endelig versjon (`public.log`). De bekrefter forhåndsinformasjon, ett-trykks utførelse, nøyaktig én tur ved reise, faktisk løftebrudd eller beholdt løfte, reload og uendrede øvrige lagringsplasser.
- TypeScript, ESLint, diff-kontroll og produksjonsbygg består. `types-final.log`, `lint-final.log`, `deploy.log`, `promote.log` og `production.log` dokumenterer kontroll og versjon.
- Mobilvisningen er visuelt gjennomgått før og etter omplassering av romoversikten, samt på publisert side. Se `public-mobile-departure.png`, `public-kevin-consequence.png` og `public-alcove-route.png`.

Første testbatch hadde feil i nye testoppsett: ekspedisjon/sidegang ble sådd i vanlig øvingsplass og korrekt avvist av klientens lagringskontroll. Deretter ble en forventning rettet fra «Supply Alcove» til rommets faktiske navn «The Supply Alcove». Dette krevde ingen endring av spillets lagringsvern eller romnavn. Feilende logger er beholdt i `local-first.log` og `fixtures-corrected.log`; bare de korrigerte sluttkontrollene regnes som bestått. Den første «before»-prøven brukte også feil lagringsplass og er ikke bevis for en faktisk nøkkellånsrunde.

Alle nettleserrunder bruker isolerte syntetiske lagringer. Ett skriftlig returtilfelle simulerer AI-svaret; de øvrige avreisehandlingene bruker den vanlige spillmotoren direkte. Ingen reelle AI-, transkripsjons- eller talekall er kjørt. Ingen ny AI-prompt, stemmeinnstilling, kvote, regelversjon eller lagringsmigrering. Faktiske brukerlagringer er ikke åpnet.

## Gjenværende kontroll

Fysisk iPhone, mikrofon, hørbar opplesning, VoiceOver, skjermlås og førstegangstestere gjenstår fra den eksisterende planen. Automatiske nettleserkontroller erstatter ikke dette. Denne avgrensede oppfølgingen er ferdig; automasjonen forblir PAUSED.
