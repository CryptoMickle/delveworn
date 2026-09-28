# Living Dungeon – konstruksjoner og rapportstatus, 28. september 2026

Kildecommit: `f0e5329`. Publisert på [delveworn.app](https://delveworn.app/living-dungeon) som `dpl_DCVYx1GR9xE817ugZjeEKDL3LfJ5`, [Vercel-utgave](https://delveworn-apl0ojc27-crypto-mickle.vercel.app). Kandidaten og produksjonsdomenet er bekreftet Ready.

## Endringer

- Grafikken bygger på de virkelige funksjonene som motoren utleder fra byggematerialene. En bjellefelle vises som en bjelle med snor, en skjerm som ramme og duk, et brekkverktøy som tre med metallhode og en trestøtte som en støtte. Navnet alene gir ingen slik funksjon eller form.
- Samme form brukes i rommet, inspeksjonen, materiallisten og bygge-/bæreanimasjonen. Animasjonsbildet får den nye tingens faktiske funksjoner ved skapelsen. Skadet og tildekket tilstand vises også; oppbrukte ting forsvinner.
- Rapportstatusen er en kompakt oversikt med detaljer som kan åpnes. Normal lukket høyde er 58 px på 320-pikslers telefon. «Delivery next turn» fremheves og er synlig uten å åpne detaljene. Inspeksjon og venteknapp har minst 44 px høyde.
- Den doble påminnelsen om samme fysiske rapport er fjernet. Eldre rapporter som allerede var underveis, og plikten til å returnere Garys nøkkel, beholder påminnelsene.

Dette endrer presentasjon. Historisk plassering og navigasjon bruker sine eksisterende størrelser; ny grafikk har egne visuelle størrelser. Motorutfall og lagringsversjon er uendret. Innlasting erstatter ingen lagring. Brukerens produksjonsekspedisjon er ikke brukt i kontrollene.

## Kontrollbevis

- **350 enhetstester bestått**, inkludert historiske lagringer, materialbruk, dialog, bevegelse, lyd, rapporter og nye konstruksjonskontroller. `unit.log`. De 22 innledende målrettede testene overlapper denne totalen.
- **28 ulike lokale nettleserkombinasjoner bestått**, Chromium og iPhone/WebKit. `local.log` + `local-final.log`. Første testoppsett forsøkte å skade ting i Watch Room uten et verktøy og ble korrekt avvist. Oppsettet ble rettet til å hente hammeren; de seks berørte prøvene består. To rapportkontroller ble også kjørt med utvidet stor-tekst-/landskapskontroll, og telles ikke dobbelt.
- Skjerm, bjellefelle og brekkverktøy er kontrollert ved skapelse, plassering, inspeksjon, reload, skade og oppbruk i Watch Room og Listening Archive. Eksisterende scenarier dekker mislykket siste steg uten oppdiktet lyd og Witness' faktiske respons.
- Rapporten kan inspiseres og stoppes før levering. Ved levering får Echo riktig kunnskap. Gamle rapporter beholder nedtelling gjennom oppgradering og reload. Å åpne eller lukke detaljer bruker ingen tur.
- Mobilvisningen er visuelt kontrollert ved 320 px, 200 % rottekst og 844 × 390 liggende. Ved stor tekst kan rapporten scrolles frem og detaljene åpnes; hele rommet er ikke samtidig synlig.
- TypeScript, ESLint og produksjonsbygg består: `types-final.log`, `lint-final.log`, `lint-tests.log`, `build.log`.
- **11 ulike offentlige kontroller bestått**, etter én ny taleprøve: `public.log` (fire bestått, én feil, én bevisst utelatt), `public-art.log` (seks bestått), `public-voice-recheck.log` (én bestått). De bruker egne øvingslagringer og en urørt kontrollverdi i hovedlagringen.

Første Marin-prøve på iPhone fikk HTTP 503 med `voice_timeout`, `x-voice-phase: headers`, `x-voice-attempts: 2` og `voice_response;dur=20002.3`. Ingen lydblokker startet. Dette var en tjenestetimeout før lyd, ikke et påvist brudd i avspillingsrekkefølgen. Én ny isolert prøve besto på 9,6 sekunder totalt. Begge forsøk er bevart; det vellykkede forsøket er ikke bevis på at oppstartsproblemet er permanent løst. `voice-startup-failure.json` inneholder den relevante feilen uten private headere.

De offentlige prøvene omfatter to reelle AI-forespørsler i én sammenhengende øving: bygg og plasser skjerm, deretter bygg, plasser og utløs bjellefelle. Motorens faktiske funksjon og synlige form kontrolleres. Marin prøves separat i begge nettlesere, med sammenhengende planlagte lydblokker og replikktekst uten rollenavn. Det er ingen ny endring av stemmeprofil, tempo, buffering eller rekkefølge i denne pakken.

## Begrensninger og neste arbeid

Grafikken dekker noen gjenbrukbare funksjoner, ikke en ny spesialtegning for ethvert AI-generert navn. Eksisterende malt bjelle er gjenbrukt sammen med repoets SVG-system. Dette er ikke full materialfysikk.

Gary kan fortsatt overlappe spilleren etter en lydreaksjon. Witness og Milo bør kontrolleres samtidig når dette rettes. Ved 200 % tekst på 320 px blir den faste handlingsraden for høy og bryter enkelte ord; rapportdetaljene er tilgjengelige, men hele stor-tekst-opplevelsen er ikke erklært ferdig. Begge punktene står neste i arbeidsplanen. Sporadisk oppstartstimeout for tale må fortsatt følges opp med måledata. Fysisk iPhone, VoiceOver og akustisk lytting er ikke erstattet av nettlesertestene.
