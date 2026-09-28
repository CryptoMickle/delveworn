# Living Dungeon – samtale og mobilutfall, pakke 24

29. september 2026. Kildecommit `0f7ae6b`. Kandidat `dpl_8CwSK5ee1xGdthrX7vPVYbpaVUws`, https://delveworn-k5d9ewj11-crypto-mickle.vercel.app. Publisering til https://delveworn.app er bekreftet av promote-loggen. Hoveddomenet er etterkontrollert som Ready på samme deployment. Forrige publiserte utgave var `dpl_Bo6VeBVesLXKh4PFqLbLVosz3Hkw` (tilgjengelig ved eventuell tilbakeføring).

## Endret

- Avklaring har et eget tomt svarfelt; den opprinnelige forespørselen vises separat og beholdes i samtalekonteksten. Bytte av tilnærming gjenoppretter opprinnelig tekst bare når det ikke finnes en ny tekst å bevare.
- Mobilens faste kontroller viser siste svar/utfall og en lenke til hele forklaringen. Kun én kort resultatvisning. Råd har egen overskrift. Den dynamiske høyden reserveres i oppsettet og den åpne taleboblen legges over kontrollene.
- Ingen endring i spillregler, AI-instruksjon, modell, Marin, opplesningsrekkefølge, kvoter eller lagringsformat.

## Kontroll

24 offentlige etterkontroller på ferdig publisert utgave består: 16 nye samtale-/layoutkontroller og åtte tale-/inspeksjonskontroller. Se `public.log`, `production.log` og `public-iphone-*.png`. Ingen virkelige taleopptak brukes i disse deterministiske UI-kontrollene.

50 lokale kombinasjoner av Chromium og iPhone-WebKit består: 16 nye samtale-/layoutkontroller, 12 direkte-handling/avbrudd-kontroller, 14 liggende/rotasjon/tastaturkontroller og åtte tale-/inspeksjonskontroller. Se `regression.log`. Første målrettede WebKit-runde hadde også åtte beståtte, som overlapper regresjonskjøringen og ikke telles dobbelt. Produksjonsbygg, TypeScript og ESLint består. Skjermbilder av 320, 844 og 932 med stor tekst er visuelt lest. Nettleserprøvene bevarer separate hoved- og utvidede lagringer og viser at et sent avbrutt svar ikke utfører en gammel handling.

Åtte virkelige forespørsler mot den uendrede offentlige AI-serveren er lagret med forslag, faktiske utfall og validerte syntetiske lagringer:

| Forløp | Resultat |
| --- | --- |
| Gary: to råd → «den første … ikke gjør det enda» → «sett den der først, ikke ring» → «nå kan du ringe den» | To råd uten tur; bare flytting på tur 1; ringing på tur 2 og faktisk reaksjon fra Gary. |
| Kevin: «gi ham hammeren tilbake» → «få den som gave i stedet» | Retur holder løftet; deretter reell gave/eierskap, mens det allerede holdte løftet beholdes. |
| Witness: forklar rapporten uten handling → «da stenger vi den, ikke slå noen» | Råd lar rapporten vente; kanal stenges, ventende rapport stoppes, Echo lærer ikke den. |

`live-verification.log` bekrefter forslagssjekk, replay, turer, faktisk lydkilde, eierskap, løfte og rapportstatus. `norsk.json`, `kevin.json` og `witness.json` inneholder hele kontrollgrunnlaget. Kast var styrt til suksess; rådspørsmålene kostet ingen tur. Kevin/Witness er egne forberedte motorforløp, ikke én ubrutt naturlig gjennomspilling fra Gary. AI svarer fremdeles på engelsk etter dagens språkvalg. Ingen statistisk språkgaranti, menneskelig førstegangstest eller akustisk iPhone-test påstås.

## Videreføring

Den tidligere natt-automasjonen er oppdatert etter brukerens nye bestilling om å fortsette til planen er ferdig. Oppdatert arbeidsplan avgrenser de gjenværende leveransene: talekjedemåling, gjennomgang mot A–H/sluttscenarioer, journal/driftskontroll og samlet rapport. Den gamle tidsfristen er fjernet. Automatiseringen skal pause når de gjennomførbare leveransene er ferdige og eksplisitt rapportere nødvendige manuelle kontroller.
