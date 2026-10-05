# Living Dungeon: valgfritt ChatGPT-abonnement

## API-gjenoppretting 5. oktober kl. 21:21

Etter brukerens kredittpåfyll er dagens publiserte API-finansiering kontrollert med tre isolerte virkelige prøver: korrekt transkribering, gyldig Marin-PCM og et motorvalidert kreativt AI-dialogforslag, alle HTTP 200. [Rapport og bevis](audit/living-dungeon-credit-recovery-2026-10-05/RESULTAT.md). Spillkode `ad69369`, modeller, kvoter, Marin og lagringer er uendret. Gjenopprettingen aktiverer ikke ChatGPT-abonnement; partnergodkjenning og faktisk OAuth/sesjonsarbeid gjenstår. Fysisk mikrofon, iPhone og hørbar tale er fortsatt uutført. Historiske kontrollpakker nedenfor brukte ingen betalte prøver; den nye avgrensede gjenopprettingen har ett faktisk forsøk for hver tjeneste.

## Status 5. oktober 2026

Brukeren har autorisert at vi gjennomfører den anbefalte hybridretningen. Spillerens kreativitet forblir sentral. Koden for å skille serverens API-finansiering fra en betrodd ChatGPT-tilkobling er bygget. Dette er et grunnlag for senere aktivering, ikke en ferdig innlogging eller et løfte om inkludert tale.

**Åpent:** OpenAI-partnergodkjenning for den fjernhostede tjenesten delveworn.app er ikke dokumentert. Partnersøknaden er sendt og mottak er synlig bekreftet av OpenAI; dette er ikke en partnergodkjenning. Faktisk OAuth, beskyttet sesjonslagring, fornyelse/frakobling, kontobundet modelloppdagelse og innloggings-/bruksvalg i spillet er ikke implementert. Den offentlige journey-ruten velger fortsatt dagens API-finansiering. De nye kontrollvariablene er serverinterne, avslått i eksempeloppsettet, og kan ikke erstatte godkjent klienttilgang.

## Ferdig teknisk grunnlag

- AI-transporten bruker fortsatt den offentlige Responses-API-en. Dagens nøkkelbaserte forespørsel og strenge spillforslag beholdes. Ved abonnementsfinansiering settes `store:false` og `stream:true`, og felter som ikke er støttet i denne flyten utelates.
- Strømmede svar aksepteres bare etter `response.completed` med et komplett svar. Delvise, avbrutte, ugyldige og for store svar blir ikke spillhandlinger. Samme frist dekker leverandørarbeidet, og strømmer lukkes også når leverandøren svarer etter avbrudd.
- En betrodd tilkobling må samsvare med partnerklienten, ha gyldig levetid og eksplisitte bruksrettigheter, samt en modell som finnes for valgt konto. Spillerens tekst, handlingsforespørsel, lagring og nettleserens Authorization-header kan ikke velge eller overstyre legitimasjon.
- Cache følger finansiering, konto, klient, tillatelse og modell. Manglende eller utløpt tilkobling avvises før et gammelt svar kan hentes. Nøkkelrotasjon og bytte av tillatelse/konto skiller cache; fornyelse av samme gyldige tillatelse kan gjenbruke svaret.
- Et valgt abonnement skifter aldri automatisk til vår betalende API-nøkkel ved kvote, feil eller strukturell reparasjon. Bare faste feilkoder og status vises. Abonnementsgrense, kortvarig begrensning og tom kreditt får forskjellig gjenopprettingstekst.
- Den eksisterende spillmotoren, alle lagringsformater, ordnet kø, kreativ tolkning og kontroll av samtykke/materialer/utfall beholdes. Det er ingen endring av modeller, Marin, taleinnstillinger eller kvoter for dagens spill.

## Tilgang som må avklares

