# Samtale, avtale og utførelse følger spillerens beskjed

29. september 2026, ferdig ca. 12:17 Europe/Oslo. Publisert kilde `d013bc9`, med rettingene fra `34c1580` og `ff4e3ef`.

## Endringene

1. En strukturert AI-tolkning som fortsatt bryter en spillregel etter det ene tillatte reparasjonsforsøket blir en avklaring uten effekter, avtale eller tur. Spilleren kan svare kort og beholde ideen og forklaringen i samtalen, også etter inspeksjon av en annen figur. Dette vises ikke lenger som en provider-feil med «Retry this idea». Faktiske API-feil beholder retry-flyten.
2. Når Gary bare forklarer sine vilkår, er et rent muntlig mottilbud trygt. Et høyt terningkast kan ikke fjerne svaret og øke mistanken. Spørsmålet godtar ingen avtale og gir ingen nøkkel, frigivelse eller åpen port. En faktisk forhandling beholder usikkerheten sin.
3. Gary skal ikke si spillerens nøkkelløfte. En avgrenset kontroll av nye svar fanger den observerte varianten «I promise to return your key» fra Gary når spilleren har godtatt et return-key-løfte. Høyst én omskriving av NPC-tekst er tillatt; verdensendringer, risiko, avtaler og spillerreplikk kan ikke endres av denne omskrivingen. Feilet omskriving blir ikke utført eller mellomlagret.
4. «I accept those terms. Lend me the key so I can free Milo.» ber om lån, betaling og løfte. Den frigjør ikke automatisk Milo og åpner ikke porten. Et for omfattende forslag repareres én gang, eller returneres som en avklaring uten virkninger. «Borrow the key, then free Milo and open the gate» kan fortsatt utføre den uttrykkelig bestilte rekken. Kontrollene er bevisst avgrenset til tydelige nøkkellånsfraser; de er ikke en generell garanti mot alle semantiske AI-feil.

Alle kontrollene gjelder nye tolkninger. Historisk replay, lagringsversjoner, faktiske brukerlagringer, Marin, modeller og kvoter er uendret. Ingen norskstøtte er lagt til; spillet er på engelsk.

## Kontrollbevis

- **48 målrettede enhetstester består**, inkludert mekanisk avklaring, risiko, feil taler, uendret mekanikk ved tekstretting, avvisning av overflødige handlinger, sammensatt eksplisitt forespørsel og historisk replay (`unit-final.log`).
- **38 ulike lokale nettleserkombinasjoner består samlet**: eksisterende samtale/mobil/retry samt fire nye forløp på Chromium og iPhone-WebKit. Etter siste spillkodeendring ble de åtte berørte kombinasjonene kontrollert igjen (`scope-first.log`, `scope-final.log`).
- **Åtte offentlige etterkontroller består** på endelig produksjon (`public.log`). Nettlesertestene bruker virkelig klient, servervalidering og spillmotor, men simulerer selve modellsvaret. Sentinelverdier for hovedlagringene forblir uendret.
- TypeScript, ESLint, diff-kontroll og Vercel-produksjonsbygg består. Mobilbilder av avklaring, redning, lånets utfall og fullstendige detaljer er visuelt gjennomgått. `loan-before-rescue.png` viser Milo bundet og porten lukket etter overleveringen.
- To midlertidige testasserts ble rettet: en komprimert oppsummering viser ikke nødvendigvis hele Gary-replikken, og en lånt nøkkel bæres av spilleren, men **eies fortsatt av Gary**. Første feilende testlogger er beholdt. Disse var testfeil, ikke en grunn til å endre spillets utlånsregler.

## Ekte AI-prøver og funn underveis

Fem faktiske AI-appforespørsler, alle med syntetisk øvingsdata. Appen kan selv bruke sitt eksisterende ene reparasjonsforsøk; tallet er appforespørsler, ikke nødvendigvis antall modellkall. Ingen ekte STT/TTS-prøve i denne leveransen.

- `negotiation-live.json`: Før rettingen fikk et rent spørsmål om vilkår usikker risiko. Offline kontroll av det faktiske svaret ved høyeste kast viste at informasjonssamtalen kunne feile.
- `terms-live.json`: Det rettede spørsmålet består også ved høyeste kast. Neste ekte svar overførte nøkkelen riktig, men ga Gary spillerens løfte. Strukturelle assertions bestod; gjennomlesing av replikken avdekket feilen. Dette er ikke ført som en fullstendig vellykket samtale.
- `terms-final.json`: Etter talerrettingen var løftets taler riktig, men forespørselen utførte også redning og portåpning. Kontrollscriptet feilet på dette. Filnavnet er historisk; denne prøven er **ikke** sluttbevis.
- **`terms-scope-final.json`: Den siste prøven på kandidaten består.** Den gjenopptar kun det opprinnelige spørsmålet fra den syntetiske lagringen og sender én aksept av lån. Spilleren lover å returnere nøkkelen, Gary svarer «Good. Take it—but bring it back before you leave», osten overføres, nøkkelen bæres av spilleren, Milo forblir bundet og porten lukket. Den riktige risikoen beholdes. Målt 11,8 sekunder inkluderer Vercel CLI-tilgang og er ikke en måling av vanlig mobilrespons.

Kandidaten var tilgangsbeskyttet; den siste AI-prøven brukte eksisterende Vercel-tilgang før domenet ble flyttet. Ingen brukerprofil, brukerlagring eller mikrofon ble åpnet.

## Publisering og avgrensning

**Aktiv:** `dpl_ESmpitq295i1M25Q9kHRCp4AjDHR`, `https://delveworn-1h5os3js8-crypto-mickle.vercel.app`, kilde `d013bc9`. Promotert til delveworn.app etter bestått ekte kandidatprøve. Domeneinspeksjon bekrefter Ready. Se `deploy.log`, `promote.log`, `production.log` og `public.log`. Tidligere delutgaver `34c1580` og `ff4e3ef` er erstattet av denne versjonen.

Fysisk iPhone, virkelig mikrofon, hørbar opplesning, VoiceOver, skjermlås og fem førstegangstestere er fortsatt uutført. Bruk eksisterende engelske manuelle prøveplan. Sporadiske provider-feil er ikke bevist borte. Automasjonen forblir PAUSED; den avgrensede planen utvides ikke til en ny ønskeliste.
