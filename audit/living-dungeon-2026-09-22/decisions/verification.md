# Aktuell beslutning før tidligere minner

Publisert 22. september 2026 ca. 01:47 Europe/Oslo. Kode a2bc892 + 00e1fa9.

Produksjon: https://delveworn.app/living-dungeon
Immutable: https://delveworn-6r67wmo4m-crypto-mickle.vercel.app
Deployment: dpl_7z5hPtVHitxuqCi2sXUh1gSjW7xi, Ready og alias verifisert.

## Endringer

- Gjeldende plan og romvalg står før lange redningsminner og AI-refleksjon i både DOM og visuell rekkefølge. Rooks korte replikk og varsling om neste selvstendige handling forblir synlig før valget.
- Tidligere redningssekvenser har en utvidbar gjennomgang med mulighet til å endre regelen. En redning fra det aktuelle rommet er åpen som standard, slik at lagring ikke gjemmes.
- Ekte AI-planlegging med tidligere erfaring er en egen knapp ved aktuelle romvalg. Lagret gjenbruk beskrives som huskede handlinger. En feil ved AI-forespørselen vises ved knappen som ble brukt.
- I dokument- og rapportrom er gjenbrukt redning uttrykkelig valgfri og fullfører ikke hovedmålet. Et dokument med oppdrag omtales som The Missing Record, ikke An Unused Witness Seal.
- Planer for seksromsmålenes knapper får konkrete navn. Forventet resultat kommer før ressurskostnadene.
- Ny snarvei under rommet viser turer og helse/energi før og etter, og flytter fokus til planens gjennomgang. Den godkjenner eller utfører ingenting.
- Den doble oppfordringen om å huske samme redning er fjernet.

## Kontroller

TypeScript og lint passert. Åtte scenario-/lagringskontroller og tre figurkontroller passert, inkludert seks simulerte ruter og historiske saves. UI-regresjonen for AI-refleksjon, rettelse og egenkomponerte redninger passerte på PC/liten iPhone. Nye oppsettstester verifiserer rekkefølge, valgfri redning, lukket eldre minne, planfokus uten handling og synlig AI-feil.

Første oppsettstest hadde feil fixture: den siste redningen var ikke lagret, så forventningen om gjenbruk var ugyldig. Fixtures ble rettet til å lagre begge faktiske redninger. Fire nye tester passerte på PC/liten iPhone. Hele seksromsekspedisjonen, videre spill og lagringsbytte passerte med slutt-UI på PC og liten iPhone (10 scenarier).

Visuell mobilkontroll i integrert nettleser viser at navn, resultat, kostnader og godkjenning er samlet i planvisningen. Ingen motor, journal, planvalidering eller geometri er endret.

## Tastaturkontroll

En reell betjeningsfeil ble gjenskapt i integrert nettleser: ArrowDown etter fokus på planen erstattet den med en én-turs bevegelse. Spillhotkeys ignorerer nå planens fokusområde, bortsett fra Escape som fortsatt lukker forhåndsvisningen. Piltastene kan brukes til å lese uten å endre utkastet.

Seks sluttkontroller passerte på PC/liten iPhone: gulvets tastatur-/mus-/touchkontroller, planfokus/piltast/Escape uten tilstandsendring og synlig feil ved AI-knappen. Manuell kontroll i integrert nettleser bekreftet at samme plannavn og handlinger stod etter ArrowDown.

## Produksjon

Ready og delveworn.app-alias bekreftet. Ny companion-history-del verifisert i publisert UI. Opprinnelig produksjonsrunde lest uten handlinger: rom 1, tur 13, Milo fri, helse 40, energi 14 og Saved on this device. Uendret. Ingen ekstra ekte AI-kall er gjort for denne UI-leveransen; produksjonens ekte AI-forløp fra leveranse 2 er dokumentert separat.


## Begrensninger og neste steg

Hele siden kan fortsatt være lang, men aktuell plan og godkjenning kommer før gjennomgangen av tidligere erfaring. En faktisk ekstern nybegynnertest er ikke utført. AI-kvaliteten er neste prioritet: mål flere isolerte situasjoner mot konkrete mål, lovlighet, kostnad og bekreftede regler før prompten endres. Ingen grunn til å endre den publiserte scenariogeometrien for dette.
