# Rettede åpne funn — 6. oktober 2026

Publisert spillkode **`c45b19c`** på **delveworn.app**, verifisert READY/production til `dpl_fXEzDcvsTMfVDAuPtMugmMkWixsk`. Den separate produksjonskandidaten besto før promotering, og den samme versjonen besto offentlig etterkontroll. [Publiseringsbevis](PUBLISHED.json) og [grupper/overlapp](CHECK_GROUPS.json).

## Faktisk spillendring

Rutinearbeid med eksisterende materialer hadde unødvendig lang visning. Vellykket avstiving, tilkobling og frakobling med faktiske materialer får 1000 ms i stedet for 1800 ms. Alle eksisterende hendelser, ruter, rombilder, utførte utfall og sluttposisjoner er beholdt. Portåpning/lukking, reparasjon, håndover, kamp, avslag, rapporter og dialog har uendrede varigheter. Lyd og animasjon følger den samme sentrale klokken; pause og hastighetsbytte beholder bevegelsesfasen.

Det eksisterende materialbytteforløpet i Flooded Works gikk lokalt fra **8378 → 6733 ms** på desktop og **8419 → 6816 ms** i liten WebKit-profil. På offentlig versjon ble **6733 ms / 6828 ms** målt. Dette er normal animasjon ved 1× og faktisk nettleserklokke, med simulert nettverk. Ingen AI-API-tid eller menneskelig responstid er målt. [Alle før/etter-/kandidat-/offentlige prøver](TIMING_ALL.json).

Beregnet hendelsestid går fra 8275 til 6675 ms: **19,33 %** mindre enn forrige aktuelle versjon, og **31,99 %** under den frosne opprinnelige referansen på 9815 ms. Den eldre 30 %-grensen er beholdt. Det er ikke en påstand om 32 % forbedring fra forrige publiserte spill eller om universell veggklokkeforbedring. [Avgrensning og før-feil](PLAYBACK.md).

## To feil i testkontrollene

Den lagrede reparasjonstesten forventet en gammel hendelsesindeks. Den faktiske riktige rekkefølgen er Milo støtter → spilleren reparerer → porten åpnes. Testen kontrollerer nå denne rekkefølgen og at porten er reparert, men fortsatt lukket, ved reparasjonssteget. Historisk fixture er byteidentisk; alle eksakte verden-/minne-/rom-/omlastings-/eier-/turkontroller er beholdt. Dette er en testretting, ikke en endring i gammel lagring eller reparasjonsmotor. [Forklaring](REPAIR_REGRESSION.md), [SHA-bevis](repair-fixture-preservation.json).

Fire nettleserfeil kom fra at taleproben også telte romlyd og effekter som tale. Proben følger nå Tillys separate lydkontekst gjennom hennes eksisterende monoopplåsing ved 24 kHz. Romlyd er fortsatt aktiv. Alle krav til forsinkede pakker, eksakt antall prøver, kontinuitet, avbrudd, replikkrekkefølge og utelatte rollemerker er beholdt. Ingen produksjonstale er endret. [Feilen og rettingen](VOICE_PROBE.md).

## Kontrollbevis

- **52/52** relevante enhets-/integrasjonstester består, inkludert tre nye materialtempo-kontroller. [Logg](unit.log).
- **14 distinkte lokale nettlesertilfeller** er kontrollert på endelig versjon: åtte upåvirkede bilde-/tempo-/kontinuitetstilfeller fra første kjøring, fire korrigerte taleprobetilfeller og to replikkrekkefølgeprøver med endelig probe. Den opprinnelige **10/14**-loggen er beholdt; dette er ikke én samlet lokal 14/14-kjøring.
- **14/14** på kandidaten og de samme **14/14** på delveworn.app består. Kandidat/offentlig er overlappende etterkontroll, ikke 28 nye tilfeller. Chromium 1365×900 og WebKit 320×568. [Kandidatlogg](browser-candidate.log), [offentlig logg](browser-public.log).
- Typekontroll, lint for de fem endrede kilde-/testfilene og produksjonsbygg består. Endelig taleprobe er inkludert i siste type-/lintkontroll.
- Eksakt historisk staged-turn-hash og verdens-/journal-/lagringskontroller består. Alle åtte før/etter-målinger har samme resulterende verdenshash. Ingen ekte brukerlagring er lest eller skrevet.

De to tidligere dokumenterte feiltilfellene fra den historiske 1365/1367-kjøringen er rettet og består målrettet. Den brede kjøringen er **ikke kjørt på nytt**; historikken er ikke omskrevet til 1367/1367. Tidligere publiserte oppbevarings-, gnuplassering- og mobilreturrettinger fra `ca36491` er ikke levert eller telt på nytt.

## Visuell kontroll og grenser

Root har sett faktisk offentlig mobilreparasjon og desktoputfall. Separat reviewer har kontrollert lokal, kandidat- og offentlig grafikk; offentlig gjennomgang er registrert i [PUBLIC_VISUAL.md](PUBLIC_VISUAL.md). Utvalgte byteidentiske bilder: [mobilreparasjon](visual/public-repair-mobile.png), [desktopforberedelse](visual/public-preparation-desktop.png), [sluttutfall](visual/public-finished-desktop.png), [pauset mobil ved 2×](visual/public-pause-mobile.png). [Filbevis](VISUAL_MANIFEST.json).

Milo og spilleren står innen rekkevidde av rampen, og arbeidet tilskrives riktig figur. På minste mobilprofil avkortes den siste verktøybevaringssetningen i avspillingsfeltet; faktisk arbeid og verktøy er lesbart, og fullt lagret utfall finnes nedenfor. Lagret sluttutfall er fortsatt synlig mens en tidligere animasjonsramme pauses; dette eksisterende skillet er beholdt. Bilder ved støtte/reparasjon viser en lukket port; senere åpning er kontrollert semantisk, ikke påstått bevist av et manglende åpningsbilde.

Alle browser-profiler er egne syntetiske lagringer med simulerte planner-/talesvar. **Ingen betalende AI-, tale- eller transkripsjonskall.** Motor, lagringsformat, modeller, Marin, kvoter, finansieringsvalg og automasjonen er uendret. Midlertidig kandidatcookie og lokal TLS-nøkkel/-sertifikat er slettet; egne lokale servere er stanset. Ingen autentiseringsdata eller beskyttede browsertraces er med i bevispakken.

Fysisk iPhone, mikrofon, hørbar Marin/lydeffekter, VoiceOver, TV og førstegangsspiller/innlevelse er fortsatt **uutført**. Malt påkledd forkledning er en eksisterende forbedringsrest, ikke en påvist blokkering rettet her. Denne pakken lukker de reproduserte åpne program-/testfeilene; neste eksisterende kontroll er faktisk Voice play og observasjon av en førstegangsspiller. Ingen ny ønskeliste eller åpning av betalt prøveramme.
