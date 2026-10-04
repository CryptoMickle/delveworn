# Betalt lån og kort avklaringspanel

Dato: 4. oktober 2026. Kodepakke: `303e20d`. Publisert på [delveworn.app](https://delveworn.app/living-dungeon/campaign). Deployment `dpl_9mGzhFNwmZfLcBdyDZJ2jBNVuNto`, `delveworn-m6fzj1x74-crypto-mickle.vercel.app`, bekreftet READY/production for det offentlige domenet. Kandidaten svarte HTTP200 gjennom Vercels godkjente beskyttelsestilgang før promotering.

## Den påviste feilen og rettingen

Observatørens faktiske spørsmål var: “Gary, I'm not an inspector. You're hungry and I have cheese. May I trade it for borrowing your key to free Milo, returning the key before we leave?” AI ba likevel spilleren velge lån eller permanent bytte. De tidligere instruksjonene definerte cheese-for-key barter kategorisk som eierskifte. Det kolliderte med uttrykkelig borrowing og returning.

Instruksjonene skiller nå permanent bytte fra betaling for midlertidig bruk. Spørsmålet skal stilles til Gary, som kan gi vilkår eller avslå, uten betaling, nøkkeloverføring eller innvilget tillatelse. En senere aksept kan gjennomføre et reelt usikkert lån med Gary som eier og faktisk returløfte. “Yes” bekrefter den relevante samtalen; et ja til Tillys tolkning er ikke en oppdiktet aksept fra Gary. Et returløfte alene opphever ikke et uttrykkelig permanent eierskifte.

Avklaringspanelet viser spørsmål, svarfelt og knapp før gjentakelsene. Tolkning, antakelser, opprinnelig forespørsel og referanse er beholdt under “What Tilly understood”. Enter sender, Shift+Enter gir linjeskift. Svarfeltets tilgjengelige navn inkluderer den synlige etiketten og spørsmålet er koblet som beskrivelse.

Ingen spillmotorregel, lagringsformat, modell, kvote eller Marin-innstilling er endret. Gamle redningsfiksturer i nettlesertesten er oppdatert fra bound:false til den reelle unshackle/key-handlingen; valideringen er ikke svekket.

## Kontrollbevis

- 92/92 målrettede enhetstester: ny låne-/spørsmålsserie, avklaringer, avtaletolkning, eierskap, portavtaler, kontekst, referanser, gjennomføring og providerfeil. Faste historiske verdenshashes består.
- 12/12 nettlesertester på desktop og WebKit-mobil for avklaring og avbrudds-/redningsflyt. Etter siste endring av tilgjengelig navn bestod de fire berørte prøvene igjen.
- Etter promotering: 12/12 offentlige nettleserprøver på desktop og WebKit-mobil bestod med syntetiske svar. Se public-ui.log, public-desktop.png, public-mobile-webkit.png og public-deployment.log.
- TypeScript, målrettet lint og produksjonsbygg består.
- Desktop1266×720 og WebKit390×844 er visuelt kontrollert; konkret spørsmål, felt og begge handlinger er synlige uten skrolling. Skjermbilder: desktop.png og mobile-webkit.png.
- Nettleserprøven bruker bevisst den lange, gamle feilavklaringen som fast testdata for plassproblemet. Skjermbildet er ikke et nytt ekte AI-svar eller bevis for modellens tolkning.

## Bevisgrenser

Alle nye API-prøver bruker kontrollerte svar. De viser at instruksjonene sendes, at de beskrevne avtalene fungerer, at spørsmål ikke bruker betaling, og at eierskap, avslag og gjenavspilling stemmer. De beviser ikke at den faktiske modellen alltid vil tolke setningene korrekt. Ingen nye betalende modell-, tale- eller transkripsjonskall er gjort. Den eksisterende forbruksloggen står fortsatt known:false etter observatørprøven, og er ikke endret eller anslått som et bekreftet forbruk. Ny reell modellprøve gjenstår.

Brukerens lagringer er ikke åpnet eller skrevet. Fysisk iPhone, faktisk tastatur/mikrofon, hørbar tale, VoiceOver og menneskelig innlevelse er uutført.

## Neste avgrensede arbeid

Når prøvetellingen er avklart: ett kontrollert ekte forløp med samme betalte lånespørsmål og en relevant kort oppfølging. Kontroller også den tidligere observerte mindre friksjonen der sperret reise åpner et annet bevart tekstutkast. Ingen ny ønskeliste er opprettet.
