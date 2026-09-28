# Utvidet ekspedisjon fra Gary – 28. september 2026

Pakke 21 i arbeidsplanen. Spillendringer: `f68af3d` + `1b67696`.

## Resultat

[Velg reise](https://delveworn.app/living-dungeon/journeys) lar spilleren fortsette den tidligere ekspedisjonen eller starte en separat utvidet reise. [Den nye reisen](https://delveworn.app/living-dungeon/adventure) starter hos Gary med Milo fanget. Kevins forsyningsnisje er en valgfri avstikker senere i samme reise, og materialene kan brukes videre mot Witness og Echo.

Reiseoversikten viser faktiske steder for nisjens tre materialer: i vesken, hos Milo, igjen i et rom, festet til en ting eller brukt/omformet. Den påstår ikke at en omvei eller bestemt oppskrift er nødvendig. Tilly får riktig startscenario og faktisk historikk, uten v12-øvingens forhåndsfrigjorte Milo.

## Lagring og avgrensning

- Ny v13, scenario `journey-alcove-v1`, egen nøkkel `delveworn:journey-expanded:v1`.
- Hovedreisen beholder `delveworn:journey:v1`; øving og v12-nisje beholder sine egne nøkler og starter. Ingen automatisk konvertering av eksisterende reiser.
- Velgersiden leser bare om lagringsplasser finnes. Den skriver, reparerer eller sletter ingenting. Ny reise lagres ved en handling, som tidligere.
- Omstart gjelder kun den åpne reisen og krever eksisterende bekreftelse. Uleselig/feil scenario gir midlertidig spill, uten overskriving av den opprinnelige verdien.
- Hovedrom 0–3, utgang 4 og nisje 5 har samme ID-er. Nye fysiske regler innføres ikke: v13 bruker de etablerte v11-reglene fra start; v12-øvingens start er uendret.
- Marin, TTS-kø, tempo og direkte utførelse er uendret. Det er ikke gjennomført en ny akustisk stemmetest i denne pakken.

## Kontroller

393 enhetstester består i `unit-final.log`. De dekker tidligere versjoner, fysisk kontakt, eierskap, avtaler, bygging, rapporter, ny start og hele ekspedisjonen. Etter den siste avgrensede promptrettelsen ble 37 dialog-, minne- og fortsettelsestester kjørt på nytt (`reply-unit-final.log`).

TypeScript, ESLint og produksjonsbygg består. 12 ulike lokale nettleserkombinasjoner består: åtte for den nye reisen og fire for tidligere v12-øving, i desktop Chromium og iPhone SE WebKit. 320-bredde, 200 % tekst, liggende visning, lagringsvalg, reload, omstart, feil scenario og skjerm/rapport hos Echo er kontrollert. Åtte ulike offentlige nettleserkontroller består når etterkontrollene ses samlet; gjentatte tester er ikke telt dobbelt.

Fem journaler ble fanget før kodeendringen og sammenlignet etterpå: v1 ved Gary og Echo, v11 hos Kevin og v12 før/etter avstikkeren. Alle har identisk verden, dokumentert i `historical-replay.json`, og er nå faste regresjonstester.

Gjennomspillingen i motoren følger redning og nøkkelretur hos Gary → frivillig lån hos Kevin → nisje og sparemateriell → fysisk retur av nøkkelen → rampereparasjon → bygging av skjerm i arkivet → faktisk levert konstruksjonsrapport → Echo → overflaten. Alternativt fullføres hovedreisen uten et besøk i nisjen. Komprimert journal bevarer hele forløpet.

På endelig offentlig utgave består tre ekte AI-forespørsler i samme isolerte reise: Tilly forklarer redningen og begge faktiske nøkkelreturer; hun bygger en skjerm av nisjens stoff og spiler uten å bruke snoren; etter fysisk rapportlevering og romskifte forklarer hun hva Echo vet og foreslår andre metoder. Begge siste refleksjoner er komplette setninger (135 og 165 tegn). `public-final/` inneholder svarene; `public-saving-final.log` bekrefter alle fire kombinasjoner av reisevalg/omstart i Chromium og iPhone WebKit.

Nettleserkontrollene bruker isolerte Playwright-lagringer. Mekanikktestene bruker kontrollerte vellykkede kast, og vanlige nettleserhandlinger bruker stubbede AI-forslag; den særskilte offentlige testen bruker ekte AI til de tre beskrevne forespørslene. Venting og portåpning i den testen er kontrollerte motorhandlinger for å begrense AI-bruk; rapportlevering og reise utføres normalt. Dette er ikke en blind brukertest eller måling av sannsynlig vanskelighetsgrad.

Første testkjøring avslørte feil i to nye testforventninger: feil felt for løftebetingelsen og liten bokstav i «Bound». Testene ble rettet mot de faktiske feltene/etikettene, og kontrollene ble gjentatt. Ingen produktendring ble brukt til å skjule testfeilene. Den offentlige testen måtte også vente på at Tillys refleksjon var vist før neste forespørsel; ellers forsøkte den å klikke en lukkeknapp som nettopp var fjernet. Reisevalg og omstart ble skilt i egne forløp: testens direkte page.goto rett etter klientnavigasjon avbrøt en pågående Next-forespørsel og utløste tilbakefall til forrige URL. Sluttkontrollene bruker separate kontekster og kontrollerer fortsatt alle lagringsplasser før/etter omstart. Fire kombinasjoner av disse forløpene består på det offentlige spillet.

Manuell gjennomlesning av ekte AI-svar avdekket derimot en reell språkfeil: to refleksjoner sluttet med «and—»/«or—» nær 240-tegnsgrensen. `1b67696` presiserer at hele svaret skal ligge i reflect-teksten, med én eller to fullstendige setninger og mål under 190 tegn. Skjemabeskrivelsen sier det samme. Den offentlige testen avviser nå slike avkuttede avslutninger. Ingen historisk replikk omskrives, og spillmekanikk eller stemmeinnstillinger er ikke endret. Dette er en promptforbedring, ikke en garanti for språklig korrekthet i alle fremtidige svar.

OpenAI Docs ble brukt ved denne avgrensede rettelsen: [offisiell veiledning om promptutforming](https://developers.openai.com/api/docs/guides/prompt-generation) anbefaler konkrete krav til lengde og utdataformat. Modell, API, reasoning og tokenbudsjett er beholdt.

## Publisering

Endelig Vercel-utgave: `dpl_5gmbVirPLHdjoPucgtEeAtFxibm5`, kandidat `https://delveworn-h91ht8ui0-crypto-mickle.vercel.app`, kontrollert Ready og promotert til delveworn.app. `production-final.log` bekrefter domenets publiserte versjon. Første ekspedisjonsutgave var `dpl_7dMK6uZdWRSynsW66Ys6Qd2cK2Vv`; den ble fulgt av den avgrensede svarrettelsen. Før dette arbeidet kjørte domenet `dpl_ChhNMcWh2b7r2sniEvfGU5kea66f`.

## Videre arbeid

Dette er én full ekspedisjon med én valgfri gren, ikke en større verden. 10–20 minutters spilletid er fortsatt et testmål; varigheten er ikke målt med førstegangsspillere. Fysisk iPhone, VoiceOver og opplevd mikrofon-til-lyd-latens gjenstår. Neste pakke bør prioritere inngangen til den utvidede reisen og forståelige avslutninger som viser forskjellen mellom spillerens metoder, før flere rom legges til.
