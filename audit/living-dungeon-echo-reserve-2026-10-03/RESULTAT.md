# LD12: Echos fysiske vannreserve

Status: publisert og kontrollert på delveworn.app. Motorversjon 812385a, endelig kode c4d8e8b. Deployment dpl_2JisLMt9haU9mkv2r2RmCoWSThue er READY, promotert og bekreftet på domenet.

## Spillerforskjell

Nye prøveåpninger får en uttrykkelig versjonert, endelig vannkrukke hos Echo. En faktisk levert ildrapport varsler at han vil hente den. Spilleren får et helt forsøk til å reagere. Echo går til krukken og setter den ved posten sin. Han må kunne handle og være innen rekkevidde for å slukke en brennende treff med den ene vannmengden. Treffskaden står, vannet brukes opp, og han får ingen permanent våt tilstand eller generell ildimmunitet.

Spilleren kan flytte eller ta krukken, bruke vannet, skade den, forhandle om den eller lokke Echo bort. Vanlig gulvplukking beholder eksisterende regler og Echos eierskap; dette innfører ikke en ny skjult tyveribegrensning. Tom metallkrukke kan gjenbrukes. Stoppede og ventende rapporter utløser ikke forberedelsen. Ingen gjenstander eller vann opprettes ved rapport, retur eller reload.

Den gamle ildrapportens røyk-, treff- og antennelsesfordeler er fjernet bare i den nye merkede varianten. Andre uavhengig leverte rapporttyper beholder sine regler. Et voldelig fakkelkast kan derfor fremdeles gi en egen voldsrapport; dette er ikke en skjult ekstra ildstraff.

Før Echo er besøkt, avslører ikke AI-kontekst eller journal fremtidig plassering eller reserve. Gammel v16 uten markøren og alle eldre lagringer beholder sine regler. Eksisterende malt Delveworn-krukke brukes.

## Kontroller

- 27 registrerte historiske verdens- og minnepar er identiske med publisert 109ec43, inkludert tidligere gate-toll-suksess og avslag.
- Uavhengig kodegjennomgang kjørte 107 assert-kontroller i et separat skript. Disse er ikke 107 nye vedvarende tester. De dekker blant annet versjonsbinding, faktisk rapportkilde, varselvindu, rekkevidde, eierskap, engangsbruk, blandede rapporter og komprimering.
- Gammel ildverden og avspillingssteg er dessuten uendret ved kontrollerte kast 0, 70 og 99.
- Utvidet nettleserrunde består 4/4 i Chromium og emulert iPhone WebKit, med synlig antennelse/slukking før gjengjeldelse, reload og seks beskyttede lagringsplasser. Skjermbildene er sett manuelt. Den første kjøringen brukte en foreldet dørknapp i testharnessen; den er rettet til den faktisk synlige knappen.
- 13/13 fokuserte tester, deretter 2/2 berørte minnetester. Full TypeScript, core/UI-lint og diffkontroll består. Produksjonskandidat 812385a bygget READY på dpl_4HQx1nTsZg639e38BVwyiUGhcLim. Første samlede regresjon ga 777/779. To historiske tester opprettet sin «gamle» verden med dagens newOpeningSave, som nå korrekt har reserve-markøren. Testgrunnlaget rettes til eksplisitt umerket v16, med de samme gamle forventede hashene. De to berørte hele testfilene og reservefilen er kontrollert på nytt: 42/42, inkludert en separat ny startmarkørtest. Gamle forventede hasher er uendret. Runtime var uendret. Full TypeScript/lint består igjen. Offentlig kontroll av motoren: 10/10 på desktop og emulert iPhone, inkludert levert/stoppet/historisk rapport.
- Uavhengig gjennomgang av 8 faktiske interpreter-payloads mot simulert provider bekrefter skjult fremtidig reserve og korrekt språk for lagret, varslet, båret, klar, utilgjengelig og oppbrukt reserve.

En offentlig mobilskjermdump viste reserve-merket over spillerens navn. Den eksisterende plassberegningen for navn får nå merket som et hinder, slik at den kan velge en ledig plass. Dette endrer bare presentasjon. Egen reell geometriassert kontrollerer at navn og merke ikke overlapper under slukkingen. Den rettede lokale layoutkontrollen består 4/4 på desktop/emulert iPhone; mobilbildet er sett. Kilde c4d8e8b inneholder bare denne data-attributtendringen, geometriasserten og korrigerte historiske testgrunnlag sammenlignet med motorversjonen 812385a. Det nye produksjonsbygget består. Offentlig etterkontroll av disse fire overlappende tilfellene består 4/4 på c4d8e8b. Sluttbildet er visuelt kontrollert. Feilloggspørringen returnerte ingen feiloppføringer for den endelige deploymenten; dette er en avgrenset kontroll, ikke et generelt driftstilgjengelighetsbevis.

## Forbruk og avgrensning

Denne LD12-pakken bruker 0 betalte AI-kall, 0 provider-kall og 0 TTS. Nettleserprøvene bruker ordinære handlingsforslag fra en simulert provider og faktiske motorregler; de er ikke bevis på en ny live-AI-forespørsel. Tidligere ekte svar er separat arkivert i sosialpakken.

Fysisk iPhone, mikrofon, hørbar tale, VoiceOver og menneskelige førstegangsspillere er uutført. Simulerte spillerrollers tidligere vurderinger begrunner leveransen, men beviser ikke menneskelig spilleglede. Ingen brukerlagring er lest eller endret.

## Lagring og eventuell tilbakeføring

Den valgfrie save-markøren echoReserveVersion:1 er bare gyldig for v16 og inngår i validering og handlingsbinding. Nye starter bruker markøren; tidligere v16 får den ikke automatisk. En tilbakeføring må beholde lesestøtte og gjenspilling for markøren. Direkte tilbakerulling til 109ec43 er derfor ikke en trygg tilbakeføring for nye opprettede prøveåpninger; bruk en fremoverretting eller en kandidat som beholder markørens motorregler.

## Videre

LD13: undersøk de konkrete, innfangede avvikene der Milo-hjelp og nærhet bare ble omtalt, samt Echos uklare eget motiv. Ingen nye rom som fyll.
