# Engelskpakke publisert – ekte etterkontroll

29. september 2026, ferdig ca. 07:20 Europe/Oslo, etter brukerens «Prøv nå».

## Publisert

**delveworn.app bruker nå `dpl_C7tRHt4hafzKoZ1LR9hFthJZoH6o`, kilde `344c276`, bekreftet Ready.** URL `https://delveworn-mwrqs9vwj-crypto-mickle.vercel.app`. Den inkluderer den engelske språkavgrensningen fra `e8f28a2` og testmålingen fra `949cb94`.

Engelsk brukes i AI-instruksjoner, aktuelle samtaleprøver og videre arbeidsplan. Eldre Witness Gate-kode velger engelsk uavhengig av nettleserspråk. Historisk spillertekst, replay-versjoner, saves, Marin, modeller og kvoter er beholdt. Full oversikt over språkpakken og tidligere lokal kontroll ligger i [opprinnelig rapport](REPORT.md).

En liten serverendring gjør fremtidige API-feil mulig å undersøke: `providerFailure` inneholder HTTP-status, en tillatt kjent feilkode (ellers `other`) og eventuelt numerisk Retry-After. Oppstrøms feilmelding, fritekst, vilkårlige feilkoder, konto-ID-er, nøkler og hoder videresendes ikke. Ingen samtalelogg eller automatisk omforsøksløkke er lagt til. Feltet er teknisk feildata, ikke spillerrettet forklaring.

## Ekte AI-kontroll

Alle fem avgrensede kandidattilfeller er bestått samlet:

1. «Continue.» fullfører en avbrutt konstruksjonsplan etter journalpakking uten å bygge gjenstanden på nytt.
2. «No, put it near Milo first. Do not ring it yet.» endrer plasseringen og lar være å ringe.
3. «Ring it.» bruker den samme eksisterende gjenstanden.
4. En brukt opp gjenstand gir ingen fysisk effekt.
5. En gjenstand som ble liggende i et annet rom gir ingen fjernhandling; Tilly forklarer at man må tilbake.

Den offentlige femleddede engelske samtalen består på endelig produksjon: to alternativer → «The second one, but do not do anything yet.» → «Why?» → inspisere Gary/gå → «Do it.» → «What did we just do?». De tre første gir bare råd og bruker ingen tur. Utførelsen plasserer bjellen ved inngangen og ringer den; to konkrete trinn blir turn 2. Oppsummeringen bruker ingen ekstra tur. Utfallet overlever reload, og begge hovedlagringens sentinelverdier er bevart. De fem faktiske app-svarene er HTTP 200 med ekte AI-proposals; responstid 2,28–11,53 sekunder i dette lille utvalget.

## Feil som faktisk ble observert

Første kandidatserie ga to riktige svar og deretter en provider-feil. Oppfrisket OpenAI-portal bekreftet tilgjengelig kreditt og at beløpsgrensen ikke var nådd. De tre gjenstående tilfellene ble gjennomført med 65 sekunders mellomrom, fra det samme vellykkede lagrede steget. De to første ble ikke kjørt på nytt.

Etter første promotering (`dpl_5Sh5Hou7BM7UAsuVYsDuhmwaC9Yt`) stoppet også den offentlige alternativkjeden på tredje svar, «Why?». De åtte øvrige samtale-/mobilkontrollene hadde bestått. Diagnosen ovenfor ble derfor lagt til. De tre nøyaktige syntetiske forespørslene fra nettlesertracen ble kontrollert på diagnosens kandidat med opprinnelig mellomrom; alle svarte med gyldige engelske råd. Deretter ble diagnosen promotert, og hele femleddskjeden bestod.

**Den eksakte årsaken til de to provider-feilene er ikke bekreftet.** De inntraff før diagnostikkfeltet fantes. Ingen rate-limit-, kreditt- eller stabilitetsgaranti utledes av at senere forsøk lyktes. Hvis feilen kommer tilbake, kan den nå undersøkes fra status/kode uten rå samtaletekst. Ingen modell-, nøkkel-, betalings- eller kvoteendring er gjort.

Denne etterkontrollen gjorde totalt **17 ekte app-forespørsler**: 6 i kandidat/fortsettelse, 3 i første offentlige samtale, 3 diagnostiske gjenspillinger og 5 i sluttprøven. 15 ga ekte AI-forslag; 2 ga unavailable/provider. Det er ikke 17 feilfrie kall eller en lasttest. Nye tale- og transkripsjonskall ble ikke utført; Marin-kjeden ble kontrollert tidligere samme morgen, og den nye koden endrer ikke tale.

## Øvrig kontroll og grenser

- **18 målrettede enhetstester består** etter diagnoseendringen, inkludert seks nye feilgrenseprøver. De kontrollerer ingen automatisk retry, ingen feilsvar i cache, ingen forslag ved feil, tillatt feilkodemetadata og ingen lekkasje fra ukjente/malformede svar.
- TypeScript, ESLint og Vercel-produksjonsbygg består. Den tidligere fullrunden med 973 enhetstester og 26 lokale nettleserkombinasjoner ble ikke gjentatt uten behov.
- **12 relevante offentlige nettlesertilfeller består samlet:** åtte samtale-/mobiltilfeller, tre simulerte tale-/avbrudds-/retry-tilfeller på språkpakken, og den ekte engelske femleddskjeden på siste diagnostikkutgave. Kun sistnevnte bruker ekte AI i denne nettlesergruppen. Playwright-retries er 0; mislykket første prøve og etterfølgende undersøkelser er bevart separat.
- Mobil 390×844, liggende 932×430 med stor tekst og det faktiske bjelleutfallet er visuelt kontrollert. Rom og utfallstekst er forståelige; den lange oppsummeringen har tilgang til Full details.
- Alle API-/nettleserprøver bruker syntetiske reiser og egne kontekster. Ingen faktisk brukersave eller mikrofon er åpnet. Historiske hoved-, øvings- og sidegrenlagringer er bevart.

Fysisk iPhone/mikrofon, akustisk førstelyd/rekkefølge, VoiceOver, skjermlås og fem førstegangstestere er fortsatt uutført. Følg [manuell prøveplan](../living-dungeon-completion-2026-09-29/MANUELL_PROVEPLAN.md), med engelske spillbeskjeder. Automatiseringen forblir PAUSED; ingen ny ønskeliste eller automatisk betalt prøveserie er startet.

## Bevis

`resumed-candidate.*`, `resumed-remaining.*`, `options-first.json`, `public-first.log`, `provider-live.*` og `options-final.json` bevarer hele den avgrensede prøvehistorikken. `provider-unit.log`, `provider-types.log`, `provider-lint.log`, `provider-deploy.log`, `public-voice.log` og `public-final.log` viser kontroller. `provider-promote.log` og `production-final.log` bekrefter siste utgave. Representative bilder er `public-mobile-390.png`, `public-landscape-932.png` og `options-final.png`.

Diagnostikken bruker det dokumenterte skillet mellom HTTP-status og stabil error.code i [OpenAIs feilreferanse](https://developers.openai.com/api/docs/guides/error-codes); ingen automatisk retry-policy er innført.