Offisiell [oversikt](https://developers.openai.com/siwc/token-sharing-open-source) henviser betalte/fjernhostede apper til [interesseskjemaet](https://openai.com/form/sign-in-with-chatgpt-interest/). [Klientforespørsel](https://developers.openai.com/siwc/request-client-id) beskriver begrenset partneradgang. Det åpne lokal-/OSS-oppsettet med dynamisk registrering og loopback er ikke en dokumentert registreringsvei for vårt nettspill. Vi implementerer den hosted klientkontrakten OpenAI faktisk gir oss etter godkjenning.

Den offentlig dokumenterte flyten gjelder kvalifiserte Responses-forespørsler. [Begrensningene](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations) utelukker transkribering og lyd-/videoinndata. Marin-API-en er heller ikke dekket av denne dokumenterte flyten. Dagens påviste transkripsjonsfeil, `credit_balance_exhausted`, er ikke gjenopprettet av denne kodeendringen.

## Partnerforespørsel – sendt og mottak bekreftet

Brukeren autoriserte innsending og bekreftet Mikkel Raaholt / Delveworn samt kontaktadressen. Den godkjente teksten nedenfor og disse kontaktopplysningene er sendt gjennom OpenAIs eget skjema. OpenAI viser «We’ve received your submission.» Ingen dobbel innsending er gjort. Stillingsbetegnelse var valgfri og ble ikke fylt med en antakelse.

Kontaktadressen og den separate adressen til brukerens eksisterende Pro-konto lagres ikke i repoet. Kvittering, bekreftelsestid og kontrollstatus finnes i [SUBMISSION.json](audit/living-dungeon-chatgpt-plan-2026-10-05/SUBMISSION.json) og [skjermbildet](audit/living-dungeon-chatgpt-plan-2026-10-05/openai-submission-confirmed.png). Dette dokumenterer mottak av en interesseforespørsel, ikke tilgang, registrert klient eller støttet innlogging for vår tjeneste.

Website URL: `https://delveworn.app`

Requested capability: `Sign in and ChatGPT plan use for AI requests`

Product description:

> Delveworn — The Living Dungeon is a hosted browser adventure at https://delveworn.app/living-dungeon. Players describe creative actions in their own words, and Tilly, an AI companion, interprets their intent. A deterministic game engine validates proposed actions and preserves the world's rules, consequences and saved progress.
>
> We are seeking approval for Sign in with ChatGPT with optional ChatGPT plan usage for eligible Responses API requests in this remotely hosted product. Players would explicitly authorize their own account's usage. We would follow OpenAI's approved authentication, consent, session and usage-control requirements. Our goal is to let eligible subscribers use their existing plan for the game's text-based action interpretation and dialogue.

## Neste avgrensede leveranse

1. Avvent OpenAIs beslutning og godkjente klientkontrakt for den fjernhostede tjenesten. Forespørselen er allerede mottatt; ikke send samme søknad på nytt. En mottakskvittering er ikke autorisasjon til å aktivere abonnementsbruk. Ikke be om nøkler i chatten.
2. Etter godkjent tilgang: implementer registrert HTTPS-innlogging, identitets-/tillatelseskontroll og beskyttet serverlagring med eksplisitt kontovalgt finansiering. Oppslag, modelloppdagelse og fornyelse må følge samme forespørselsfrist, og ugyldige/frakoblede sesjoner skal aldri gi cachetilgang.
3. Vis engelsk, frivillig tilkobling og aktiv finansiering/bruksgrense. Gi et eksplisitt valg ved brukte kvoter; ingen automatisk betalingsendring. Behold inngang for spillere uten abonnement.
4. Utfør en avgrenset ekte innloggings-/Responses-kontroll når tilgang og prøvebudsjett er avklart. Tale testes separat. Aktiver først etter dette.

## Kontroll og publisering

Publisert spillkode `ad69369` er READY/production på delveworn.app, deployment `dpl_D2Hf8rPBroMeusX4W9W4yaX6U9Nb`. ChatGPT-planvalg er konfigurert avslått. 159/159 enhets-/integrasjonsprøver (35 nye), åtte lokale desktop-/mobiltilfeller og de samme åtte offentlige etterkontrollene består. Typekontroll, berørt lint, produksjonsbygg og lokale/offentlige bilder er kontrollert. Nettleserprøvene bruker simulerte AI-svar. Fullt bevis og kandidatens innloggingsgrense står i [leveranserapporten](audit/living-dungeon-chatgpt-plan-2026-10-05/RESULTAT.md) og `CHECKS.json`.

Den uttrykkelig autoriserte OpenAI-søknaden er sendt og mottak bekreftet. Ingen betalte AI-/tale-/transkripsjonsprøver, nøkkelhenting, betaling eller nye abonnementer er gjennomført. Simulerte svar dokumenterer adapteren og spillreglene; de beviser ikke OpenAIs godkjenning eller støtte i en virkelig konto. Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og førstegangsspillere er uutført i denne leveransen.
