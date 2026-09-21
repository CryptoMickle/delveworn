# Living Dungeon — første spillbare romvisning
Dato: 21. september 2026.

## Leveransen
Eget øvingsrom på [/living-dungeon/room-preview](https://delveworn.app/living-dungeon/room-preview). Milo/Gary-redningen bruker samme undervisningsforløp, planmotor, AI-endepunkt og spillregler som tutorialen. Referanserommet leser eller skriver ikke ekspedisjonslagringen.

Den vanlige tutorialen og hovedspillet beholder sin eksisterende visning. Dette er den avgrensede første leveransen fra [utviklingsplanen](LIVING_DUNGEON_VIDEREUTVIKLING_2026-09-21.md), slik at romfølelsen kan prøves før videre utrulling.

## Det som er endret
- Ny malt rombakgrunn uten pålagte ruter i normalvisningen.
- Sammenhengende malt midtvegg, klippet og dybdesortert etter de tre faktiske hindringscellene.
- Større figurer med felles fotpunkter for grafikk, bevegelse, ruter og treffområder.
- Synlige handlinger for lys, distraksjon og frigjøring; rolige bevegelsesanimasjoner mellom godkjente posisjoner.
- Valgfri visning av sikt beregnet med de faktiske spillreglene.
- Nærvisning som kan panoreres på mobil; oversikten kan alltid hentes tilbake.
- En egen velger når figurer deler samme gulvposisjon.
- Kompakt innledning og inspeksjon sammen med den aktuelle beslutningen, ved siden av rommet på PC.
- Planlegging med romobjekter som første alternativ; tekst til Rook er fortsatt tilgjengelig.
- Samlede helse-/energiendringer før godkjenning. De lengre ressursforklaringene ligger tilgjengelig i en utvidbar forklaring.
- «Room view» / «Classic board» bytter bare presentasjon, også når en plan allerede er laget.
- Øvingen avsluttes ved Milos redning og lenker til den fulle tutorialen.

Nærvisningen krever at spilleren panorerer rommet; den flytter ikke automatisk kameraet under et trykk. Oversikten er fortsatt standard. Den nye visningen er laget for dette ene rommet og er ikke klarert for alle andre romfamilier.

## Kontroll
- 409 enhetstester bestod, inklusive de nye kontrollene av gulvkoordinater og sammenhengende vegg.
- Typekontroll og målrettet lint bestod.
- 18 nettleserkontroller bestod på PC/Chromium, Android/Chromium og liten iPhone/WebKit: ny visning og hele eksisterende tutorial.
- Etter justeringene av figurer, vegg og ressurskort ble de 9 kontrollene av referanserommet kjørt på nytt og bestod.
- Samme redning gjennomført i begge visninger gir samme turantall, helse, energi og sluttposisjon for hver figur. Lagret ekspedisjon er identisk før og etter.
- Zoom, siktlag, gulvvalg, tastaturinspeksjon, objektplanlegging og AI-bortfall er kontrollert.
- AI-bortfall og godkjenning er testet med kontrollerte svar. Eventuell ny forespørsel mot den faktiske AI-en dokumenteres separat nedenfor.

Testene bruker egne nettleserprofiler og øvingsrunder. Dette er ikke en brukertest med nye spillere eller en ytelsesmåling på fysiske telefoner.

Bevis: [enhetstester](audit/living-dungeon-2026-09-21/room-preview/unit-tests.log), [tutorial og rom](audit/living-dungeon-2026-09-21/room-preview/regression-tests.log), [siste romkontroll](audit/living-dungeon-2026-09-21/room-preview/preview-tests.log).

## Grafikk
Laget med innebygd ImageGen. Sluttressurser:
- [Malt rom](frontend/public/living-dungeon/milo-room-v1.webp)
- [Malt midtvegg](frontend/public/living-dungeon/milo-partition-v1.webp)

[Alle prompter, stilreferanse og produksjonsnotat](audit/living-dungeon-2026-09-21/room-preview/art-prompts.md).

## Det som gjenstår før bred utrulling
1. La fem nye spillere prøve rommet uten muntlig forklaring.
2. Sammenlign forståelse og egne valg, ikke bare hvilken grafikk de liker.
3. Juster kamerautsikt, figurstørrelse og avstanden mellom rom og beslutning på mobil etter faktisk bruk.
4. Bygg deretter romfamiliene, vitnenes rapportveier og Echo over samme visuelle prinsipper.
5. Lag den kortere ekspedisjonen og de nye taktiske avveiningene som egne leveranser.

Ingen brukerinnspill fra en slik prøve er registrert ennå.

## Publisering og kontroll på domenet
Endelig spillkode `fee66c6` er publisert som `dpl_A4R47KF5u4m1RXVtupLZVwDQDena`, Ready, med `delveworn.app` som alias. [Fast versjon](https://delveworn-iz9s7mn88-crypto-mickle.vercel.app/living-dungeon/room-preview). Produksjonsbygget bestod på 50 sekunder.

En faktisk AI-forespørsel ble sendt gjennom spillets eksisterende API i en egen øvingsrunde: «Put out the light, ring the bell, and free Milo without hurting Gary.» Rook foreslo å slukke lyset, lage lyd med bjellen og frigjøre Milo. Forslaget ble godkjent og gjennomført: 12 turer, Milo fri, Gary i live, 40/40 helse og 14 energi igjen. Denne kontrollen brukte første publiserte romvisning; siste publisering justerte bare stabil dybdesortering for objekter på samme rad. Den endelige versjonen er deretter lastet og kontrollert på domenet.

Mobilkontrollen på domenet viste ingen horisontal side-overflyt, ingen forhåndsvalgt inspeksjon og korrekt starttilstand (tur 0). Nettleseren rapporterte ingen feil eller advarsler. Midlertidig mobilformat er tilbakestilt.

- [AI-forslag](audit/living-dungeon-2026-09-21/room-preview/production-ai-plan.txt)
- [Gjennomført AI-redning](audit/living-dungeon-2026-09-21/room-preview/production-ai-rescue.txt)
- [Rommet på PC](audit/living-dungeon-2026-09-21/room-preview/production-desktop.png)
- [Rommet på mobil](audit/living-dungeon-2026-09-21/room-preview/production-mobile.png)
- [Siste publisering](audit/living-dungeon-2026-09-21/room-preview/deployment-final.log)
- [Ready og domene](audit/living-dungeon-2026-09-21/room-preview/production-inspect.log)

