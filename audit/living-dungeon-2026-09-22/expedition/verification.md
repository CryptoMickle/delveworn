# Seks rom til Echo

Publisert 22. september 2026 ca. 01:31 Europe/Oslo. Kode b5f58ec.

Produksjon: https://delveworn.app/living-dungeon/expedition
Immutable: https://delveworn-f55hhxmyx-crypto-mickle.vercel.app
Deployment: dpl_9zxaoTjDaYFpqQLM6MHaZYp4kzzK, Ready og alias verifisert.

## Leveranse

Ny scenario-ID `first-expedition-v1` styrer seks rom: Milo-redning, Kevin og første vitne, Nells dokument med valgfri redning, rapportens skjebne, eskorte med Rooks valg, Echo. Faste rommål og tidligere rapportering gir en kortere sammenheng mellom handling og fiendens forventning. Etter Echo kan spilleren stoppe med en lagret avslutning eller fortsette til skiftende rom.

Ny runde er standard for helt nye spillere. Tidligere lagringer uten scenario-ID spiller fortsatt det opprinnelige tolvromskapittelet. `/living-dungeon/expedition` har en separat lagringsplass, slik at tidligere spillere kan prøve seksromsrunden uten å starte på nytt i den gamle.

Ingen endring av gamle journaler eller v6-checksummer. Tre historiske tilstander fra publisert kode 1760e8a testes mot SHA256 av hele tilstanden: pågående Milo-plan, tidligere misforståelse og offentlig vitnerapportering. Tidligere versjoners replay beholder sine eksisterende motorer.

AI får rommets faktiske mål. Rooks selvutledede regler skilles fra spillerbekreftede regler. Knappen som ber henne bruke erfaringene gjelder også rom der målet er et dokument eller en rapport, ikke bare redning.

## Kontroller

- 431 enhetstester bestått etter siste geometriendring. Seks fullførte simuleringer dekker diskret/offentlig rute og alle tre geometri-varianter. Hver plan sammenlignes med forhåndsberegnet helse/energi, og hver fullføring gjenopprettes fra journal.
- TypeScript, ESLint og diff-kontroll bestått.
- PC, Android og liten iPhone: full seksromsekspedisjon, avslutning, gjenopplasting og rommet etter Echo. Lagringsbytte og frisk start kontrollert på alle tre.
- Siste flytting av Nells dokument er deretter kontrollert med en ny full PC-runde og visuell kontroll på mobil i integrert nettleser.
- 18 eksisterende desktop-scenarier passerte i første regresjonskjøring, inkludert hele tolvromskapittelet, tutorial, AI-refleksjon/rettelse og historisk norsk lagring. To Kevin-tester fikk feil startfixture fordi den nye felles testoppsettingen la inn en startlagring før deres egen fixture; oppsettet er flyttet inn i start-hjelperen. Begge Kevin-tester passerte deretter (se final-desktop.log). Ingen produktfeil lå bak disse to testfeilene.
- To ruter simuleres: diskret og offentlig Storm. Sistnevnte gir stormtilpasning og Storm Ward basert på rapporter fra ulike rom. Enkeltromsrapporter kan ikke skape et Echo-forsvar.
- Kevin-tjenesten er opptjent gjennom redning. Den kan stenge rapportkanalen før Rooks synlige beskyttelse blir rapportert i eskorterommet.
- Mellomrom påstår bare fysisk tilpasning for force/mercy/storm, som faktisk endrer geometri/vern/farer. Cunning kan fortsatt bygge Echo Snare i bossrommet. Storm-farer legges ikke inni en vegg.

## Visuell kontroll

Første rom og Nells rom kontrollert i integrert nettleser. De malte rommene og større figurer beholdes. Dokumentet er flyttet ved siden av Nell slik at etiketten ikke ligger oppå det. Avslutningen bruker korrekt entall/flertall. Bilder: nell-mobile.png, nell-desktop.png og conclusion-desktop.png.

## Publiseringskontroll

- Ready og delveworn.app-alias bekreftet. Ny rute viser ROOM 1 OF 6 og egen lagring.
- Opprinnelig produksjonsrunde lest uten handlinger: CHAPTER I, Milo fri, rom 1, tur 13, helse 40, energi 14, Saved on this device. Uendret fra før publisering.
- Tre ekte AI-svar, alle source=ai: refleksjon 3,574 s; Kevin-plan 4,741 s; Nell-plan 3,909 s.
- Etter Milo foreslo Rook protect/innocent-at-risk som en antakelse. Testspilleren bekreftet og la til avgrenset no-harm. Kevin-planen nevnte regelen og frigjorde ham etter 19 turer, helse 37, energi 16.
- I rom 3 tok Rook hensyn til både regelen og dokumentmålet: distraksjon → frigjør Nell → les seglet. Dokumentmålet fullført etter 12 turer, helse 37, energi 20. Hele utførelsen stemte med forhåndsberegning, og journalreplay gav identisk tilstand.
- Testen brukte bare en in-memory ekspedisjon gjennom spillets API. Den leste eller skrev ingen nettleserlagring. Se production-ai.json/log og check-companion-production.ts med MIND_CHECK_CAMPAIGN=first-expedition-v1.

## Begrensninger

Dette er ett ekte AI-forløp, ikke en statistisk evaluering. Kevin-planen var lovlig, men lengre enn det gode manuelle eksemplet (19 mot rundt 12 turer), og tok 3 helse. Optimal planlegging er ikke bevist.

Ingen eksterne spillertester. Dette beviser spillbarhet og beregningsmessige forskjeller, ikke at en ny spiller forstår dem. Nye korte rom er versjonerte; endringer i senere regler/geometri må bevare publiserte scenariojournaler. Lange beslutningskolonner og videre balanse/AI-evaluering står fortsatt i kø.
