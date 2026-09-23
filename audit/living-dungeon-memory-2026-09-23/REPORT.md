# Living Dungeon – Tillys faktaminne

23. september 2026. Kode `011a99c`. Tredje avgrensede pakke i arbeidsplanen: F06 og hendelsesgrunnlaget i D.

## Hva som er endret

- Hendelser rekonstrueres fra faktisk utførte steg og forskjellen mellom verden før/etter. Redning, overlevering, byggverk, materiellforbindelser, løfter, rapporter, kamp og ferdsel får stabile referanser til journalhendelsen. Ingen regex løfter replikker til fakta.
- NPC-utsagn, spillerens replikker og Tillys råd er egne kildetyper. Preferanser er fortsatt redigerbare ønsker, ikke dokumentasjon på at noe har skjedd. Et utsagn om gave ettergir ikke et faktisk lån.
- Planer som feiler underveis gir bare hendelsesminner for de utførte stegene. Replikker etter et avbrutt steg huskes ikke som om de ble sagt. Automatisk skade, rapportlevering og avtalebrudd kan fortsatt registreres etter et mislykket forsøk.
- Redning, reparert rute, rombesøk og slutt beholdes som milepæler. AI får maksimalt 40 hendelser og 12 utsagn/råd, valgt fra hele den validerte journalen etter milepæler, relevante ord/person/ting og nyere hendelser. Utelatt detalj er ikke slettet fra lagringen.
- Den gamle blandede «facts»-listen og rå prosaminne brukes ikke lenger som AI-fakta. Dobbeltkopien av `living` er fjernet fra AI-konteksten. Verdensregelenes nåtilstand og aktive avtaler er fortsatt autoritative.
- Journalen skiller «Important events», «Recent outcomes» og «Words and advice». Eksisterende preferansekontroller og mobilpanel videreføres.

## Bevaring og avgrensning

Minnegrunnlaget er en lesemodell fra eksisterende replay, ikke en ny regel eller snapshot som kan overskrive verden. Ingen ny save-versjon kreves. v1–v5 kan leses; v4→v5-fortsettelsen fra forrige pakke beholdes. Ni historiske journaler har identiske SHA-256-hasher for hele den gjenopprettede verden, også med minneavlesning og arkivpakking. Ugyldig journal gir ingen delvis pålitelig minnevisning. Brukerens produksjonsreise ble ikke lest eller brukt som testdata.

Dette gir ikke en full individuell kunnskapsmodell for NPC-ene, eller matematisk garanti mot alle feil i AI-replikker. Modellen får uttrykkelig beskjed om at NPC-er ikke kjenner hele partiets historikk, og at Echo bare lærer av leverte rapporter. Henting er deterministisk ord-/referansebasert, ikke semantisk embeddingsøk. Når historien ikke beviser en metode, skal Tilly uttrykke usikkerheten. Små detaljer kan utelates fra den enkelte forespørselen. Hele ekspedisjonens eksisterende journalgrense gjelder fortsatt.

## Kontroller

- **174/174** motor-, AI-, lagrings-, scene-, dialog- og stemmetester bestod (`unit-final.log`). 22 nye minnetester dekker 112 små handlinger, 110 senere samtaler, faktiske overleveringer, løgn/utsagn/råd/preferanse, delvis utførelse, verktøyfrigjøring, gjenlån, avtalebrudd, rapporter, arkiv og historiske hasher.
- En eksisterende API-test ble oppdatert fra gammel prosaliste til den nye faktakonteksten. Første fullkjøring var 169/170; eneste feil var denne gamle kontraktforventningen. Nye tester fortsatte å verifisere samme underliggende redningshendelse.
- **10/10** lokale nettlesertilfeller med minne, utkast, preferanser og journalgrense bestod på Chromium og iPhone WebKit (`local.log`).
- **10/10** lokale sluttkontroller med minne og full fire-romsreise bestod (`final-local.log`). Seks tilfeller er nye/andre helreisekontroller; fire minnetilfeller gjentas. AI-svarene i nettleserprøvene er simulerte.
- Minnevisning og kildeatskillelse visuelt kontrollert på mobilskjermbilder. En faktisk iPhone/VoiceOver er ikke testet her.
- TypeScript, målrettet ESLint, `git diff --check` og lokalt produksjonsbygg bestod. Første nettleserstart ble blokkert av sandbox-porttilgang; ny godkjent kjøring bestod. Første sandbox-bygg ble stoppet uten resultat; bygget uten den begrensningen bestod (`build-final.log`).
- Syntetiske kontekstmålinger (`context-size.json`): 114–117 journalinnslag; rekonstruksjon rundt 112–122 ms lokalt. AI-konteksten gikk fra 10,4–11,5 kB til 6,4–9,5 kB i de tre prøvene. Dette er byte-/lokalmålinger, ikke tokenpris eller målt responstid i produksjon.

