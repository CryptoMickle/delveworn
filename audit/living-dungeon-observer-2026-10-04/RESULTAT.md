# Observasjon av Living Dungeon etter flytutgivelsen

Dato: 4. oktober 2026. Observert spillkode: `4c56482`, publisert deployment `delveworn-9jzkq6kjn-crypto-mickle.vercel.app`. Brukeren ba agenten ta observatørjobben. Dette er en utført agentstyrt nettleserprøve, ikke en menneskelig deltakerstudie.

## Hovedfunn

Første egen forhandling stoppet ved en unødvendig avklaring. Spilleren hadde allerede spesifisert at nøkkelen skulle lånes og leveres tilbake. Avklaringen tok oppmerksomheten bort fra Gary, og panelet krevde rulling før neste handling. Disse to funnene kan rettes uten å vente på menneskelige testere. Prøven gir ikke grunnlag for å bedømme hele kampanjens innlevelse.

## Gjennomføring

En separat origin og fersk agentlagring ble brukt; ingen lagring på delveworn.app ble åpnet eller endret. Først ble den korte reisens introduksjon lest på den isolerte deploymenten. Deretter ble reisemenyen brukt til å velge den valgfrie kampanjen The promises we carry. De tre introduksjonskortene ble fulgt før Enter room view, inspeksjon av Milo og Gary og én egen engelsk forespørsel. Den foreslåtte inspektørrollen ble uttrykkelig avslått. Kevin-prototypen ble ikke aktivert.

Synlige tilstander ble lest før neste valg. Desktopvinduet var omtrent 1266 × 720; samme tilstand ble kontrollert ved 390 × 844. Mobilstørrelsen er en nettleservisning, ikke fysisk iPhone/Safari. Mikrofon og opplesning ble ikke startet. Visningsstørrelsen ble tilbakestilt og agentfanen lukket etter prøven.

## Lån ble gjort til en unødvendig avklaring

**Prioritet 1. Faktisk forespørsel:**

> Gary, I'm not an inspector. You're hungry and I have cheese. May I trade it for borrowing your key to free Milo, returning the key before we leave?

Forventningen, skrevet før sending, var Garys reaksjon på betaling for et midlertidig lån. Spørsmålet ga ikke samtykke til å betale, hente nøkkelen eller frigjøre Milo automatisk.

Tilly gjenga hensikten riktig, men spurte deretter:

> Do you mean a temporary key loan for the cheese, or a permanent cheese-for-key trade? A trade conflicts with returning the key.

Rommet ble stående på tur 0, Gary svarte ikke og ingenting ble overført. Dette er korrekt bevaring av tilstanden ved avklaring, men selve avklaringsbehovet er feil: borrowing og returning avklarer midlertidig besittelse. Det som fortsatt mangler, er Garys beslutning.

**Kildehypotese, ikke bevist årsak:** `journey/ai.server.ts` leder barter i åpningen mot `agreement(trade)`. `journey/item-agreements.ts` definerer cheese-for-key barter som permanent eierskifte. Dermed kan ordet trade trumfe eksplisitt lån/retur. Den eksakte avklaringssetningen er ikke hardkodet i de undersøkte filene, og API-responsen ble ikke fanget. Dette er ikke bevist samme årsak som det tidligere osteforsøket.

**Avgrenset retting:** Prioriter uttrykkelig midlertidig bruk og retur fremfor ordet trade. Bevar forskjellen mellom spørsmål, forhandling, aksept og utført overføring. Gary må fortsatt kunne nekte eller sette faktiske vilkår. Bruk den eksakte formuleringen som nytt regresjonstilfelle.

Bevis: `04-expectation.txt`, `05-unnecessary-clarification.txt` og `05-unnecessary-clarification.png`.

## Avklaringspanelet krever unødvendig rulling

**Prioritet 2. Observert:** På desktop dekker høyrepanelet porten og deler av rommet. Det gjentar forståelse, spørsmål, instruksjon, originalforespørsel og valgt referanse før svarfeltet. Svarfeltet er delvis under kanten, og Try this er utenfor det synlige området. På mobil ligger også hele svarfeltet under første synlige panelutsnitt. Panelet har rulling; knappene er ikke teknisk utilgjengelige.

