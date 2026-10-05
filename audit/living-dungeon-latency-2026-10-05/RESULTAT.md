# Living Dungeon: mindre tolkeoverhead og raske enkle handlinger

## Publisert 5. oktober 2026

Spillkode **85a0d07** er READY/production på [delveworn.app](https://delveworn.app). Utgaven er `delveworn-i7bt1jzk3-crypto-mickle.vercel.app`, `dpl_45WNYMBRnSR5KjLi2F4YwQ23AnSp`. Kandidaten svarte HTTP200 før domenet ble flyttet; inspeksjonen bekrefter samme produksjonsutgave. Last spillsiden på nytt for den nye klienten.

Den anbefalte rekkefølgen er gjennomført: mindre AI-svar, strengere svarform som forebygger strukturfeil, et stabilt felles instruksjonsprefiks med målbar tokenbruk, og en smal vei uten modellen for entydige kommandoer. Frie idéer, dialog, forhandling, betingelser, sammensatte ordre og uavklarte oppfølgingssvar tolkes fortsatt av AI. **Spillerens kreativitet forblir sentral.**

## Hva som er endret

AI-en slipper å skrive irrelevante tomme felt for hver effekt. Alle 40 effektformer har streng struktur; delte feltdefinisjoner bevarer samme grenser og tillatte verdier. Serveren fyller inn de eksisterende standardfeltene før samtlige kontroller av mekanikk, materialer, eierskap, samtykke, dialog og kø. Ingen kømetadata lagres i Proposal. Fire doble instruksjonsblokker er fjernet for nye klienter uten å fjerne reglene. Kortere svar skal fortsatt bevare faktiske vilkår, valgt verktøy og viktige antakelser. Et mangelfullt svar kan fortsatt repareres én gang innen samme frist; kontrollene er ikke slått av for å spare tid. Denne pakken dokumenterer ikke færre faktiske reparasjoner hos modellen.

Eksakt “Wait one turn”, “Watch for one turn” og eksplisitt trekking/sliring av “my sword” kan behandles uten modellen. Kommandoene må være selvstendige; spørsmål, negasjoner, sitater, kreative tillegg og uavklart samtalekontekst går til AI. Kvotekontroll, terminalstatus, avbrudd og lagringsbinding kommer fortsatt først. Motoren kontrollerer handlingen og utfører vanlige turfølger. En allerede trukket/sliret, gitt bort eller utilgjengelig klinge gir ingen erstatningshandling eller ekstra tur. “Wait” alene beholder sin eksisterende betydning som taleavbrudd.

Felles regler står før variable korreksjoner og reparasjonsinstruksjoner. Responsen kan nå vise numeriske input-, output-, total- og cachede inputtoken, samt eksisterende antall providerforsøk og varigheter. Kun avgrensede tall videresendes; ingen prompt, API-nøkkel, kontodetaljer eller vilkårlig providertekst. Identisk lokal svarcache beholdes. Ingen ny cacheforvarming, eksplisitt cachekostnad, modellendring eller kvoteendring er innført. Et felles prefiks garanterer ikke et cachetreff; reell cachegevinst er ikke målt.

Tiltakene følger [OpenAIs latensveiledning](https://developers.openai.com/api/docs/guides/latency-optimization). Den strenge formen bruker dokumenterte [anyOf- og definitions/references-muligheter](https://developers.openai.com/api/docs/guides/structured-outputs). Cachebegrensningene bygger på den aktuelle [cacheveiledningen](https://developers.openai.com/api/docs/guides/prompt-caching).

## Målinger og kontrollbevis

| Måling | Før | Etter | Hva dette beviser |
| --- | ---: | ---: | --- |
| Instruksjoner, samme syntetiske kampanjerom og beskjed |104 868 tegn|100 040 tegn|Mindre regeltekst, uendret dynamisk spillkontekst|
| Strengt svarskjema |3 164 tegn|6 749 tegn|Større skjema som hindrer irrelevante effektfelt|
| Hele forespørselen |123 433 tegn|122 181 tegn|1 252 færre tegn; tegn er ikke token|
| Representativt tre-effektsvar |673 tegn|459 tegn|32 % mindre svartekst, identisk ferdig Proposal|

Målingene er lokale og simulerte med samme `newCampaignSave` og “Pick up the brass bell.” Ingen virkelig providerforespørsel. [Før](evidence/request-before.json), [etter](evidence/request-after.json) og [samlet kontrollgrunnlag](CHECKS.json).

To avgrensede kontroller mot den **virkelige publiserte serveren** returnerte `source: rules` og **0 providerforsøk**. “Wait one turn” tok 584 ms totalt / 113 ms server; “Sheathe my sword” tok 195 ms totalt / 17 ms server. Dette er bare to målinger, ikke median eller garanti, og sier ingenting om kreativ AI-latens. De syntetiske lagringene ble sendt fra et separat skript, lokal utførelse bekreftet én tur, og ingen data ble lagret som brukerens spill. [Svar og servervarigheter](evidence/public-rules.json).

| Kontroll | Resultat | Bevis |
| --- | --- | --- |
| Nye formater, compact HTTP/reparasjon, eierskap, kø, avbrudd, eldre klienter og historiske lagringsavtrykk |229/229|[enhetslogg](evidence/unit.log)|
| Nye regelbaserte handlinger, desktop og smal WebKit |6/6|[nettleserlogg](evidence/browser-fast.log)|
| Eksisterende sammensatt kø og sammenhengende talespill |42/42|[regresjonslogg](evidence/browser-regression.log)|
| Offentlig ny og sammensatt kø |24/24, overlapp med lokal dekning|[offentlig logg](evidence/browser-public.log)|
| Typekontroll, lint og produksjonsbygg |Bestått|[typer](evidence/types.log), [lint](evidence/lint.log), [bygg](evidence/build.log)|
| Publisert domene |READY/production, samme id|[inspeksjon](evidence/production-inspect.log)|

48 unike lokale nettlesertilfeller er kontrollert; de 24 offentlige er etterkontroll. Tester blokkerer virkelig AI, tale og transkripsjon og bruker ferske syntetiske lagringer med kontrollmarkører i andre plasser. En typefeil i testens referansekontroll ble rettet før endelig grønn kjøring. Root har visuelt kontrollert offentlig [desktop-sverd](screenshots/desktop-sword.png), [ferdig mobilkø](screenshots/mobile-queue-finished.png) og [ugyldig handling uten tur](screenshots/mobile-no-turn.png). Den lokale siden lastet uten blank side, feiloverlegg eller konsollfeil. agent-browser var ikke installert; prosjektets Playwright ble brukt.

## Bevaring og neste avgrensede kontroll

Historiske klienter uten køflagget får den opprinnelige fulle AI-formen og instruksjonene. Alle faktisk lagrede forslag beholder samme format, og de gamle avtrykkene består. Brukerens lagringer er ikke åpnet eller endret. Modeller, Marin, kvoter og den ene hovedreisen er beholdt. Automatiseringen forblir PAUSED.

Ingen nye betalende AI-, TTS- eller transkripsjonsforsøk er utført. De to offentlige regelprøvene brukte ikke modellen. For kreativitet og reell modellaksept av det nye skjemaet er kontrollen fortsatt simulert; en faktisk tidsgevinst, cachetreff eller lavere reparasjonsrate er ikke bevist.

Neste avgrensede kontroll er en liten før/etter-prøve av virkelig kreativ tolking, reparasjon og sammensatt ordre i separat syntetisk øving, med de nye token-/forsøksmålingene, når tidligere ukjent providerforbruk er avklart i den eksisterende budsjettloggen. Ingen ny betalende prøve er startet. Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og førstegangsspillere er fortsatt uutført; tidligere grafikkrester beholdes i planen.
