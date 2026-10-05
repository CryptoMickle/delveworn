# Living Dungeon: flere handlinger fra én beskjed

## Publisert 5. oktober 2026

Spillkode **56cb8a9** er READY/production på [delveworn.app](https://delveworn.app). Utgaven er `delveworn-p55kdnaai-crypto-mickle.vercel.app`, `dpl_Aj3V79JEijeCiBbjxQa1LKk8GsGU`. Kandidaten svarte HTTP200 før domenet ble flyttet; domenets inspeksjon bekrefter samme utgave. Last spillsiden på nytt for den nye klienten.

En beskjed som “Take Gary’s key, free Milo with it, and leave with Milo” kan nå bli en ordnet kø. Tilly tolker første handling og returnerer senere intensjoner som tekst. Bare første handling kan utføres nå; neste tolkes mot de faktiske eiendelene, personene og utfallet etter den forrige. Dette bruker samme tolkeforespørsel som før for første steg, ingen separat planleggerforespørsel. Senere steg trenger egne tolkinger; ingen påstand om redusert API-latens er gjort.

Den nummererte køen vises i rommet og i skrivepanelet på desktop og mobil. Ventende handlinger kan redigeres, fjernes, pauses eller tømmes. Ett samlet ønske har opptil fem handlinger; eksisterende kø har opptil fem ventende ideer. Dersom en ny plan ikke får plass, beholdes den opprinnelige forespørselen og eksisterende ideer, og ingen handling i den nye planen utføres. Ingen stille avkutting.

## Utførelse, valg og avbrudd

- Neste steg venter på romavspilling og opplesning. Vanlig vellykket videreføring krever ingen ny turbekreftelse. En syntetisk talebeskjed fullfører alle tre steg uten mer tale eller trykk.
- Mislykkede forsøk, mottilbud, spørsmål, skifte av tilnærming, skjult fane og avbrudd pauser køen. Et vellykket muntlig mottilbud innebærer ingen aksept av NPC-ens vilkår. Etter et spørsmål svarer spilleren og velger Resume queue når planen skal fortsette.
- Tale gir Pause queue, Resume queue, Clear queue og Show queue som lokale kommandoer. Talestart stanser videre utsending straks, før transkripsjonen kommer. En forsinket avbrutt tolkning kan verken utføre eller opprette nye køsteg.
- Avklaring beholder kun den validerte første handlingen som uavklart samtalekontekst. En køfortsettelse kan ikke gjenopprette hele den tidligere planen og legge til duplikater.

Modellen skiller egne mål fra én kreativ samhandling. En setning om bjelle, duk og tau skal fortsatt kunne være én konstruksjon; et spørsmål om nøkkel og Milo er én samtale. Et låneformål som “so I can free Milo” innebærer ikke automatisk en ordre om å frigjøre ham. Kilden til første handling, betingelser, reparert rekkefølge og identifiserbare for tidlig utførte nøkkel-/frigjørings-/reiseeffekter kontrolleres. Disse kontrollene er avgrensede; den generelle oppdelingen av senere intensjoner avhenger fortsatt av modellen.

Kømetadata ligger utenfor Proposal og lagringsformatet. Gamle lagringer får ingen nye handlinger ved avspilling. Allerede åpne eldre klienter som ikke annonserer køstøtte beholder historisk svarform og komplette forslag. De får ikke et delvis forslag med uleselige, tapte fremtidige steg. Køen lagres ikke og tømmes ved omlasting; eksisterende faktisk utførte handlinger består.

## Kontrollbevis

| Kontroll | Resultat | Bevis |
| --- | --- | --- |
| AI-grense, planlegging, legacy, frigjøring og talestyring |74/74|[unit.log](evidence/unit.log)|
| Nye køforløp, desktop og smal WebKit |18/18|[sluttstatus](browser/.last-run.json)|
| Eksisterende kø og sammenhengende talespill |40/40|[regresjonslogg](evidence/browser-regression.log)|
| Fire visuelle omkontroller |4/4, overlapp|[sluttstatus](visual/.last-run.json)|
| Offentlig ny og eksisterende kø |34/34, overlapp med lokal kontroll|[offentlig logg](evidence/browser-public.log)|
| Typekontroll, lint, lokalt og offentlig bygg |Bestått|[bygg](evidence/build.log), [publisering](evidence/deploy.log)|
| Produksjonsdomene |READY, samme id|[inspeksjon](evidence/production-inspect.log)|

58 unike lokale nettlesertilfeller er kontrollert. De 34 offentlige og fire visuelle prøvene er etterkontroller, ikke 38 nye unike tilfeller. Første nye nettleserkjøringer hadde feil i testhjelperens romvisning og en forventning om lenken før frigjøringsscenen var avspilt; disse testforventningene er rettet. Endelige prøver bruker faktisk motor og ferske, deterministiske syntetiske lagringer. Alle sju andre lagringsplasser er bevart som separate kontrollmarkører. Ingen brukerlagring er åpnet.

Root og separat nettleseragent har kontrollert desktop/mobilbilder. [Desktop i rommet](screenshots/desktop-compound-room-queue.png), [mobil i rommet](screenshots/mobile-compound-room-queue.png), [redigerbar kø](screenshots/desktop-compound-ordered-plan.png) og [mislykket steg på mobil](screenshots/mobile-failed-step.png). Den lokale siden laster uten blank side, feiloverlegg eller pageerror. agent-browser var ikke installert; prosjektets Playwright-nettleser ble brukt til visuell kontroll.

## Grenser og neste avgrensede kontroll

Ingen nye betalte AI-, tale- eller transkripsjonsforsøk er brukt. Testene kontrollerer providergrensen med simulerte svar og den ekte spillmotoren; de beviser ikke at vilkårlige formuleringer deles korrekt av den virkelige modellen. Modeller, Marin, kvoter, historiske regler, produksjonsreise og øvingsplasser er uendret. Automatiseringen forblir PAUSED.

Neste kontroll er et lite virkelig AI-forløp av sammensatt ordre, betinget ordre og låneformål i separat syntetisk øving, når tidligere ukjent providerforbruk er avklart i den eksisterende budsjettloggen. Ingen nye betalende forsøk er satt i gang. Fysisk iPhone, mikrofon, hørbar avspilling og VoiceOver er fortsatt uutført; det samme gjelder tidligere førstegangsspiller- og grafikkrester. Ingen ny generell ønskeliste er lagt til.
