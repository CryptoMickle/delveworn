# Sluttrapport for den autoriserte nattøkten

**Oppdatert 29. september kl. 06:38:** API-tilgangen fungerer igjen i de faktiske kontrollene. Fire hele talerunder i Chromium/WebKit og den femleddede norske samtalen består mot uendret produksjon. [Etterkontroll og bevis](../living-dungeon-api-restored-2026-09-29/REPORT.md). De tekniske sluttprøvene er fullført; fysisk iPhone, mikrofon, VoiceOver og førstegangstestere gjenstår. Avsnittene om kontosperren nedenfor beskriver nattens tidligere stopp, ikke gjeldende status.

## Opprinnelig nattstatus

29. september 2026. Den avgrensede kode-/regresjonsgjennomgangen er ferdig. **Planen er ikke erklært fullt sluttverifisert:** ekte AI-/taleetterkontroller ble blokkert av en bekreftet OpenAI-kontosperre, og fysiske/menneskelige kontroller gjenstår. Automatiseringen pauses fordi videre sluttverifisering krever gjenopprettet ekstern API-tilgang eller brukeren.

## Aktiv publisering

- Kilde `13bf1dc`, etter `972c33f`; bygger videre på mobil-/samtaleutgaven `0f7ae6b`.
- `https://delveworn.app` → `dpl_E3AWAKQsHGNp9E3cHrZhQV4gafFd`.
- Deployment `https://delveworn-h6lk8ut6u-crypto-mickle.vercel.app`, bekreftet **Ready** i `production.log`.
- Alle produksjons-/øvings-/utvidede lagringsplasser er beholdt. Kontrollene bruker nye isolerte nettleserkontekster og syntetiske saves. Ingen faktisk spillerekspedisjon ble åpnet eller skrevet til.

Siste rettelse bevarer skillet mellom å stille Gary et nytt spørsmål og å spørre Tilly hva Gary tidligere sa. Den ble funnet av den nye samlede talekjedemålingen. Mobilens faste utfallsfelt og kortere avklaringssvar fra pakke 24 er fortsatt aktive. Detaljer, målinger og alle mislykkede prøver finnes i [talerapporten](../living-dungeon-voice-chain-2026-09-29/REPORT.md).

## Samlet resultat

**973 enhetstester bestått**, null feil, etter siste spillkodeendring. **122 offentlige nettleserkombinasjoner bestått**, åtte eksplisitte virkelige opt-in-prøver hoppet over i den simulerte regresjonsrunden. Den omfatter gamle saves og versjonsgrenser, korrupte data, annen fane, eksport ved journalgrensen, avbrudd, mobilutkast/rotasjon, tale-retry uten dobbel handling, materialer, faktisk overlevering, rapport før/etter levering, sidegren og tre komplette forskjellige avslutninger. TypeScript, lint og produksjonsbygg består.

Visuell kontroll er gjort på stående mobil, liggende mobil med større tekst og avslutningen. En rask første WebKit-skjermdump ble tatt før bakgrunn/portrett var lastet. Den visuelle testkoden venter derfor på ferdig nettverkslasting før siste skjermdump; det er ingen endring av spillets grafikk. Alle fire etterkontroller ved 320/390/844/932 bredde består; rombakgrunn og Tilly-portrett er visuelt bekreftet ferdiglastet. De fire overlapper den større regresjonen og telles ikke som nye scenarier. Logg og representative bilder ligger i denne mappen.

Langjournaltesten kjørte fem validerte replays ved 120, 500 og 1000 handlinger. Median var 201, 597 og 1164 ms. Komprimering/eksport og det absolutte hendelsestaket er kontrollert; dette er ikke en samtidighetstest eller et løfte om rask iPhone-spilling med 10 000 handlinger. Historisk validering er beholdt i stedet for et uprøvd klientbetrodd checkpoint.

[PLAN-COVERAGE.md](PLAN-COVERAGE.md) sammenholder A–H og alle ti sluttscenarioene med faktiske leveranser og tester. Der står også avgrensningene: ingen generell fysikk, full NPC-kunnskapsmodell, målt førstegangs-spilletid eller validert produksjonskapasitet.

## Hvorfor arbeid og nye ekte kall stoppes

Den allerede innloggede OpenAI-portalen viste at API-kall blokkeres fordi prosjektets beløpsgrense er nådd. Det ble også observert svært lav kredittsaldo. Betalingsinformasjon, API-nøkkelverdier, grenser, Marin og modeller er ikke endret. Portalen står igjen på kontovarselet. Det er ikke forsvarlig å erklære talekjeden grønn eller fortsette betalte omprøver mens denne sperren står.

Den første målerunden fullførte fire faktiske STT → AI → Marin-kjeder: planlagt første lyd etter 5,74–7,68 sekunder; én av dem avslørte en semantisk feil. Etter rettelsen fikk en hel kjede ikke full lyd på grunn av tjenestefeil. Den nye norske prøven «det andre → hvorfor → inspeksjon/gange → gjør det» stoppet ved første provider-feil. Begge står som **uutført/ikke bestått etterkontroll**, ikke som bekreftede fungerende sluttforløp.

## Opprinnelig restliste ved nattens stopp (API-prøvene senere fullført)

1. Bekreft API-tilgang/budsjett i [OpenAI-portalen](https://platform.openai.com/home). Brukeren avgjør eventuell kreditt eller justering av prosjektgrense. Ingen automatisk endring er gjort.
2. Kjør én ny avgrenset ekte talekjedetest og den femleddede norske oppfølgingsprøven. Rett bare eventuelle reproduserte spillfeil; behold save-fixtures og den publiserte utgaven til noe annet er kontrollert.
3. Følg [den manuelle prøveplanen](MANUELL_PROVEPLAN.md) for fysisk iPhone/mikrofon, VoiceOver, skjermlås og fem førstegangstestere. Ingen invitasjoner er sendt.

Ingen nye funksjonsønsker er lagt til. Automatiseringen skal ikke våkne videre bare for å gjenta kontosperren.