## AI-grunnlag

Prompten får eksplisitt merkede fakta og andre kilder, og prøves med kontrasteksempler. Dette følger prinsippene om tydelige grenser mellom instruksjoner/kontekst og representative evalueringer i [OpenAI Docs: Prompt engineering](https://developers.openai.com/api/docs/guides/prompt-engineering). Modell, stemmeprofil, lydlagring og kvoter er uendret.

## Publisering og ekte AI

**Publisert på https://delveworn.app** med kode `011a99c`. READY-bygg `dpl_7txKRw2jqc19WaC5psLxNPuTCS9F`, https://delveworn-r3k2dhytz-crypto-mickle.vercel.app. Domenet ble flyttet etter at de tre reelle AI-prøvene bestod (`deploy-final.log`, `promote.log`, `inspect.log`).

**3/3 ekte AI-prøver bestod** på det separate bygget, med syntetiske reiser og ingen skriving til brukerens lagring (`live-ai.json`, `live-ai.log`). Svarene ble kontrollert både maskinelt og lest:

1. Etter 112 små handlinger: Tilly svarte at Garys jernnøkkel ble lånt, brukt til å frigjøre Milo og levert tilbake. Hun skilte den oppfylte returavtalen fra det fortsatt aktive løftet om å unngå ild.
2. Milo påstår at Gary lånte bort nøkkelen, men ingen overføring er utført: Tilly svarte at dette var Milos utsagn og at Gary faktisk fortsatt har nøkkelen.
3. Kevin kaller hammeren en gave etter et virkelig lån: Tilly svarte at replikken ikke hadde opphevet den aktive returavtalen.

Alle tre svar var `reflect` uten nye fysiske handlinger eller turforbruk. Server-Timing lå på omtrent 3,3–5,3 sekunder; CLI-rundturen var 6,9–9,8 sekunder og inkluderer verktøyoppstart. Dette er tre eksempler, ikke en måling av p95 eller garanti for alle formuleringer.

Første CLI-kjøring fra `frontend/` opprettet ved en feil prosjektet `crypto-mickle/frontend`, fordi eksisterende Vercel-kobling ligger i reporoten. Ekstraprosjektet og dets testdeploy ble slettet (`deploy-cleanup.log`), og den lokale feilkoblingen ble fjernet. delveworn.app ble ikke flyttet. Ny kjøring bruker verifisert eksisterende `delveworn-app` fra reporoten (`deploy-final.log`).


**10/10 offentlige nettleserprøver bestod** på det publiserte domenet (`public.log`): minnet etter over 100 små handlinger, preferanseendring uten turforbruk, reload, tydelig kildeatskillelse og full fire-romsreise med lagring/slutt. Desktop Chromium og iPhone WebKit ble brukt. Produksjonens mobile minnevisning ble visuelt kontrollert. Nettleserprøvene brukte simulerte AI-svar; de tre separate kallene over brukte ekte AI.

## Neste arbeid

F12/F13 og resten av C: navneskilt som følger figuren, synlige tau/materialkoblinger, oppdagbare løse ting, liggende mobil og introduksjon som viser dagens frie spill. Individuell NPC-kunnskap, mer presis semantisk språkvalidering og større fysisk frihet følger senere.
