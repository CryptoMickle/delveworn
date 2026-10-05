# Forkledning og figurstatus uten flate overlegg

Dato: 5. oktober 2026. Utgangspunkt: publisert spillkode `f3bf5cb`. Rettelsen er publisert fra `967ad9f`, med READY/production og offentlig etterkontroll bekreftet.

## Det påviste problemet

Den brune formen på brukerens skjermbilde var en gammel SVG-plassholder for `disguised` i `journey/prop-art.tsx`. Den ble tegnet over hele figurens kroppslag, og dekket overkroppen. Dette var kodebasert plassholdergrafikk, ikke en bildeinnlasting som sviktet. Samme lag tegnet store vennskapshaker, spørsmålstegn ved distraksjon og vanndråper på personer.

## Rettelsen

- Den flate forkledningsformen, vennskapshaken og spørsmålstegnet er fjernet fra kroppslaget. Disguised, Distracted og Friendly vises ved figurens navn når den faktiske tilstanden finnes.
- Våte personer får en diskret mørkere originalfigur og Wet ved navnet. Våte gjenstander beholder sine eksisterende dråper.
- Kampstatus og helse, låste lenker, tau, stoff over gjenstander og ild bevares. Etikettene bruker eksisterende målte plassering og følger figuren under gange.
- Forkledningens virkning og faktiske plaggtilknytning er uendret. Fjerning av forkledning beholder kappen i satchelen. Spillregler, modeller, Marin, kvoter og lagringsformater er uendret.

Dette er en opprydding i plassholdervisningen. En egen malt drakt som følger spillerens gangstillinger er **ikke** laget i denne pakken.

## Kontrollbevis

Typekontroll, avgrenset lint og [produksjonsbygg](evidence/build-local.log) består. [66/66 eksisterende enhetsprøver](evidence/unit.log) dekker blant annet forkledning, stofftilknytning og faktiske verdensregler. Lokalt består [4/4 nye figurprøver](evidence/browser-local.log) og [8/8 eksisterende rekvisittprøver](evidence/browser-props.log) på desktop Chromium og mobil WebKit.

Offentlig etterkontroll består de samme [4/4 figurprøvene](evidence/browser-public.log) og [8/8 rekvisittprøvene](evidence/browser-public-props.log), og overlapper den lokale dekningen. Syntetiske forløp viser faktisk forkledning, våt person/gjenstand, distraksjon, vennskap, skadet/disarmert Gary og låst Milo. Gange begge veier og omlasting gir ingen ekstra turer eller endrede spillfakta. Ett faktisk detach fjerner forkledningen og beholder Old cloak. Alle historiske lagringsplassers sentinelverdier bevares. Ingen betalte AI-, tale- eller transkripsjonskall og ingen eksisterende brukerlagringer brukes.

Root og to separate agenter har vurdert ferdig lastede desktop- og mobilbilder. De nye etikettene er leselige og originalfigurene er utildekket. Tilgjengelig inspeksjonsbeskrivelse bevarer plaggnavnet. Fysisk iPhone og VoiceOver er fortsatt uutført; nettleserprofilene erstatter ikke disse prøvene.

- [Publisert desktopvisning](screenshots/public-desktop-chromium-conditions.png)
- [Publisert mobilvisning](screenshots/public-small-iphone-webkit-conditions.png)
- [Kappe beholdt etter fjerning](screenshots/public-desktop-chromium-disguise-removed.png)
- [Samme utfall på mobil](screenshots/public-small-iphone-webkit-disguise-removed.png)

## Publisering og videre avgrensning

[Publiseringskandidaten](evidence/candidate.log) svarte HTTP 200 før [aktivering](evidence/promote.log). [delveworn.app](https://delveworn.app/living-dungeon) er bekreftet READY/production til `https://delveworn-5ztdeh462-crypto-mickle.vercel.app`, `dpl_2sGZkZVVH1uWAeXrtKSoeFPRitqZ`. [Domenebevis](evidence/production.log).

Den påviste feilvisningen er rettet. Neste avgrensede grafikkoppgave er en malt påkledd forkledning som passer figurens kropp og gangstillinger; den skal vise det faktiske plagget uten å dekke etiketter eller endre spillregler. Eksisterende manuelle utstyrs- og spillerprøver gjenstår. Én hovedreise og alle historiske lagringer bevares; automasjonen forblir PAUSED.
