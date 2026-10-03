# Living Dungeon: avslutning av den avgrensede tekniske planen

Arbeid 3.–4. oktober 2026. **Status: publisert og ferdig kontrollert. Den avgrensede tekniske planen er avsluttet.** Kilde `c65c93afdd7b9fa45fd94f922ff149bc82135a78`, deployment `dpl_7JF5TKNkjJPQJ9gfWSKtacKkHVmA`. Kandidaten er READY og promotert; direkte oppslag på delveworn.app bekrefter samme ID.

## Konkrete endringer

- Milo støtter en konkret valgt reparasjon på stedet. Verktøyet og delen beholdes; soloarbeid er fortsatt gyldig. «Stay beside me» gir faktisk nærhet før neste samhandling, inkludert samtaler og delegert portåpning.
- Echo begrunner forhandling ut fra faktisk lokal port, allerede oppfylt betaling og rapporter som virkelig er levert. Ingen skjult allvitenhet eller ekstra obligatorisk avgift.
- Thud har en faktisk vei hjem etter invitasjon: gjennom Heart-passasjen eller en fungerende manuell/vannkraftdrevet heis. Åpning på avstand frigjør eller flytter ham ikke. Lånte ting blir igjen; montert utstyr forblir montert.
- Sluttøyeblikket forteller om Milo faktisk er med, venter eller er hjemme, og om Thud kom ut. Aktuell Works-veiledning hevder ikke at vannet stiger med en timer som ikke finnes. Historisk reisetekst bevares for nøyaktig gjenspilling.
- Spilleren kan slire sverdet, med malt grafikk i begge gangretninger. Et senere sverdhugg trekker det innen samme kampturn. Sliring lover ikke fred og stanser ikke pågående angrep.

## Kontrollgrunnlag

Nye handlinger er uttrykkelig nye hendelser som tidligere ble avvist; gamle aksepterte handlinger får ikke nye mekaniske følger. 27 historiske verdens-/minnepar er identiske i den lokale sammenligningen. Nye forløp kontrollerer faktisk JSON-gjenlasting og arkivkomprimering. Brukerlagringer er verken lest eller endret.

Samlet Journey-regresjon gjennomførte **867 tilfeller: 866 bestått og én reell presentasjonsfeil**. Avreiseinvitasjonen hadde fjernet seletøyets faktiske monteringssted fra currentGoal. Den ene linjen er rettet uten endrede testforventninger; hele eksisterende chapter-description-filen består etterpå **8/8**. Dette er målrettet etterkontroll, ikke en påstand om en ny samlet 867/867-kjøring. Full TypeScript, målrettet lint og Vercel-produksjonsbygg består. Kandidaten er `c65c93a`, `dpl_7JF5TKNkjJPQJ9gfWSKtacKkHVmA`.

Åtte forskjellige nye nettlesertilfeller består på Chromium og liten iPhone-WebKit (fire per nettleser). De viser Milo før reparasjon, Milo før kanalstenging, faktisk Thud-avreise/avslutning og sverdstilling/gange/angrep. Første samlede kjøring hadde tre feil i nye testers timing/selektor/klikkkoordinater. Disse ble rettet og kontrollert på nytt; ingen spillfeil ble ignorert. Ett elementskjermbilde av et langt mobilpanel ble klippet utenfor viewport; mobilbevis tas derfor som faktisk viewport.

Den sammenhengende v16-prøven har 35 lagrede forespørsler og ti kontrollpunkter fra Gary til overflaten via Heart. Den følger lånt hammer gjennom reparasjon, retur, gave og senere betaling, og sjekker eierskap, rapporter, personer, fysiske deler og minne. Kontrollerte kast gjør dette til en teknisk prøve, ikke en blind menneskelig spillerprøve.

Modeller, Marin og kvoter er uendret. Samtidighetstesten simulerer provider/rate-lager og kan ikke brukes som målt kapasitet for produksjonsspillere. Reell AI-kontroll består **3/3 primærforespørsler med 3 provider-kall**: en ny engelsk formulering for Milo-støtte, sliring + nærhet + samtale, og lokal invitasjon til Thud. Faktiske tilfeldige kast er lagret (1, 9, 54). Utført motorutfall og rekkefølgen i rommet er kontrollert, ikke bare at svaret har riktig handlingsnavn. Ingen ny tolking eller omkast var nødvendig. De faktiske svarene og kastene er fanget i `frontend/tests/fixtures/plan-closeout-live.json`; tre nye gratis regresjoner består **3/3**, med identiske verden-/minnehasher etter gjenlasting. Budsjettet er lukket i BUDGET.md. Ingen nye TTS-kall er planlagt. Illustrasjonen brukte ett separat innebygd bildekall, dokumentert i ASSET.md.

## Avslutning av planens betingede og manuelle deler

LD15s eksisterende kampalternativer og varslede agenda består den konkrete samspillkontrollen. Nye generelle fiendetaktikker, to startvarianter (LD16) og en ny motor for stopp mellom allerede utførte delhandlinger (LD17) velges ikke i denne runden: de innfangede spillerprøvene begrunner ikke disse systemene. Dette er dokumenterte beslutninger, ikke uferdig obligatorisk kode.

Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og prøver med faktiske mennesker står fortsatt uutført. Simulerte spillerroller kan avdekke logiske brudd, men beviser ikke at spillet er gripende for mennesker.

## Utgivelse og tilbakeføring

Eksakt kandidat- og produksjonskvittering ligger i release.json. Etter promotering består **16/16** offentlige kontroller av Milo, Thud, sverdstilling, portbetaling og Echo-rapportering, samt **4/4** separate køkontroller på Chromium og liten iPhone-WebKit. Ingen sidefeil eller utilsiktet endring av de seks beskyttede syntetiske lagringsplassene ble funnet i de nye forløpene. Utvalgte offentlige mobilbilder er visuelt gjennomgått. Den avgrensede feilloggspørringen for denne deploymenten returnerte ingen feiloppføringer; dette er ikke et generelt oppetids- eller kapasitetsbevis. Den gamle nattutviklingsautomasjonen er kontrollert og står allerede PAUSED. Ingen ny automasjon er opprettet. Dersom en feil oppdages etter publisering, behold lesestøtte for de nye assist-repair-, sword- og help-home-hendelsene. En eldre build uten den støtten er ikke en trygg generell tilbakeføring for spillere som allerede har brukt de nye handlingene; bruk en korrigerende utgivelse eller en kompatibel tilbakeføring. Ingen automatisk nedgradering eller omskriving av lagringer.


## Gjenværende arbeid

Ingen obligatoriske tekniske leveranser står igjen i denne avgrensede planen. LD01/LD11s menneskelige vurdering og LD19s fysiske enhets-/talekontroller er uutført. Betingede nye systemer er vurdert og ikke valgt, slik CONDITIONAL_REVIEW.md dokumenterer. En ny utviklingsrunde bør bygge på konkrete menneskelige spillobservasjoner, ikke automatisk forlenge listen. Brukerlagringer er ikke åpnet eller brukt; lokale testserveren er stoppet etter kontrollene.
