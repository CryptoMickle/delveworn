# Tilly snakker under innsamlingen

Publisert på **delveworn.app**, kilde `0de74ba`, Vercel `dpl_BqT8N7ERDBqVYAN8GYVj6S21kRDF` (READY/production). Den påfølgende testrettingen `1676265` endrer bare gangpause-proben; produksjonskoden er eksakt uendret. [Publisert versjon](PUBLISHED.json).

## Hva som er rettet

Talen ble allerede forespurt samtidig med animasjonen. Med fem sekunders kontrollert lydforsinkelse fullførte rommet innsamlingen på omtrent 3,3 sekunder; første lyd kom rundt 5,3 sekunder. Nå holder en vellykket innsamling av flere faktiske løse gjenstander første presentasjonsramme til første PCM-lyd er planlagt, og talen spiller mens innsamlingen pågår. Vanlig avtalt Milo-følging inngår. Taleforespørselen sendes straks, med én eksisterende kort kvittering.

Dette forbedrer samordningen og reduserer ikke APIets svartid. Første innsamlingsanimasjon kan vente kort på stemmen. Stop, lydfeil eller ti sekunder uten lydstart slipper ventingen; avbrutt lyd kan ikke komme tilbake senere. Pause beholdes ved lydstart. Next/Done/Replay er manuelle presentasjonsvalg. Lagring og faktisk utfall fullføres én gang, uavhengig av presentasjonen. Gaver, tyveri, bygging, reparasjon, dialog, kamp, rapporter og reise får ikke denne innsamlingventingen. [Avgrensning](SCOPE.md), [uavhengig gjennomgang](REVIEW.md).

## Kontrollbevis

- 43/43 relevante eksisterende enhets-/integrasjonsprøver og 15/15 nye kontroller av faktisk pickup-klassifisering og uendret lagret avspilling. Disjunkt dekning: 58 tilfeller.
- Før retting: 8/10 nettlesertilfeller; forsinket tale feilet i begge profiler. Etter retting: lokal 14/14 med lenket gammel Milo-fixture, deretter 4/4 på endelig bygg med frigjort/følgende Milo og kontinuerlig Voice play, og 8/8 eksisterende regresjoner. Dette er 26 distinkte lokale tilfeller som union, ikke én samlet lokal kjøring på siste bygg.
- Kandidatens første fulle kjøring: 25/26. Den eksisterende desktop-gangtesten traff Pause etter den rundt 789 ms lange tilnærmingen, og pauset tale-beat 2/3. Den gamle offentlige versjonen besto én sammenligning; feil er ikke påstått gjenskapt der. En kontrollert probe venter på faktiske løpende gange-/beinanimasjoner og klikker den faktiske Pause-knappen i samme nettleseroppgave. Alle fase-, rute-, etikett-, lagrings- og gjenopptakskontroller beholdes. Kandidatens rettede 2/2 består; samlet distinkt kandidatdekning er 26, ikke en ny full 26/26-kjøring. [Testdiagnose](CONTINUITY_PROBE_REVIEW.md).
- **Offentlig etterkontroll: 26/26 i én samlet kjøring**, desktop Chromium og emulert liten iPhone WebKit. Én planner, én taleforespørsel, én lagring, korrekt overføringsrekkefølge, avbrudd, manuell Pause under forberedelse, timeout og samme aktive mikrofon er kontrollert.
- Typekontroll, avgrenset lint og produksjonsbygg består. Root og separat reviewer vurderte faktiske bilder. Bildene og klokkeinstrumenteringen dokumenterer synlig flyt og planlagt nettleserlyd; de beviser ikke hørbar stemmekvalitet.

[Kontrollgrupper og overlapp](CHECK_GROUPS.json), [før/etter-klokker](TIMING_LOCAL.json), [kandidat/offentlig klokke](TIMING_RELEASE.json), [bygg og statiske kontroller](STATIC_CHECKS.json), [visuell gjennomgang](VISUAL_PHASES.md). Originale feil og feilaktige testantakelser er bevart i egne logger; de er ikke overskrevet med senere beståtte resultater. Den historiske brede 1365/1367-kjøringen er ikke gjentatt.

## Bevaring og rester

Alle tester bruker egne syntetiske profiler. Brukerens produksjon, øving, sidegrener og historiske lagringer er urørt. Motor, lagringsformat, serverruter, Marin-oppsett, modeller, kvoter, finansiering og automasjon er uendret. Ingen betalende AI-, transkripsjons- eller taleforsøk; lukket prøvebudsjett er ikke gjenåpnet.

Fysisk iPhone, faktisk mikrofon, hørbar Marin, VoiceOver, TV og menneskelig innlevelse er uutført. Et kandidatbilde ga inntrykk av en ekstra vannkanne; videre offentlig bilde- og kildekontroll viser at eksisterende etikettlogikk flytter WATER-teksten og tegner en peker under gange. Bildet beviser ingen duplisert gjenstand. Observasjonen og avklaringen er bevart i den visuelle gjennomgangen; ingen grafikkretting er påstått. Neste eksisterende kontroll er fysisk Voice play og observasjon av en førstegangsspiller; denne leveransen åpner ingen ny ønskeliste.
