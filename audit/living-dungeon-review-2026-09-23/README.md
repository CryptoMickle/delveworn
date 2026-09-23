# Ny gjennomgang av Living Dungeon, 23. september 2026

Samlet arbeidsplan: [LIVING_DUNGEON_ARBEIDSPLAN_2026-09-23.md](../../LIVING_DUNGEON_ARBEIDSPLAN_2026-09-23.md).

Ingen produksjonskode eller produksjonslagring endret. Kodebaseline `2db9e13`, siste spillendring `10db935`. Offentlige kontroller bruker delveworn.app, isolerte nettleserkontekster eller separat `/learn`. To ekte AI-kall ble utført for den sammenhengende rådtesten nedenfor; øvrige nye nettleserprober simulerer tolkning/lyd og bruker ikke ekte mikrofon.

## Ekte samtalereproduksjon i integrert nettleser

En eldre ferdig øvingsrunde ble erstattet med en ny gjennom spillets «Start another approach» → «Yes, start a fresh journey». Hovedekspedisjonen ble ikke åpnet eller nullstilt.

Første melding:

> Tilly, suggest a way to distract Gary using the bell from a distance. Just advise me; do not carry it out yet.

Faktisk svar i «What actually happened»:

> Tilly replies. Tilly: “Use the rope as a pull-cord: take the bell and rope, connect them, leave the bell at the table or entry, then pull from elsewhere. Gary will investigate the ringing bell, giving you a short opening.”

Neste melding:

> Yes, do that.

Faktisk svar:

> I don’t know which earlier action you mean; no proposal is recorded here.
>
> Say what you want to do now—ask Gary for terms, offer him the cheese, take an item, or try another approach.

Turn forble 0. Dette underbygger konteksthullet i C1. Det viser ett konkret modellforløp; den lokale proben bekrefter også at selve rådteksten mangler fra input til neste kall.

## Delrapporter og reproduksjoner

- `world.md`: motor, regelkombinasjoner, lagring, videre systemutvikling. `world-probe.ts` og `world-probe.log` inneholder syntetiske reproduksjoner.
- `conversation.md`: samtale, minne, språk, tidsfrister og tale. `conversation-probes.mts` og `conversation-probes.jsonl` dokumenterer isolerte kodebaner.
- `experience.md`: UX, mobil, læring, visuell formidling og tilgjengelighet.
- `playback-probe.spec.ts`, `playback.config.ts`, `playback-probe-unsandboxed.log`, `playback-results/`: pause/hastighet-feil bekreftet i Chromium og WebKit. Første sandboxforsøk kunne ikke starte nettleser; godkjent retry er den gyldige kontrollen.
- `voice-probe-report.md` med tilhørende kilde/logg/skjermbilder: tre fysisk klikkbare navigasjonsveier avbryter muntlig handling; automatisk lukket boble skjuler lyd503. `voice-probe-final.log` bekrefter alle fire. Første probe for lydfeil måtte avgrenses til selve lydmeldingen fordi Next også har en tom route-alert.
- `mobile.log`, `mobile/`: 5 eksisterende layouttilfeller består. Tidlige screenshots ble tatt før alle bilder var lastet og brukes ikke som bevis for manglende spillgrafikk.
- `full-journey.log`, `full-journey/`: 2 komplette v4-forløp består med simulerte AI-svar, på desktop og mobil. Skjermbilder viser reparert rampe og personlig slutt.
- `probe-ui-final.log`, `probe-ui-final/`: lastet 390- og 844-visning og bekreftet tap av utkast ved minneendring. 3/3 observasjoner. Første `probe-ui.log` har én timeout i selve proben fordi den forsøkte å dekode også skjulte lazy-load-bilder; endelig probe venter bare på synlige bilder. Dette er ikke en dokumentert produktfeil.

**Viktig:** Prober med navn som «reproduction» inneholder assertions som forventer at feilen finnes. Grønn kjøring betyr gjenskapt feil, ikke rettet produkt.

## Kjøring av de flyttede UI-probene

De ble først kjørt som midlertidig `frontend/tests/e2e/journey-review-probe.spec.ts`. Etter kontrollen ble kildefilen flyttet hit slik at ordinær testpakke ikke får tester som forventer feil. Fra repoet:

```sh
LIVING_PUBLIC_BASE=https://delveworn.app frontend/node_modules/.bin/playwright test --config audit/living-dungeon-review-2026-09-23/ui.config.ts
```

Dette er testinstruksjon for et eksplisitt autorisert miljø. Ikke bruk ekte brukerlagring til slike prober. Ved retting skal relevante reproduksjoner omformes til regresjonstester som forventer korrekt atferd.

## Visuell vurdering

Lastet startrom i stående 390-visning har riktig malt rom, Tilly, Gary, Milo og hovedkontroller. Liggende 844×390 viser desktopintroduksjon i hele første skjerm og mangler Room actions-navigasjonen; målt sidehøyde er mer enn tre ganger visningshøyden. Mobilbilder fra helreisen viser at ferdig playback, helse og utfall igjen kan øke sidehøyden; videre arbeid må også kontrollere etter-handlingstilstander, ikke bare første rombilde.

Rampeillustrasjonen er funksjonell, men tydelig enklere enn resten av den malte kunsten. Echo-rommet har samme arbeidsbordstruktur som tidligere rom; rommenes funksjonelle og visuelle variasjon bør økes sammen. Dette er designvurderinger, ikke nye motorfeil.

Ingen fysisk iPhone, skjermleser, flerspillerlast eller ny vurdering av faktisk Marin-klang inngår. De begrensningene er lagt inn som arbeid i planen.
