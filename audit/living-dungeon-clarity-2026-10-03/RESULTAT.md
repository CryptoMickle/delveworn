# LD02–LD05 teknisk kontroll, 3. oktober 2026

Kandidat; publiseringsbevis føres separat etter faktisk kontroll.

- LD02: 24 fokuserte utfalls-/taletester og 32 eksisterende AB-/bygg-/avtaletester bestått. Faktisk sluttilstand styrer kortutfallet; journalen og reglene er uendret.
- LD03: se ../living-dungeon-playback-2026-10-03/ for beregnede og målte tider, fysiske forløp og kontroll av avspillingsvalg.
- LD04: 18 før-/etterhistorikker har identiske verdens- og minnehasher. Den vekslende parprøven gir også identisk kontekst for alle ni tilfeller. Fem målinger per variant, 120/500/1000 handlinger, versjon 4/11/15. Medianene er 22–48 prosent lavere i denne syntetiske lokale prøven. Samtidig maskinlast gjør dette til et lokalt sammenligningsgrunnlag, ikke et løfte om responstid eller kapasitet.
- Motorregresjon: første kjøring 103/104; den ene feilende forventningen er bevist feil også mot original HEAD. Den gjaldt allerede tillatt siste avreise i en byggesekvens. Forventningen er rettet; hele den aktuelle filen består 13/13. Ingen produktendring for å skjule testen.
- LD05: 53 forskjellige nettlesertilfeller bestått, én desktopkontroll utelatt på mobil, fire inngangsenhetstester bestått. Første avstandsfeil og historisk Bound-forventning er rettet og kjørt igjen.
- Samlet utfall/taleklokke: 8/8 på Chromium og WebKit med simulerte providere. Typekontroll og målrettet ESLint bestått.
- Desktop og mobilvalg visuelt kontrollert. Egen tom lokal nettleserfane brukt; ingen produksjonslagring lest eller endret.

Ingen nye betalte AI- eller talekall. Ingen modell-, Marin- eller kvoteendring. Fysisk iPhone, mikrofon, hørbar lyd, VoiceOver og menneskelig spillprøve er uutført. Disse testene beviser korrekt og raskere gjennomføring, ikke at spillet er mer spennende for mennesker.

## Publisert kontroll

Kilde `3f64e3c`, deployment `dpl_HhhovpzN947Udgyxu27FZ8HFa8Eg`, promotert til delveworn.app. Produksjonsbygg og typekontroll bestått; 23 nettlesertilfeller bestått, én kun-desktopkontroll utelatt på mobil. Reisevelgeren er også visuelt kontrollert i separat nettleserfane. Første bygg manglet audit-importen; baseline er flyttet inn som testfixture og ny kandidat bestod. Se release.json.
