# Hele talekjeden og uttrykkelige NPC-spørsmål

**Senere etterkontroll 29. september:** Tilgangen er gjenopprettet i de kontrollerte API-kanalene. Fire hele talerunder med gjentatt Gary-spørsmål og den norske alternativkjeden består nå på samme kilde `13bf1dc`. [Ny rapport og målinger](../living-dungeon-api-restored-2026-09-29/REPORT.md). Tjenestefeilene nedenfor beholdes som historiske bevis. Fysisk/akustisk kontroll gjenstår.

29. september 2026. Kilde: `972c33f` + `13bf1dc`. Publisert og bekreftet Ready på delveworn.app som `dpl_E3AWAKQsHGNp9E3cHrZhQV4gafFd`, `https://delveworn-h6lk8ut6u-crypto-mickle.vercel.app`.

## Endring

Et ekte forsøk avdekket at «Ask Gary why he is guarding Milo.» ga riktig Gary-dialog første gang, men Tillys gratis oppsummering neste gang. Transkripsjonen var identisk og riktig. AI-instruksjonene skiller nå ny samtale med en figur fra et spørsmål til Tilly om hva figuren tidligere sa. En avgrenset kontroll gjenkjenner uttrykkelige enkeltspørsmål med «Ask/Spør [tilstedeværende NPC] ...», og utelukker refleksjon som svarformat. Den eksisterende ene reparasjonen kan rette feil svar; en ny feil utfører ingenting og blir ikke cached. Tvil, rettelser, frie råd, fraværende eller taleførehetshemmede figurer tvinges ikke inn i en samtale.

Dette endrer nye AI-tolkninger, ikke historisk replay, motor, save-format, stemme, pitch, tempo, modell eller kvoter. Det er en avgrenset sikring, ikke en full parser for alle naturlige formuleringer.

## Måling

`tests/fixtures/voice-timing.ts` registrerer kun faste fasenavn, tid, HTTP-status, lydblokkantall og faste servervarigheter i isolerte testnettlesere. Ingen produksjonsanalyse, rå opptak, samtaleinnhold eller brukerjournaler lagres i denne måleproben. Testopptaket er én syntetisk, forhåndsgenerert setning. Ingen fysisk mikrofon brukes.

Klokken følger Send → transkripsjon → tolkning → lagringshendelse → observerbar romavspilling → første planlagte lydblokk/første ikke-stille samples. Romtid er to renderingsrammer etter synlig avspillingskontroll, ikke en fysisk skjermmåling. Lydtid er AudioContext-planlegging, **ikke akustisk hørbarhet** eller en måling av nøyaktig første ord. Første besøk i en nettleser beviser ikke kald providerstart.

| Første målerunde | Transkripsjon | Tolkning | Romrespons fra Send | Første planlagte lyd fra Send |
| --- | ---: | ---: | ---: | ---: |
| Chromium, første | 1,61 s | 4,39 s | 6,20 s | 7,68 s |
| Chromium, andre | 1,01 s | 2,76 s | 3,95 s | 5,74 s |
| WebKit, første | 1,09 s | 4,12 s | 5,49 s | 6,85 s |
| WebKit, andre | 1,00 s | 3,49 s | 4,72 s | 6,18 s |

Alle fire hadde STT/AI/tale HTTP200 og ferdig lydklokke, men Chromium-runde 2 hadde den ovennevnte samtalefeilen. Derfor var denne nettlesertesten **ikke bestått**, selv om hele lyden ble målt. Dette er et lite utvalg, ikke p95 eller en dokumentasjon av produktmålenes oppfyllelse.

Første rettelse sperret feil oppsummering, men en ny modelldraft kunne gjøre samme feil igjen. Etterkontrollen avviste riktig dette uten å utføre en handling; svarformatet ble deretter strammet inn i `13bf1dc`. Mellomrunden målte også et AI-tidsavbrudd. Endelig kandidat svarte korrekt på et gjentatt norsk spørsmål. Etter endelig publisering svarte AI korrekt på første muntlige Gary-spørsmål, men tale svarte 503; neste WebKit-prøve fikk transkripsjon502. Disse er **ikke beståtte hele talerunder**. Filene `before-*`, `intermediate-*`, `final-*` og `observed-replies.json` beholder skillet mellom funn, rettelse og tjenestefeil.

## Kontrollbevis

- 32 relevante enhetstester før første kandidat; senere **973 tester i hele npm-suiten bestått** etter siste spillkodeendring. Ni nye tilfeller dekker direkte norske/engelske spørsmål, reparasjon, gjentatt feil, recap, rettelse og fraværende mottaker.
- Seks lokale nettleserkombinasjoner for måleproben bestått: normal kjede, kansellering før lagring og ny opplesning uten ny handling, i Chromium og liten iPhone-WebKit.
- Samlet sluttkontroll: **122 offentlige nettleserkombinasjoner bestått**, åtte ekte opt-in-prøver utelatt. De seks måleprobekombinasjonene inngår her; de skal ikke telles som tolv ulike prøver.
- TypeScript, ESLint og produksjonsbygg bestått. En ekte norsk kandidatprøve på hver av de to versjonene ga egen spillerreplikk, egen Gary-replikk og tur 1 → 2 med syntetisk save.
- Hele talerunden på siste kildeversjon og den nye femleddede norske oppfølgingen kunne ikke sluttverifiseres på grunn av kontosperren nedenfor. Ingen automatisk omkjøring maskerer dem som grønne.

## Ekstern sperre og gjenværende kontroll

Den allerede innloggede OpenAI-portalen viste et eksplisitt varsel: **API requests are being blocked / Project spend limit reached**. Prosjektet i portalen heter Vane. Kontoen viste også svært lite gjenstående kreditt. Standardprosjektet viste ingen API-nøkler; Vane viste én aktiv nøkkel brukt samme dato. Ingen nøkkelverdi ble åpnet, kopiert eller endret. Den nøyaktige produksjonsnøkkelen ble ikke hentet ut for sammenligning.

Denne kontosperren er relevant for de samtidige feilene i idé, transkripsjon og tale. De konkrete provider-feilene er ikke bevist å ha samme årsak hver gang; særlig det tidligere tidsavbruddet kan ikke retrospektivt tilskrives beløpsgrensen. Flere betalte prøver ble stoppet ved det eksplisitte kontovarselet. Betaling, hardgrense, modeller og kvoter er uendret.

Når API-tilgangen er gjenopprettet: kjør én avgrenset ny runde av `journey-voice-timing.spec.ts` med opt-in og `journey-options-live.spec.ts` på norsk. Deretter fysisk iPhone/mikrofon, akustisk start/rekkefølge, VoiceOver og førstegangstestere. Se samlet sluttrapport og manuell prøveplan.

Forrige ferdige utgave før denne pakken: `dpl_8CwSK5ee1xGdthrX7vPVYbpaVUws` (`delveworn-k5d9ewj11-crypto-mickle.vercel.app`). Ingen rollback er gjort; siste utgave består regresjonen, og kontosperren gjelder utenfor spillkoden.