**Avgrenset retting:** Sett ett konkret spørsmål, svarfelt og sendeknapp først. Legg originaltekst, referanse og utvidet begrunnelse under detaljer. Bevar nødvendig innsyn til den aktuelle personen og døren. Test begge observerte størrelser med denne faktiske lange avklaringen, ikke bare korte eksempeltekster.

Bevis: `05-unnecessary-clarification.png` og `06-mobile-clarification.png`.

## Handlingsknappene gir ikke alltid en direkte handling

**Mindre designfriksjon:** Give something åpnet et skrivefelt med bare Offer Gary. Dette er en snarvei til fritekst, ikke en gavevelger. Det er ikke i seg selv en motorfeil.

Explore Kevin’s Stores viste en eksisterende advarsel om den bevoktede porten og åpnet skrivepanelet. Ingen reise eller risikohandling startet. Et tidligere usendt Milo-spørsmål stod fortsatt i feltet, så knappens mål og feltets innhold pekte i ulike retninger. Det er ikke feil at en bevoktet port stopper reisen. Vurder en konkret sperreforklaring ved reiseknappen og tydelig valg mellom å undersøke porten og formulere et forsøk, uten å slette utkastet eller starte en risikohandling uten uttrykkelig valg.

Bevis: `07-give-button.txt`, `09-travel-expectation.txt`, `10-travel-return.txt` og `10-travel-return.png`.

## Det som fungerte i denne prøven

- Introduksjonen skilte gratis undersøking/gange fra handlinger som kan bruke turer, og forklarte sending og stopp.
- Milo-inspeksjonen forklarte faktisk kjede/lås, nøkkel og mulig verktøy. Gary-inspeksjonen ga et konkret motiv og viste at ingen avtale var inngått.
- Avklaringen utførte ingen skjult betaling eller nøkkeloverføring.
- Utkastet Actually, I want to ask Milo how he got caught. overlevde åpning av journal og bytte tilbake til skrivepanelet. Dette kontrollerer lokal ombestemmelse, ikke tolkning av den usendte forespørselen.
- Ingen konsollfeil var registrert ved den avsluttende avlesningen.

Romvisningen viste det mekaniske målet, mens Milos innledende replikk og kartdetalj fortsatt lå i sidevisningens Your situation. Dette er en mulig svekkelse av fortellingskontekst, ikke dokumentasjon på at informasjonen er utilgjengelig. Se `01-room-before.png` og `11-page-situation.txt`.

## Omfang og forbruk

Én ny planforespørsel ble sendt; ingen ny TTS eller transkripsjon. En lokal telleproxy ble satt opp for å registrere responsheaderen uten å endre spillet, men navigasjonen gikk tilbake til den isolerte deploymentens origin. Den faktiske forespørselen gikk derfor direkte dit. Headeren med antall providerforsøk ble ikke fanget. Dette er en feil i prøveinstrumenteringen, ikke en påvist spillfeil. Proxyen er stoppet.

Den delte budsjettloggen er oppdatert til ni hovedforespørsler totalt: åtte tidligere bekreftede providerforsøk pluss ukjent antall fra den ene nye forespørselen. `known` er false. Ingen flere betalende forespørsler ble gjort etter funnet. Ikke tolk manglende måling som null forsøk eller som et transportavbrudd; en synlig avklaring kom tilbake.

Prøven sluttet i Watch Room på tur 0. Ingen gjenbesøk, redning, kamp, senere avtalevirkning eller slutt ble gjennomspilt her. Ingen tidsmåling av menneskelig venting, hørbar kvalitet eller fysisk avbrytbarhet er foretatt. FL08s menneske- og utstyrsfelter står fortsatt uutført. Neste gjennomførbare arbeid er de to konkrete rettingene over, med gratis regresjonsprøver og ny visuell kontroll.


## Senere oppfølging

`303e20d` er publisert med presiserte låne-/kjøpsinstruksjoner og et komprimert avklaringspanel. Den opprinnelige observasjonen over er bevart. [Retting, 92 regresjonstester, 12 offentlige nettleserprøver og begrensninger](../living-dungeon-paid-loan-2026-10-04/RESULTAT.md). Ingen ny betalt modellprøve er gjennomført; den tidligere ukjente provider-tellingen er ikke endret.
