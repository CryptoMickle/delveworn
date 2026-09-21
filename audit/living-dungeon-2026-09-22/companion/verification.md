# Rook – faktisk erfaring, AI-refleksjon og neste rom

Publisert 22. september 2026 rundt 00:58 Europe/Oslo. Kode: 329f11e + 1760e8a.

Produksjon: https://delveworn.app/living-dungeon
Immutable: https://delveworn-r1r0gloty-crypto-mickle.vercel.app
Deployment: dpl_7fA5uDLDzeXNYsHsBu9E7it8FJ4w, Ready, alias verifisert.

## Leveransen

- Rook får inntil 18 faktiske handlinger fra de tre siste rommene, siste redning, bekreftede regler, tilhørende bevis og seks siste private rettelser.
- Ny refleksjonsforespørsel foreslår en tolkning. Den er merket som et ubekreftet AI-forslag. Spilleren velger prinsipp og omfang før lagring via eksisterende journal.
- En faktisk AI-forespørsel i neste rom bruker den gjeldende erfaringen. Planen må godkjennes og kontrolleres av samme motor som manuelle handlinger.
- Feil og utdaterte svar endrer ikke reglene. En feil kan ikke merke en eksisterende manuell plan som AI-generert.
- Fiendens AI-input er fortsatt uavhengig av private leksjoner, rettelser og spillerens ressurser. Ingen lagringsmigrering var nødvendig.

## Kontroller

- 422 enhetstester bestått. TypeScript, ESLint og diff-kontroll bestått.
- 17 eksisterende desktop-scenarier bestått, inkludert hele ekspedisjonen, Echo, videre spill, Kevin-tjenester, tutorial og historisk lagring.
- Ny refleksjon/rettelse/neste rom samt utdaterte/feilende svar bestått på PC, Android og liten iPhone.
- Feilaktig AI-merking testet separat på PC og liten iPhone. Tidligere redningsvalg testet på Android og liten iPhone.
- Ekte produksjonsforespørsler i isolert runde: refleksjon 3,576 s, plan 4,432 s. Begge source=ai med eksisterende konfigurerte modell.
- Rook foreslo protect/innocent-at-risk etter Milo. Spilleren bekreftet/oppdaterte den og la til no-harm avgrenset til uskyldige i fare. I neste rom foreslo AI lys av → distraksjon → frigjør Kevin, og nevnte rettelsen i forklaringen.
- Hele planen gjennomført i testmotoren: 12 turer, helse 40, energi 18. Forhåndsberegnet kostnad og journalreplay stemte.
- Brukerens produksjonsekspedisjon lest via synlig UI, uten handlinger: Milo fri, rom 1, tur 13, helse 40, energi 14, Saved on this device.

## Begrensninger / videre arbeid

Dette er ett ekte AI-forløp, ikke en statistisk evaluering. En scope-endring gir ikke nødvendigvis en annen rute når samme betingelse gjelder i begge rom. Motivet er et AI-forslag som brukeren må bekrefte, ikke en bevist slutning. Modellen kan fortsatt misforstå eller gi en uoptimal, men lovlig plan. Neste scenario bør skape reelle forskjeller mellom reglenes omfang.

Beslutningskolonnen er fortsatt lang, særlig når både gammel manøver og ny refleksjon vises. Prioriter et kompakt område for det aktuelle valget. Den gamle lagringen viser også historisk romundertittel som ikke helt samsvarer med Rooks nyere identitet; rett eventuell presentasjon uten å endre historisk replay.

Ingen eksterne spillertester er gjennomført.
