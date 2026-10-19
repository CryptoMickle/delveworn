# Veggmontert steinverk i Living Dungeon — 19. oktober 2026

**Publisert og offentlig kontrollert:** `95128e9`, `dpl_ApWcXKMfo3XHhT5pp29b2EnZWqfL`, READY/production på [delveworn.app](https://delveworn.app/living-dungeon). [Publisert identitet](PUBLISHED.json).

## Hva som er endret

Den knusbare ytterveggen og steinansiktet er festet visuelt til Watch Rooms faktiske bakvegg. Grafikken passer under taket og over gulvet både før og etter åpning/brudd. Den gamle store svevende skyggen er fjernet; steinfargene er varmere og dempet, og de ytterste bildekantene tones inn i rommets murverk. Det er de to aktuelle faste steinobjektene som er endret, ikke en nytegning av alle spillets gjenstander.

Fast steinverk behandles ikke lenger som løse gulvmaterialer: navn og trykkflater beholdes også på mobil og under gange. Inspeksjonen beskriver «Back wall». Verktøyanimasjoner treffer den nye synlige steinflaten, og festede tau følger de gjengitte objektene.

Dette er en presentasjonsretting. `discoveryPositions`, navigasjonens gulvgeometri, gamle journalhandlinger og lagrede aktørposisjoner beholdes. Ingen nye rom, regler, forbruk, API-modeller eller talemodeller er lagt til. Bildefilene er uendret; innfellingen skjer i visningen.

## Kontrollbevis

- Første relevante discovery-/lagrings-/rutegruppe: 86/86, exit 0 i fanget verktøyutdata. Den ble kjørt før den siste rent visuelle verktøyankringen. Endelig scene-/samhandlingsgruppe: 16/16 i `unit-final.log`; disse overlapper første gruppe og summeres ikke til et kunstig totaltall.
- Endelige lokale produksjonsbygg-prøver: 12/12 i én kjøring, `browser-local-final.log`. Fire tilfeller (intakt/åpnet × sidevisning/romvisning) på desktop Chromium, liten stående WebKit-mobil og liggende WebKit-mobil. Geometri, synlige etiketter, faktisk pekerinspeksjon under ekte, testpauset gåanimasjon, omlasting og bevarte andre lagringsplasser kontrolleres. Ingen game-API-kall.
- Første nettleserkjøring: 11/12. En kort gåtur var avsluttet før Playwrights klikk returnerte. Spor og feil er beholdt. Den endelige testen pauser den faktiske native ruteanimasjonen ved oppstart, og beholder vanlig gulvklikk, inspeksjon og lagringskrav. Produksjonens gangtid er ikke endret.
- Typekontroll, avgrenset lint og produksjonsbygg består. Første bygg fant en typefeil i den nye testen; den og den opprinnelige byggloggen er bevart som `build-first.log`. Nexts genererte rutetyper ble gjenopprettet av ordinært bygg.
- Root og egen visuell reviewer har sett faktisk lastede bilder i Chromium og WebKit. Begge objekter ligger i bakveggen uten ugjennomsiktig bildeboks eller et nytt veggparti på gulvet. Spilleren kan naturlig dekke deler av den knuste åpningen ved nærkontakt; dette er ikke endret til en ny skuespillerplassering.

[Kontrolloversikt](CHECKS.json), [kildehasher](SOURCE_HASHES.json). Ingen betalte AI-, transkripsjons- eller taleforsøk, og ingen brukerlagring er åpnet. Fysisk iPhone, mikrofon, hørbar lyd, VoiceOver og menneskelig innlevelse er ikke kontrollert i denne grafikkpakken.

## Offentlig etterkontroll og avgrensning

Samme 12/12 består på det publiserte domenet i én kjøring, `browser-public.log`. Dette er overlappende etterkontroll, ikke 24 ulike nettlesertilfeller. Root har også sett ferske offentlige bilder av intakt og åpnet/brutt tilstand på desktop og emulert mobil. Vercel bekrefter hoveddomenet til riktig kandidat, READY/production; byggtiden oppgis som 1m 17s. En enkelt avgrenset feil-loggkontroll for siste ti minutter returnerte ingen loggposter. Drains/overvåkingsoppsett er ikke undersøkt eller endret. Dette er ikke en garanti mot fremtidige feil.

Denne avgrensede rettingen er ferdig. Tidligere åpne oppgaver om malt forkledning, småmobilens fakkeltekst og faktisk menneske-/utstyrsprøve står separat; ingen ny generell grafikkønskeliste eller ekstra betalte prøveforsøk er startet. Midlertidig testkonfigurasjon, lokal TLS-proxy og tilhørende sertifikat/nøkkel er fjernet etter kontroll.
