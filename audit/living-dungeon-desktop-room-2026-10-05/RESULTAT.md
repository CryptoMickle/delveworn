# Desktop-romvisning – 5. oktober 2026

Brukerens ultrabrede skjermbilde viste en liten romflate, store tomme sidefelt og små knapper langt fra handlingen. Bestillingen gjelder de første fire anbefalte forbedringene: mer romhøyde, en tilstøtende lesbar sidekolonne, separat tekststørrelse og roligere betjening med tilgjengelig Tilly/opplesningstekst. Nytt kamerafølgesystem eller omtegning til ultrabred romgrafikk inngår ikke.

## Endringen

Spillkode: `601375d`. Desktop fra 1100 × 601 CSS-piksler får rommet og sidekolonnen i samme skjermflate. Naturlige bildeproporsjoner beholdes; Fit viser hele rommet. Sidekolonnen samler romstatus, faktiske tilgjengelige forbindelser, siste utfall, Tilly, skriving, ting, journal og reise. Paneler og førsteinnføring åpnes i kolonnen. View samler kamera/fullskjerm/Page view og Interface size → Standard/Large. Tekstvalget lagres separat fra spillet og endrer ikke kamerazoom.

Advarsler og feil vises før rommålet. En aktiv Tilly-replikk har eget tekstfelt mens hun snakker, slik at rommålet ikke skjuler den. Stop er tilgjengelig mens en forespørsel eller avspilling pågår, også etter at skrivepanelet lukkes. Reisemålsoversikten åpner eksisterende reisevalg og utfører ingen reise selv.

## Kontroll

- 49 unike lokale nettlesertilfeller består: 18 desktop Chromium, 10 desktop-størrelser i WebKit og 21 mobile WebKit-tilfeller. WebKit-prosjektets navn er small-iphone-webkit, men desktop-testene setter eksplisitt desktop-størrelse; de er ikke fysisk iPhone-bevis.
- Størrelser 1365 × 900, 1920 × 1080 og 3440 × 1440 kontrollerer hele rommets proporsjoner, minst 96 % av mulig plass etter sidekolonne og avstander, lesbar situasjonstekst og tilgjengelige personer/ting.
- 1100 × 601 med Large og langt utfall, 200 % tekst, bevart utkast, gjenåpning, panelbytte og separat lagringspreferanse er kontrollert.
- Old Lift bruker en separat syntetisk lagring. Faktiske ruter kan leses og åpnes uten å endre tur, verden eller reisestatus.
- Syntetiske tale- og AI-svar kontrollerer teksting, Stop og forsinket avbrutt svar. Betalte tjenester er blokkert i testene.
- TypeScript, berørt lint og produksjonsbygg består. Uavhengig kildekodegjennomgang fant ingen gjenværende blokkering etter retting av panelhøyde, varslingsrekkefølge og Stop-tilgang.
- Root har visuelt kontrollert desktop, Large/skriving, førsteinnføring og Old Lift. In-app nettleserkonsoll viste ingen feil ved sluttkontrollen.

Førsteforsøkene fanget for lite panelrom på lave skjermer. Produktet ble rettet slik at paneler og introduksjon bruker begge midtradene. Geometriprøven ble rettet for faktiske 16 px marger/mellomrom og 1 px ramme; den krever fortsatt minst 96 % av tilgjengelig plass. En lang dialogfixture ble kortet ned til motorens eksisterende lengdegrense. Sluttloggene ovenfor er etter disse rettingene.

## Bevis

- [Før, 3440 × 1440](desktop-before-3440.png)
- [Etter, 3440 × 1440](desktop-after-3440.png)
- [1920 × 1080](desktop-after-1920.png)
- [Large](desktop-large.png)
- [Old Lift](desktop-old-lift.png)
- [Kort desktop med Large](desktop-short-large.png)
- [200 % tekst](desktop-200-percent.png)
- [Syntetisk aktiv tale](desktop-synthetic-voice.png)

## Grenser

Ingen brukerlagring er åpnet eller skrevet. Spillmotor, modeller, Marin og kvoter er uendret; ingen betalte AI-/talekall. Den faktiske Safari-/iPhone-fullskjermopplevelsen, fysisk mikrofon, hørbar tale, VoiceOver og menneskelig innlevelse er ikke testet. Simulerte API-resultater beviser grensesnittets reaksjon, ikke faktisk lydkvalitet.

Et ultrabredt vindu har fortsatt sideareal når hele det smalere rombildet beholdes uten strekk eller beskjæring. Den nye sidekolonnen bruker noe av dette arealet og knytter betjeningen til rommet.

Neste avgrensede designoppgave i arbeidsplanen er fortsatt Watch Room-ankomsten og Garys faktiske mulighet til å låse opp Milo. Denne leveransen hevder ikke å ha løst engasjementet i åpningen.

## Publisert og kontrollert

`601375d` er publisert på [delveworn.app](https://delveworn.app/living-dungeon) via `https://delveworn-2zpvawpqy-crypto-mickle.vercel.app`, deployment `dpl_GxxdjCjrWaY4GghCBQ98tABcaN7r`. Vercel inspect av domenet bekrefter READY / production. Kandidaten svarte HTTP 200 før promote. Første deploy svarte Not authorized; whoami og project inspect bekreftet riktig konto/prosjekt, og ett identisk nytt forsøk lyktes. Ingen tilgangs- eller miljøinnstilling ble endret.

**62 offentlige nettlesertilfeller består**, fordelt på Chromium og WebKit. Dette omfatter de 10 desktoptilfellene, 13 mobile liggende tilfellene, fem fullskjermtilfeller og tre rommodusforløp i hver nettlesermotor. Brukerens virkelige lagringer inngår ikke. Root har visuelt vurdert ferdig lastet offentlig [1920 × 1080](public-desktop-1920.png), [Large](public-desktop-large.png), [Old Lift](public-old-lift.png), [aktiv syntetisk tale](public-synthetic-voice.png) og [mobil WebKit](public-mobile-landscape.png). Ingen produktkode ble endret etter publisering.

Publiseringslogger, lokal kontroll og offentlig kontroll er lagret sammen med rapporten. Fysisk iPhone, mikrofon, hørbar tale, native fullskjerm på brukerens faktiske maskin, VoiceOver og førstegangsspiller er fortsatt uutført.
