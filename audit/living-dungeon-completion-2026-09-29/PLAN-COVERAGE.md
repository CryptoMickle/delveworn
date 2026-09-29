# Avgrenset sluttkontroll av arbeidsplanen

29. september 2026. Dette sammenholder den **senere avgrensede sluttfasen** i arbeidsplanen med leveransene, ikke alle tidlige idéeksempler som nye krav. Sluttkjøringer og publiseringsstatus føres i REPORT.md når de er ferdige.

## A–H

| Leveranse | Implementert / konkret kontroll | Avgrensning |
| --- | --- | --- |
| A – samtale og trygg utførelse | Pakke 1, 3, 15, 23–25: journalbasert råd og referenter, avklaring med kort svar, avbrudd, fortsatt inspeksjon, beskyttet commit/eksport og én utførelse. `journey-continuity`, `journey-conversation-ux`, `journey-immediate`, `journey-options-live`, `journey-voice-continuity`. | AI-språkforståelse er testet på et avgrenset utvalg. Full journal kan eksporteres; den kan ikke fortsette uten grense. |
| B – materielle/sosiale regler | Pakke 2, 6–7, 11, 23: materiellreservering, rekkevidde, risiko, faktisk handel, lån/gave/ettergivelse og historiske regelgrenser. `journey-world-rules`, `journey-material-reach`, `journey-item-agreements`, `journey-trade`. | Ingen generell fysikksimulator. Tidligere journaler omskrives ikke til nye utfall. |
| C – forståelig rom og mobil | Pakke 4–5, 13, 17–18, 22, 24: forankrede navn, synlige materialer/konstruksjoner, egne mobilkontroller, utfall i fast felt, stor tekst, rotasjon, tale-retry og aktuell inngang. `journey-scene-details`, `journey-construction-art`, `journey-playback-continuity`, `journey-mobile`, `journey-landscape`, `journey-ending`. | Fysisk Safari, dynamiske verktøylinjer, ekte tastatur og VoiceOver er ikke bekreftet av emulering. |
| D – minner og motiver | Pakke 3, 11, 15, 19, 22–23: faktiske hendelser skilles fra ord/råd/preferanser, milepæler overlever små handlinger, motiver/avtaler påvirker utfall, slutt bruker samme hendelser. `journey-memory`, `journey-attempt-memory`, `journey-npc-motives`, `journey-ending`. | Avgrenset uthenting og konkret NPC-kunnskap, ikke en full individuell kunnskapsmodell for all dialog. |
| E – kreativ bruk | Pakke 7, 9, 13–15, 20, 23: bygge, plassere, utløse, løsne/gjenbruke, støtte, skjerme, fysisk hjelp, handel og kamp. Tre komplette avslutningsforløp: sosialt, kreativt og kamp. `journey-craft-sequence`, `journey-continuation`, `journey-milo-hold`, `journey-ending`. | Definerte gjenbrukbare funksjoner; vilkårlige materialegenskaper eller magi er ikke implementert. |
| F – avstand og NPC-reaksjoner | Pakke 6–10, 12, 16: rute før kontakt/overlevering, Milo henter/holder/følger/venter, Witness går og leverer, tilstandsavhengig lyd/kamp, omdirigert fri gange. `journey-contact`, `journey-milo-company`, `journey-report-delivery`, `journey-sound-response`, `journey-walking`. | Avgrensede oppgaver, ikke generell NPC-planlegging eller permanent håndholding. Fri gange driver fortsatt ikke rapport-/oppgaveklokken. |
| G – rom og forgrening | Pakke 19–22: fire sammenhengende rom, valgfri forsyningsnisje, ekte ressurser tilbake til hovedløpet, flere mekanisk ulike avslutninger og separat v13-save. `journey-side-trip`, `journey-expanded`, `journey-ending`. | 10–20 minutter er fortsatt et mål, ikke målt førstegangsspilletid. |
| H – stabilitet og evaluering | Pakke 1, 16, 23–25: frister/retry, lokale innholdsfrie faseklokker, ekte avgrensede samtale-/taleforløp, journalbenchmark, historisk replay, eksport/kapasitetsgrenser. | Ingen akustisk telefonmåling, p95-/lasttest, verifisert kontobudsjett eller førstegangstesterresultater. Checkpoints er ikke innført uten et validert tillits- og replayopplegg. |

