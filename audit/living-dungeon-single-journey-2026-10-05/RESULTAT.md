# Living Dungeon – én hovedreise

Dato: 5. oktober 2026.

**Status:** Spillkode `75abc84` er publisert på delveworn.app. Endelig produksjonsbygg besto; hovedreise og originalarkiv svarte HTTP 200 før promotering. Domenet er bekreftet READY/production på `dpl_EZMDHGAkWQso4wfUbHBatuugzjmY`. Offentlig nettleserkontroll besto 53 tilfeller med én bevisst utelatt mobilinstans av en desktopprøve.

## Brukerens beslutning

Brukeren ba om én bra journey, ikke flere parallelle journeys. Dette er en eksplisitt produktbeslutning om å samle spillet. Den overstyrer tidligere planformuleringer om å beholde kampanjen som en valgfri variant frem til en sammenlignende menneskeprøve. Det er ikke et nytt testbevis for at kampanjen er mer engasjerende.

Én hovedreise skal videreutvikles: den eksisterende elleveromskampanjen med Milo–Thud-tråden, spillerens egne løsninger, frivillige forgreninger, retur og korte avslutninger. **Spillerens kreativitet skal forbli sentral.** Nye forbedringer skal inn i denne reisen, ikke introduseres som flere konkurrerende spillvalg.

## Hva som er endret

- `/living-dungeon` åpner den eksisterende kampanjen. `/living-dungeon/campaign` er en kompatibel aliasadresse med samme lagringsnøkkel; dette er ikke to spill.
- Hjemmesiden og installasjonssiden bruker én hovedknapp: Start your journey eller Continue your journey, basert på kampanjens egen lagring. Eldre lagringer overtar ikke hovedknappen automatisk.
- `/living-dungeon/journeys` er nå **Saved games**, med én knapp til dagens spill og en lukket **Earlier saved games**-liste. Bare historiske plasser som faktisk finnes på enheten vises. Ingen nye tilbud om å starte korte, lange, Heart-, test- eller øvingsvarianter.
- Den opprinnelige fire-romslagringen åpnes på `/living-dungeon/archive/original` med den opprinnelige nøkkelen. Gamle direkte adresser forblir tilgjengelige for kompatibilitet.
- Hovedspillet beskrives ikke lenger som en separat testreise. How to play og Help forklarer det samme spillet spilleren er i.
- Arkivet finner også eldre taktiske og enkeltromsversjoner uten å importere eller kjøre deres spillmotorer for å kontrollere tilstedeværelse.

## Lagring og kompatibilitet

Ingen lagring konverteres eller omtolkes. Kampanjen beholder `delveworn:journey-campaign:v1`; originalen beholder `delveworn:journey:v1`. Historiske versjoner, nøstede videreføringer, komprimerte journaler, avslutningskopier og uleselige strenger beholder sitt innhold. En tom streng regnes som eksisterende data, ikke som tillatelse til å erstatte den.

Inngangssiden leser bare tilstedeværelse. Ingen historisk lagring skrives ved åpning, og første kampanjehandling skriver bare kampanjens egen plass. En uttrykkelig handling i originalarkivet skriver fremdeles bare originalens plass. Felles kontroll for endringer fra andre faner gjelder også mellom hovedadressen og aliaset.

Sikkerhetskopiens eksisterende format er bevart: dagens sammenhengende reise, de støttede tidligere sammenhengende reisene, øvingsplasser og avslutninger. De eldre taktiske og enkeltromsprototypene er synlige i arkivet, men er ikke lagt til dette eksportformatet. Deres opprinnelige nettleserdata skal beholdes.

## Kontrollbevis

**23/23 enhets- og overføringstilfeller besto**, også etter siste endring av kampanjens visningsnavn til The Living Dungeon og lenke til hovedadressen i sikkerhetskopioversikten. De dekker kampanjeinngang, hver historisk plass, tomme og uleselige verdier, utilgjengelig lagring, delvis lesefeil, gamle formatversjoner, nøyaktig filkopiering og konfliktvern. [Første logg](evidence/entry-transfer-unit.log) · [endelig kontroll](evidence/entry-transfer-unit-final.log). TypeScript og endelig avgrenset ESLint besto: [typer](evidence/types.log) · [lint](evidence/lint-final.log). Lokalt produksjonsbygg besto før den siste rene navn-/lenkejusteringen: [bygglogg](evidence/build-local.log). Endelig kandidatbygg besto med siste navn-/lenkejustering: [Vercel-bygglogg](evidence/deploy.log). Nye filer og siste justering besto også [egen lintkontroll](evidence/lint-new-files.log).

**73 unike lokale nettlesertilfeller besto** i desktop Chromium og smal WebKit:

| Gruppe | Resultat | Bevis |
| --- | --- | --- |
| Første hovedgruppe | 50 bestått, 1 feil, 1 bevisst utelatt mobilinstans | [Opprinnelig logg](evidence/browser-initial.log) |
| Tilpassede inngangs-/kompatibilitetsprøver | 21 bestått, 1 bevisst utelatt mobilinstans | [Adapterlogg](evidence/browser-adapters.log) |
| Skriving gjennom originalarkivet | 2 bestått | [Original-logg](evidence/browser-original-write.log) |

