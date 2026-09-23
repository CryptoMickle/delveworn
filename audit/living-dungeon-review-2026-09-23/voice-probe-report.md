# Isolerte stemmeprober på offentlig mobilvisning

Kjørt mot `https://delveworn.app/living-dungeon/learn` med Playwright iPhone SE/WebKit. Ingen ekte mikrofon eller AI-/stemme-API ble brukt: mikrofonen, transkripsjon, tolkning og opplesning var simulert. Hver probe fikk sin egen nye v4-øving i en isolert nettleserkontekst. Hovedekspedisjonen var en syntetisk sentinel som ble kontrollert uendret.

Kilde: `voice-navigation-probe.spec.ts`; oppsett: `voice-probe.config.ts`; sluttlogg: `voice-probe-final.log`; skjermbilder og eventuelle traces: `voice-probe-results/`.

## UX-01: navigasjon avbryter sendt stemmehandling

Tre egne forsøk med åpen, ventende Tilly-boble: trykk på Things, Journal og direkte Inspect Gary. Alle tre var innenfor viewport og fysisk klikkbare via normal Playwright hit-testing. Ingen force-click, skjult kontroll eller manuelt DOM-event ble brukt.

Etter at kontrollen var trykket og det simulerte AI-svaret deretter sluppet gjennom, forble turen 0, øvingslagringen var byte-identisk, inspeksjon/panel var åpent, og verken room playback eller opplesning startet. Dette bekrefter den stille avbestillingen i `client.tsx:75`–`:80` i en faktisk tilgjengelig mobilflyt.

## C4: lydfeil etter vellykket handling er skjult

En muntlig «Pick up the brass bell» fikk et simulert gyldig svar og ble utført én gang. Øvingen ble lagret på tur 1 og room playback startet; Tilly-boblen lukket seg som designet. Den etterfølgende simulerte `/speak`-forespørselen fikk 503 med en kjent feilmelding.

Feilmeldingen fantes ikke i det lukkede grensesnittet. Når Speak with Tilly ble trykket, kom samme feil umiddelbart fram i boblen. Ingen ny tolkning, opplesning eller spilltur ble sendt ved åpningen; lagringen var uendret.

Forslag: et diskret synlig og tilgjengelig «Kunne ikke spille stemmen · prøv igjen» ved lukket portrett. Retry skal bare lese det allerede utførte resultatet. Behold parallell romavspilling og tale; ikke legg inn ekstra handlingsbekreftelse.

## Tolkning av kontrollene

Proben er bevisst skrevet som en observasjonstest av dagens feil. At den består betyr at feilen ble gjenskapt, ikke at produksjonen er rettet. Første logg `voice-probe.log` inneholder tre beståtte navigasjonsprober og én for bred assert som også talte Next.js sin tomme route-announcement-alert. Den ble korrigert til å kontrollere selve lydfeilen; produktkode ble ikke endret.
