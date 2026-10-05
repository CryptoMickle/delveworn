# API-tjenestene gjenopprettet etter brukerens påfyll

Kontrollert 5. oktober 2026 kl. 21:21 Europe/Oslo mot faktisk publisert `https://delveworn.app`, spillkode `ad69369`. Brukeren bekreftet kredittpåfyll etter vårt konkrete tilbud om å kontrollere transkribering, AI-tolkning og opplesning separat. Ingen saldo, nøkler eller betalingsopplysninger er hentet. Denne kontrollen krever ingen ny publisering.

## Faktiske resultater

| Kontroll | Utfall | Målt total klienttid | Forsøk |
| --- | --- | ---: | ---: |
| Transkribering | HTTP 200; korrekt «Look at Gary. Show my satchel.» | 2,357 s | 1 |
| Marin-opplesning | HTTP 200; 117 904 byte gyldig PCM, 2,456 s lyd, ikke stille | 2,267 s | 1 |
| Kreativ tolkning | HTTP 200; `source: ai`, klart og motorvalidert dialogforslag | 3,974 s | 1 |

Prøvene er tre ulike serverforespørsler. Taleprøven bruker en tidligere generert syntetisk WAV, ingen opptak fra brukeren. Marin-prøven bruker gjeldende stil og PCM-oppsett. Første mottatte lydbyte kom etter 1,761 s; dette måler transport, ikke når en spiller hører første lyd. Bevart PCM og WAV ligger her for eventuell senere hørbar vurdering.

AI-prøven bruker en ny syntetisk kampanjelagring med egen runId. Spilleren forsøker Milos inspector-bløff og spør Gary om inspeksjonen. Gary svarer relevant ved å kreve autoritet. Forslaget inneholder bare spillerens og Garys dialog; ingen nøkkel, frigjøring, avtale eller portåpning innvilges uten forespørsel. `checkProposal` består. Forslaget er ikke utført eller lagret i en brukerreise. Tolkningsserveren oppgir 1 providerforsøk, 24 397 input-tokens, 181 output-tokens, 0 cachede input-tokens og 2,812 s providerfase. Dette er én ny prøve og ingen dokumentert før/etter-tidsgevinst eller garanti om responstid.

## Prøveforbruk og historikk

Én planforespørsel / ett upstreamforsøk, én transkripsjon og én taleforespørsel / ett upstreamforsøk er fullført. Ingen manuell gjentakelse eller ekstra prøver er kjørt. En egen liten gjenopprettingsramme ble reservert før kallene, med konservativ sum mot den eksisterende rammen. Den er nå avsluttet.

Den gamle `living-dungeon-flow-2026-10-04/PAID_CHECK_BUDGET.json` er uendret; dens ene ukjente providerantall er fortsatt ukjent og regnes konservativt som inntil to. Det er ikke nullstilt, endret til kjent eller brukt for å omgå den gamle testløperens stoppregel. Med det nye faktiske forbruket er konservativ samlet øvre grense 10 planforespørsler, 11 providerforsøk, 2 transkripsjoner, 2 taleforsøk og 5,007 s mottatt lyd. Målt mottatt lyd er ikke en verifisert fakturering. [Ny avgrenset ramme og registrering](BUDGET.json) og [faktiske svar, tidsmålinger og kontrollresultater](CHECKS.json) dokumenterer dette.

## Praktisk status og gjenstående kontroll

Kredittfeilen blokkerer ikke de tre publiserte serverrutene i denne prøven. Modeller, Marin, kvoter, spillkode og alle brukerens produksjons-, øvings-, sidegren- og historiske lagringer er uendret. Automatisk oppfølging forblir PAUSED. ChatGPT-abonnementsbruk forblir avslått og venter fortsatt på faktisk partnergodkjenning.

Fysisk mikrofon, iPhone/Safari/Chrome, hørbar Marin-avspilling, VoiceOver og førstegangsspillere er uutført. Prøvene beviser serverfunksjon, ikke at en bestemt nettlesers tillatelse eller lokale avspilling virker. Neste praktiske kontroll er brukerens nye Voice play-forsøk med faktisk mikrofon; ved en ny feil følges den konkrete sikre feildiagnosen. Utvidet faktisk kø-/reparasjonsmåling er fortsatt ikke utført og inngår ikke i denne avgrensede gjenopprettingen. Eksisterende grafikkrest med malt forkledning er også fortsatt åpen.