Den første feilen var en utdatert layoutprøve som fortsatt målte den gamle Heart-/legacy-åpningen som dagens inngang. Prøven ble rettet til den kanoniske åpningen og besto i adaptergruppen. Ingen produktendring ble gjort bare for å tilfredsstille den utdaterte forventningen. De to skip-markeringene er samme bevisst desktopavgrensede tilfelle kjørt i to grupper, **én unik utelatt mobilinstans**. Den rettede desktopprøven inngår i de 73 beståtte; feil og skip skal ikke telles som egne vellykkede kontroller.

En endelig samlet omkjøring av de fire berørte nettleserfilene besto **53/53 kjørte tilfeller**, med én tilsiktet desktopavgrenset mobilinstans utelatt. Ingen feil gjenstår i denne kjøringen: [endelig lokal logg](evidence/browser-final.log). Disse tilfellene inngår i de 73 unike kontrollene ovenfor og skal ikke summeres som nye tilfeller.

Prøvene bruker separate syntetiske lagringer. API-er er avskåret eller simulert; ingen betalende AI-, TTS- eller transkripsjonsprøver og ingen av brukerens faktiske lagringer er brukt. Kontrollen omfatter også direkte bokmerker, alias, kryssfaneendringer, installert romvisning, sikkerhetskopi/konflikt, smal skjerm og stor tekst.

## Visuell kontroll

Root har inspisert de lokale bildene av ny inngang på desktop og mobil, Saved games, større tekst, installert liggende visning etter restore og den kanoniske åpningen. Det er ikke påvist horisontal overflow i de kontrollerte arkiv-/installasjonsbildene. Mobilens eksisterende situasjonstekst over rommet er beholdt; pakken utvider ikke omfanget til en ny mobillayout.

- [Fersk desktop](screenshots/fresh-desktop.png)
- [Fersk mobil](screenshots/fresh-mobile.png)
- [Saved games på tom mobilenhet](screenshots/saved-games-empty-mobile.png)
- [Bevarte lagringer på desktop](screenshots/saved-games-existing-desktop.png)
- [Saved games med stor tekst på smal mobil](screenshots/saved-games-large-text-mobile.png)
- [Kanonisk desktopåpning](screenshots/current-opening-desktop.png)
- [Installert liggende visning etter restore](screenshots/installed-restored-landscape.png)

Første offentlige skjermbilde ble tatt før romgrafikken var ferdig lastet. Skjermbildeprøven er derfor strammet inn med eksplisitt bildekontroll. **2/2** offentlige etterkontroller besto; root har visuelt kontrollert ferdig innlastet rom, figurer og portretter på begge profiler samt endelig installasjonstekst. Dette endret bare testen og krevde ingen ny produktpublisering. [Kontrollogg](evidence/browser-public-visual.log) · [offentlig desktop](screenshots/public-fresh-desktop.png) · [offentlig mobil](screenshots/public-fresh-mobile.png) · [endelig installasjonsside](screenshots/public-installed-restored-landscape.png). De to tilfellene inngår i den offentlige gruppen på 53 og telles ikke i tillegg.

## Publisering

- Lokalt produksjonsbygg: **BESTÅTT før siste rene navn-/lenkejustering**.
- Endelig kandidatbygg: **BESTÅTT** – [bygg og opplasting](evidence/deploy.log).
- Publisert spillkode: `75abc84`.
- Deployment: `dpl_EZMDHGAkWQso4wfUbHBatuugzjmY`, `https://delveworn-5e43ypbig-crypto-mickle.vercel.app`. [Promotering](evidence/promote.log) og [delveworn.app READY/production](evidence/production.log). Hovedinngang og originalarkiv svarte HTTP 200 før promotering.
- Offentlig nettleserkontroll: **53 bestått, én tilsiktet utelatt mobilinstans av en desktopprøve** – [offentlig logg](evidence/browser-public.log). Ingen testfeil. Samme tilfeller som endelig lokal gruppe; ikke 53 nye unike prøver.

## Begrensninger og neste steg

Dette samler produktet og bevarer progresjon. Det beviser ikke at mennesker blir mer oppslukt. Fysiske iPhone-/mikrofon-/høyttalerprøver, hørbar Marin/romlyd, akustisk ekko, VoiceOver og faktiske førstegangsspillere er fortsatt uutført. Marin, modeller og kvoter er uendret. Ingen ekstra utviklingsønskeliste er opprettet.

Den tekniske leveransen er publisert og funksjonskontrollert. Videre står de eksisterende menneske-/utstyrsprøvene og avklaring av tidligere ukjent betalt API-forbruk igjen. Menneskeprøven skal vurdere dagens ene hovedreise; det tidligere kravet om å velge mellom parallelle standard- og kampanjeprodukter er overstyrt av brukerens beslutning.
