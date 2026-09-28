# Living Dungeon – figuravstand og mobilknapper, 28. september 2026

Kildecommit: `c1921cb`. Publisert på [delveworn.app](https://delveworn.app/living-dungeon) som `dpl_51gZHBySrXjuL83HwRf2hCeJbhWd`, [Vercel-utgave](https://delveworn-j3fmzf1qx-crypto-mickle.vercel.app). Kandidat og produksjonsdomene er bekreftet Ready.

## Endringer

- Tilnærming velger et kort, tilgjengelig stoppunkt hvor figurene dekker hverandre mindre. Samtaler, fysisk kontakt, overlevering, lydreaksjoner og Milos følge bruker samme kontrollerte fotposisjoner i regler og romvisning. Ingen separat forskyvning av selve figurbildet.
- Witness vurderer også mellomstoppet under en lengre vandring. Ved behov stopper figuren litt tidligere på den gyldige ruten. En uferdig vandring bruker fortsatt minst halve bevegelsesbudsjettet; dette hindrer permanent stillstand bak en person. Maksimal avstand per tur er fortsatt 18. Rapporten leveres først etter faktisk ankomst og en egen leveringstur.
- En bundet figur kan ikke gå til siden for å forbedre visningen. Fri gange kan avbrytes og omdirigeres som før. Følge, handling og replay beholder sine faktiske sluttposisjoner; ekstra tilnærming får ingen separat turkostnad eller bekreftelse.
- Den mobile handlingsraden kan fordele hele knapper over flere linjer ved stor tekst. «Things» og «Journal» deles ikke midt i ordet. Den målte høyden reserveres under innholdet; i liggende visning brukes høyden også til å avgrense statuskolonnen og plassere Tilly-samtalen.

## Gamle ekspedisjoner

Dette innfører regelversjon 11 for nye handlinger. Eksisterende v4–v10-ekspedisjoner får en grense ved fortsettelse; alle tidligere hendelser, bevegelser, rapporter og registrerte posisjoner spilles av med sine gamle regler. Innlasting alene oppgraderer eller erstatter ingenting. Klassiske v1–v3-ekspedisjoner og avsluttede ekspedisjoner beholdes.

Den nye grensen følger komprimering, eksport/reload, gratis gange og binding av AI-svar. En siste gammel vandring kan ikke slettes når første nye vandring lagres. Kontroller bruker isolerte øvingslagringer og en urørt kontrollverdi for hovedekspedisjonen.

## Kontroller

- **363 enhetstester bestått** i `unit-optimized.log`. Syv frosne v10-eksempler har uendret SHA-256 for den gjenavspilte verdenen; eksisterende historikktester for eldre versjoner består også. Ny kontroll dekker en faktisk komprimert journal, feil grenser, kroppsoverlapping, følge, bundne personer og avgrenset Witness-bevegelse.
- **58 ulike lokale nettleserkombinasjoner bestått** i Chromium og iPhone/WebKit: 42 fra `regression.log` og 16 fra `regression-final.log`. De åtte innledende kontrollene i `local.log` inngår i siste sett og telles ikke dobbelt. To gamle kontaktprøver forventet versjon 9; de er oppdatert til 11 og består sammen med nye kontroller av historikkgrensen.
- Gary og Witness etter bjellefelle er kontrollert ved pause, fullføring, replay og reload. Redusert bevegelse er kontrollert. Milos avbrutte følge, Garys nøkkel og Kevins overlevering, fysisk kontakt, fri gange rundt rommet, rapportlevering og avskjæring består.
- 200 % tekst ved 320 × 568 og 844 × 390: hele knappeord, trykkflater på minst 44 px, rapportknapper over handlingsraden og bevart utkast ved rotering. Vanlig landskapsvisning ved 667, 844 og 932 px, inspeksjon og simulert tastatur består.
- Skjermbilder av Gary, Witness, Kevin, Milo og stor mobiltekst er visuelt gjennomgått. TypeScript, ESLint og produksjonsbygg består (`types-final.log`, `lint-final.log`, `build.log`).

Innledende nye enhetstester hadde feil antakelser om en flertrinnshandlings turantall, en vandring til samme punkt og samlet Witness-avstand over flere turer. Kontrollene er rettet til faktisk gyldig vandring og avstand per hendelse. Ingen historiske referansehashverdier er regenerert for å få testene grønne.

**11 offentlige kontroller bestått uten nye forsøk**, én bevisst utelatt dobbel AI-prøve (`public.log`). Testene kjører mot den nye utgaven på delveworn.app i isolerte øvingsrunder. Den reelle AI-prøven gir Milo en følgeordre, lar ham følge en fri vandring og gir deretter venteordre. Begge svar blir faktiske motorhandlinger med vedvarende tilstand.

Marin-prøvene i Chromium og iPhone/WebKit fikk begge HTTP 200 på første forsøk. Serverens `voice_response` var henholdsvis 1 266,8 ms og 778,4 ms; dette er ikke måling fra mikrofon til første hørbare ord. Avspillingen planla 13 og 14 lydblokker med største klokkegap under 0,001 ms, uten avbrutt blokk. Replikkteksten beholder rekkefølgen og inneholder ikke «You:»/«Gary:». Måledata ligger i hver prøves `real-audio-clock.json`. Fysisk akustisk lytting er ikke gjort.

## Begrensninger og neste arbeid

Dette foretrekker lesbare stoppunkt når plassen tillater det; det er ingen garanti mot enhver overlapping under fri gange, i trange rom eller midt i en animasjon. Gamle sluttposisjoner flyttes ikke ved innlasting. Ved 200 % tekst kreves fortsatt skrolling; hele rommet og all tekst vises ikke samtidig. Fysisk iPhone og VoiceOver gjenstår.

Stemmeprofil, tempo, buffering, replikkrekkefølge og fjerning av rollenavn er uendret. Den sporadiske oppstartstimeouten fra forrige pakke må fortsatt følges opp; en vellykket ny taleprøve beviser ikke permanent løsning.

Neste planleveranse er mer individuelle NPC-motiver med faktiske konsekvenser, før én valgfri sidegren. Prioriter sammenhengen mellom begrunnelse, avtale og synlig handling. Bevar valgfrihet: sosial løsning, list og fysisk løsning skal fortsatt kunne gi ulike forløp.