## De ti sluttscenarioene

1. **To råd → det andre → hvorfor → inspeksjon/gange → gjør det.** Ny `journey-options-live.spec.ts` er skrevet for dette på norsk og avslutter med oppsummering/reload. Den ekte kjøringen ble blokkert ved første provider-kall og står derfor uverifisert. Ekte AI er eksplisitt opt-in. Andre avbrudds-/rettelsesforløp dekkes av pakke 15, 23–24.
2. **Tauet brukes én gang om gangen.** `journey-world-rules.spec.ts` forsøker dobbeltbruk, løsner, binder og laster inn igjen. Enhetstestene dekker også senere løsning/brenning og klær.
3. **Delvis feil beholder bare det som skjedde.** `journey-material-reach.test.ts`, `journey-memory.test.ts`, `journey-craft-sequence` og `journey-attempt-memory` verifiserer innsamling, stoppet senere steg og synlig stoppunkt.
4. **Lån → retur → nytt lån → slutt.** `journey-world-rules`, `journey-item-agreements`, `journey-npc-motives` og sluttforløpene sammenholder eier, holder, plikt, tillit og slutt. Gave og bytte er egne hendelser.
5. **Nedkjempet/overgitt/bundet vakt.** `journey-world-rules.test.ts` krysser fire vakttilstander med direkte/fjernlyd; `journey-combat.test.ts` dekker samtale, ettergivelse og nye angrep.
6. **Rapport før/etter levering → Echo.** `journey-report-delivery`, `journey-expanded` og `journey-ending`: synlig rute, stenging før levering, leverte spor som ikke kan tilbakekalles, kun faktisk levert kunnskap.
7. **Tale → inspeksjon → rom/lyd → feil → hør igjen.** `journey-voice-continuity`, `journey-voice-playout`, `journey-voice-timing`. Simulerte feil/avbrudd og reelle avgrensede STT/AI/Marin-runder holdes adskilt i rapportene.
8. **Mobil og rotasjon.** `journey-mobile`, `journey-landscape`, `journey-conversation-ux`, `journey-ending`: 320/390 stående, 844/932 liggende, stor tekst og simulert viewport/tastatur. Fysisk kontroll er fortsatt åpen.
9. **Gamle, korrupte og lange saves.** Historiske JSON-fixtures med verdenshasher, versjonsgrenser, 10 000-hendelsesgrense, byte-/strengtabellgrense, annen fane, blokkerte writes, eksport og reload. `journey.test`, `journey-continuity`, `journey-saved-entry`, `journey-expanded` og oppgraderingsprøvene.
10. **Fem førstegangstestere.** Ikke gjennomført. Testopplegg er lagret separat. Ingen inviteres automatisk, og syntetiske forløp teller ikke som nye menneskelige spillere.

## Drift og lang journal

`journal-benchmark.ts` utfører fem fullstendige lokale validerte replays per syntetisk journal. Målingen denne natten ga 120/500/1000 handlinger: median 201/597/1164 ms, maksimum 233/679/1171 ms. Komprimert størrelse var 19 527/42 337/72 337 byte. Dette er CPU-kostnad på utviklingsmaskinen, **ikke** API-kapasitet eller iPhone-ytelse. Full historisk validering beholdes. 10 000 hendelser er en sikkerhetsgrense, ikke et løfte om rask spilling med så lang journal.

Koden bruker separate kanaler: ideer og transkripsjon 6/minutt per adresse og 300/time globalt; tale 12/minutt per adresse og 600/time globalt. Delt nettadresse og annen faktisk trafikk kan redusere tilgjengelig plass. En etterfølgende lesekontroll i OpenAI-portalen bekreftet at API-kall blokkeres ved prosjektets beløpsgrense, med svært lav gjenstående kontokreditt. Ingen grenser eller betalinger er endret. Faktisk samtidig kapasitet er fortsatt ikke målt.

For første menneskelige prøve foreslås én tester om gangen, 15–20 minutter, med eksisterende kvoter og stopp ved gjentatte tjenestefeil. To samtidige spillere med én idé per minutt ville bruke 120 ideer/time før annen trafikk; dette er kun regning mot kodegrensen, ikke påvist kapasitet. Ved fem samtidige er hele idébudsjettet brukt ved samme tempo. Ny testerkapasitet eller pengeramme må derfor avtales før bredere invitasjon/kvoteendring.
