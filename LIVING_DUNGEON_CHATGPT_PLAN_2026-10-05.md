# Living Dungeon: valgfritt ChatGPT-abonnement

## Status 5. oktober 2026

Brukeren har autorisert at vi gjennomfører den anbefalte hybridretningen. Spillerens kreativitet forblir sentral. Koden for å skille serverens API-finansiering fra en betrodd ChatGPT-tilkobling er bygget. Dette er et grunnlag for senere aktivering, ikke en ferdig innlogging eller et løfte om inkludert tale.

**Åpent:** OpenAI-partnergodkjenning for den fjernhostede tjenesten delveworn.app er ikke dokumentert. Ingen forespørsel er sendt. Faktisk OAuth, beskyttet sesjonslagring, fornyelse/frakobling, kontobundet modelloppdagelse og innloggings-/bruksvalg i spillet er ikke implementert. Den offentlige journey-ruten velger fortsatt dagens API-finansiering. De nye kontrollvariablene er serverinterne, avslått i eksempeloppsettet, og kan ikke erstatte godkjent klienttilgang.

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

## Forberedt partnerforespørsel – ikke sendt

Brukeren har nå uttrykkelig autorisert innsending til OpenAI med «Tillatt, kjør på». Tillatelse skal ikke etterspørres på nytt for denne søknaden. Nettadresse, ønsket kapasitet og den godkjente produktteksten er lagt inn i OpenAIs synlige skjema; Submit er ikke brukt.

Obligatoriske kontaktfelter mangler fortsatt: arbeids-e-post, fornavn, etternavn og selskapsnavn. Stillingsbetegnelse er valgfri. En avgrenset gjennomgang av vanlige prosjektdokumenter og offentlig kildekode fant ingen pålitelige kontaktopplysninger. Brukeren er spurt bare om disse opplysningene. Git-noreply-adresse og filsystembrukernavn skal ikke brukes som søknadsidentitet.

Website URL: `https://delveworn.app`

Requested capability: `Sign in and ChatGPT plan use for AI requests`

Product description:

> Delveworn — The Living Dungeon is a hosted browser adventure at https://delveworn.app/living-dungeon. Players describe creative actions in their own words, and Tilly, an AI companion, interprets their intent. A deterministic game engine validates proposed actions and preserves the world's rules, consequences and saved progress.
>
> We are seeking approval for Sign in with ChatGPT with optional ChatGPT plan usage for eligible Responses API requests in this remotely hosted product. Players would explicitly authorize their own account's usage. We would follow OpenAI's approved authentication, consent, session and usage-control requirements. Our goal is to let eligible subscribers use their existing plan for the game's text-based action interpretation and dialogue.

## Neste avgrensede leveranse

1. Motta arbeids-e-post, fullt navn og selskapsnavn; fyll de gjenstående kontaktfeltene og send den allerede autoriserte forespørselen. Registrer innsending bare etter synlig bekreftelse fra OpenAI. Ikke spør på nytt om tillatelse og ikke be om nøkler i chatten.
2. Etter godkjent tilgang: implementer registrert HTTPS-innlogging, identitets-/tillatelseskontroll og beskyttet serverlagring med eksplisitt kontovalgt finansiering. Oppslag, modelloppdagelse og fornyelse må følge samme forespørselsfrist, og ugyldige/frakoblede sesjoner skal aldri gi cachetilgang.
3. Vis engelsk, frivillig tilkobling og aktiv finansiering/bruksgrense. Gi et eksplisitt valg ved brukte kvoter; ingen automatisk betalingsendring. Behold inngang for spillere uten abonnement.
4. Utfør en avgrenset ekte innloggings-/Responses-kontroll når tilgang og prøvebudsjett er avklart. Tale testes separat. Aktiver først etter dette.

## Kontroll og publisering

Publisert spillkode `ad69369` er READY/production på delveworn.app, deployment `dpl_D2Hf8rPBroMeusX4W9W4yaX6U9Nb`. ChatGPT-planvalg er konfigurert avslått. 159/159 enhets-/integrasjonsprøver (35 nye), åtte lokale desktop-/mobiltilfeller og de samme åtte offentlige etterkontrollene består. Typekontroll, berørt lint, produksjonsbygg og lokale/offentlige bilder er kontrollert. Nettleserprøvene bruker simulerte AI-svar. Fullt bevis og kandidatens innloggingsgrense står i [leveranserapporten](audit/living-dungeon-chatgpt-plan-2026-10-05/RESULTAT.md) og `CHECKS.json`.

Ingen betalte AI-/tale-/transkripsjonsprøver, nøkkelhenting, ekstern kontakt, betaling eller abonnement er gjennomført. Simulerte svar dokumenterer adapteren og spillreglene; de beviser ikke OpenAIs godkjenning eller støtte i en virkelig konto. Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og førstegangsspillere er uutført i denne leveransen.
