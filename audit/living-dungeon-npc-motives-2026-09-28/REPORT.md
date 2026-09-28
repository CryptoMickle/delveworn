# Living Dungeon – NPC-motiver og Kevins takketilbud, 28. september 2026

Kildecommits: `0bc2ad4` og kvitteringspresisering `26f38aa`. Publisert på [delveworn.app](https://delveworn.app/living-dungeon). Endelig utgave er `dpl_391ECd5k7Vb7imZexVQALHyRRyHt`, [Vercel-kandidat](https://delveworn-m4csh4eff-crypto-mickle.vercel.app). Både kandidaten og produksjonsdomenet er kontrollert Ready (`candidate-final-inspect.log`, `production-final.log`). Første utgave `dpl_6DxwDKHSUjVMPEXkyUyq2oLVzoYS` besto syv offentlige kontroller før den siste kvitteringspresiseringen.

## Hva spilleren får

Gary, Kevin og Witness har nå egne, korte motiver og faktiske holdepunkter i inspeksjonen og Tillys AI-kontekst. Gary ønsker kontroll over posten og tilbakeleverte eiendeler. Kevin verdsetter brukbart utstyr, en fungerende lasterampe og holdte avtaler. Witness ønsker korrekte rapporter og kontroll over passasjen. Deres egne avtaler, faktiske gaver og rapportstatus begrunner omtalen; private Tilly-notater og løftebrudd hos andre blir ikke deres kunnskap.

Det første nye forløpet har en konkret konsekvens: støtt lasterampen med tre, lån hammeren med et returløfte, og lever den tilbake som lovet. Når Kevin er fri og vennlig, hammeren er intakt og tilbake hos ham, og rampen fortsatt er støttet og åpen, tilbyr han den ekstra hammeren som takk. En kompakt melding i rommet fører til tilbudet. Spilleren kan ta imot med ett trykk eller med egne ord til Tilly. Aksepten er én tur, uten en ny tilfeldig avvisning eller ekstra bekreftelse. Personen går til overleveringen før hammeren havner i vesken.

Tilbudet gir ikke eierskap alene. Først aksept registrerer gaven og den konkrete begrunnelsen i verdenshistorikken. Det holdte returløftet bevares som holdt, og gaven blir ikke automatisk et lån igjen senere. Senere skade på rampen tar heller ikke en allerede gitt gave tilbake. Aktive andre løfter består. Tilbudet kan ikke brukes to ganger, og vilkårene kontrolleres igjen ved aksept.

Vanlige gaveforespørsler og andre løsninger er fortsatt mulig. Dette er en valgfri fordel, ikke en obligatorisk oppgave eller et globalt tillitspoengsystem. Et tau over den ødelagte rampen gjør passasjen mulig, men er ikke den samme hjelpen som fysisk støtte av lasterampen. Systemet påstår ikke en bestemt historisk arbeidsrekkefølge ut fra replikktekst: tilbudet bygger på eksisterende støtte og et faktisk holdt returløfte.

## Lagring og avgrensning

Ingen ny regelversjon er nødvendig: den nye handlingen heter `agreement / thanks-gift`; historiske vanlige gave- og lånehandlinger beholder beregningene sine. Nye motiver er avledet visning og AI-kontekst, ikke en endring av verden ved innlasting. Den ekstra gavebegrunnelsen oppstår bare når den nye handlingen faktisk blir utført. Historiske hashkontroller består. Hovedekspedisjonen røres ikke av testene, som bruker egne øvingslagringer.

Dette er første konsekvensforløp for NPC-motiver. Gary og Witness har fått bedre faktagrunnlag og inspeksjon, ikke nye individuelle belønningssystemer. Vilkårene bruker gjeldende fysiske forhold og egne løfter; de er ikke en full sosial simulering. Ingen rom eller mikrofonflyt er endret.

## Kontrollbevis

- 373 forskjellige enhetstester består: hele suiten på 372 i `unit.log`, deretter 28 avtale-/motivkontroller i `final-agreements.log`, inkludert én ekstra test for en annen kreditor. De overlappende testene telles ikke dobbelt. Testene dekker ekte retur/støtte, avvisning av foreldede tilbud, feil person/gjenstand, bundet/beseiret/overgitt Kevin, falske notater, taualternativet, lokal kunnskap, eierskap etter reise og komprimering, vanlige gaveforespørsler og kontrollert AI-kontekst.
- 18 ulike lokale nettleserkombinasjoner består: seks eksisterende gavekontroller fra `browser.log`, fire nye kontroller fra `browser-final.log`, åtte mobil-/talekontroller fra `regression.log`. Chromium og iPhone/WebKit. De første to nye testfeilene slo opp gavehendelsen i feil journalregion; de ble rettet til «Journey memories / Important events». Kildedata og forventninger til spillutfallet ble ikke endret for å få grønt resultat.
- Tilbud og overlevering, 200 % tekst, og desktopnavigering til informasjonen er visuelt kontrollert. Større tekst krever fortsatt skrolling inne i mobilpanelet. Det er ingen fysisk iPhone-/VoiceOver-test.
- TypeScript, ESLint og produksjonsbygg består (`types-final.log`, `lint-final.log`, `lint-receipt.log`, `build-final.log`).

**Syv offentlige kontroller bestått på endelig produksjonsutgave**, uten testomkjøring (`public-final.log`). Én bevisst utelatt dobbelt AI-test på desktop. Den isolerte ekte AI-kjeden spør Kevin om tilbudet uten å akseptere, tar så imot med én sikker handling, og spør Tilly hvorfor hammeren ble gitt. Forklaringen viser til rampen og den holdte låneavtalen; siste spørsmål bruker ingen ekstra tur. Både tilbud og faktisk eierskap er kontrollert, og hovedlagringens kontrollverdi er uendret.

Marin ga HTTP 200 på første forsøk i begge nettlesere. Serverens `voice_response` var 424,2 ms i Chromium og 1 751,4 ms i WebKit. Dette er ikke samlet mikrofon-til-lyd-ventetid. Avspillingen hadde 12 og 11 lydblokker med maksimalt planlagt klokkegap under 0,001 ms, uten stoppede blokker. Rollenavn leses ikke opp og replikkrekkefølgen er bevart. Måledata finnes i `public-final/*/real-audio-clock.json`. Ingen fysisk akustisk lytting er gjennomført. De tidligere sporadiske taleoppstartstimeoutene er fortsatt en oppfølgingssak; disse vellykkede prøvene beviser ikke en permanent løsning.

## Neste arbeid

Bygg én valgfri sidegren med eksisterende bevegelse, fysiske materialer og samarbeid. Den må ha tydelig tilbakevei, synlig gevinst og minst to praktiske løsninger, uten å blokkere hovedreisen eller omskrive eksisterende romhistorikk. Start med liten separat øving og versjonert romforbindelse før utvidelsen tilbys i nye ekspedisjoner.

Følg fortsatt opp sporadisk taleoppstart, fysisk iPhone og førstegangsspillere. Denne pakken endrer ikke Marin, tempo, buffering eller fjerning av «You:»/«Gary:».
