# Living Dungeon – kontakt før handling

Dato: 24. september 2026. Pakke 6 fra arbeidsplanen, første avgrensede del av F. Kode: `faf99e8` + `5fd9649`.

## Endringer

- Motoren finner en fri rute inn på kontaktavstand **før** overlevering, innsamling, håndkontakt, frigjøring/binding av en person og nærkamp. Romanimasjonen viser denne godkjente ruten. Tilnærmingen inngår i handlingen uten en ekstra tur eller bekreftelse.
- Håndtrykk, berøring, kort håndholding og klem er egne kontrollerte handlinger. En uvillig person kan avslå. En replikk alene kan ikke gi fysisk kontakt, vennskap, tillatelse eller en gjenstand. Tilly får den nye handlingen og informasjon om tilgjengelighet; en avgrenset kontroll fanger enkelte direkte, uunderbygde kontaktpåstander.
- Kontakt går ikke gjennom arbeidsbordet. En person med bundne hender eller en utilgjengelig motpart gir en konkret forklaring. Vanlig samtale kan fortsatt føres over avstand.
- Et mislykket nærkampforsøk går fortsatt bort til målet. Motangrep bruker samme framkommelighet: når motstanderen ikke kan nå spilleren, lander intet slag. Dette forklares i rommet.
- Håndkontakt registreres som en faktisk, kort interaksjon i journalen. Den oppretter ingen varig følgeavtale eller automatisk vennskap.
- Nye reiser bruker regelversjon 6. Aktive v4/v5-reiser fortsetter fra en lagret grense; tidligere hendelser beholder sine opprinnelige regler. Innlasting alene skriver ikke over gammel lagring. Arkiverte hendelser og siste historiske vandring teller med i grensen. Avsluttede reiser og de eldre spillmodusene beholdes.

## Kontroll

- 192 enhetstester bestått, inkludert seks verdenshasher tatt fra v5 før denne endringen og tidligere v1–v4-kontroller. En komprimert v5-journal med 55 gamle handlinger gjenspilles før nye kontaktregler tar over. En ekstra test sikrer at en replikk til Milo under et nærkampsteg ikke trekker spilleren bort fra motstanderen før slaget vises.
- Nye regler prøves på Garys nøkkel, Kevins hammer, Milo som mottaker, hindret og åpen rute, bundet spiller, kontakt gjennom et bord, mislykket nærkamp og hindret/gjenopptatt motangrep.
- 44 spillkontroller bestått i Chromium og iPhone WebKit: kontakt i to rom, håndtrykk, bevegelse mens AI svarer, avbrutt avspilling uten dobbelt effekt, gammel v5-lagring, hele fire-romsløpet, kamp, bevegelse/omdirigering, inspeksjon og romutfall. `final-browser.log`, skjermbilder i `final/`.
- Fire tale-/rotasjonskontroller bestått. Opplesning starter fortsatt parallelt med romutfallet og blir ikke en ny handling. API og taleinnhold er simulert. Den siste WebKit-kontrollen ble kjørt om etter at den andre testsuiten avsluttet den delte lokale serveren; omkjøringen er grønn (`voice-recheck.log`).
- TypeScript, målrettet ESLint og produksjonsbygg er godkjent. Overlevering ved Gary/Kevin på mobil og håndtrykk ved Kevin på desktop er visuelt kontrollert. Første kontaktprobe brukte feil forventning for en pauset animasjon; den er rettet til å kontrollere riktig avspillingssteg og faktisk avstand.
- Ekte AI og offentlig etterkontroll er bestått, som beskrevet under. Alle nettlesere bruker isolert øving med kontroll av at hovedlagringen er urørt.

## Avgrensning og neste arbeid

Dette er ikke full fysikk for alle konstruksjoner og verktøy. Ruter bruker de eksisterende ganghindringene; videre arbeid må knytte samtlige materialhandlinger, plasseringer og NPC-oppgaver til samme grunnlag. Enkelte øvrige tilnærminger er fortsatt presentasjon. Håndtrykk vises med tilnærming og en synlig hendelse, ikke en ny animert håndrigg. Varig håndholding under ferdsel, selvstendige hente-/følgeoppgaver og NPC-kunnskap gjenstår. Kontrollen av frie kontaktreplikker er avgrenset, ikke en full semantisk garanti. Nettleseremulering erstatter ikke fysisk iPhone/VoiceOver.

## Publisering

Publisert og promotert til **https://delveworn.app** med `faf99e8` + `5fd9649`.

- Utgave: `dpl_ALoEN3d4S6p7886rrMs8QZVXjXqr` – `https://delveworn-2nf201i9w-crypto-mickle.vercel.app`.
- Vercel-bygget er godkjent, og `vercel inspect https://delveworn.app` bekrefter sluttversjonen som **Ready**. Første bygde utgave ble ikke promotert; kampdialogrettelsen kom med før domenet ble oppdatert.
- 19 offentlige kontroller bestått: 18 med simulerte AI-svar fordelt på Chromium og iPhone WebKit, pluss ett WebKit-scenario med to ekte AI-forespørsler. Den tilsvarende live-testen på desktop er bevisst hoppet over for å unngå å gjenta AI-kallene.
- Ekte AI modellerte «I walk over and shake Kevin’s hand to thank him» som `contact`, og å ta Kevins hammer som `move`. Begge ga riktig nærhet; hammeren endte i spillerens satchel. Hele live-scenarioet tok 11,9 sekunder inkludert navigasjon og UI-kontroll; dette er **ikke** en generell latensmåling. Offentlig mobilskjermbilde er visuelt kontrollert i `public/journey-contact-live-real--933ed-to-checked-physical-actions-small-iphone-webkit/live-contact.png`.
- De offentlige kontrollene dekker også v5-fortsettelse, avbrutt avspilling, ingen dobbelt overføring, kamp og hele fire-romsløpet. Hovedlagringen i testnettleserne forble urørt; brukerens ekspedisjon ble ikke åpnet.
- Logger: `deploy-final.log`, `promote.log`, `production-inspect.log` og `public.log`.
