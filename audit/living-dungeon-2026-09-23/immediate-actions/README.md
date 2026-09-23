# Direkte handlinger uten turbekreftelse

Brukeren ønsker at handlinger som bruker én tur utføres når de sendes, uten en separat godkjenning av turkostnaden. Gjelder den aktive fire-romsekspedisjonen og den delte læringsmodusen.

## Endring

- «Try this» sender den skrevne handlingen. Et gyldig AI-svar utføres direkte én gang, rommet spiller av handlingen, og turtelleren øker.
- Stemmens «Send to Tilly» bruker samme flyt. Tilly leser det faktiske utfallet, uten en foregående planopplesning eller ny bekreftelse.
- Direkte kampknapper, angrep fra inspeksjon og reise går gjennom den samme utføringsfunksjonen. Risikable forsøk kan fortsatt feile; de bruker én tur som før.
- Vanlig diktasjon fyller fortsatt bare et redigerbart utkast. Å se på figurer, gå på gulvet, lytte igjen eller spille romhandlingen om igjen bruker ingen ny tur.
- Avklaringer og ugyldige forslag stopper uten å utføre noe. Spillet beholder beskyttelse mot avbrutte eller utdaterte svar, doble forespørsler og endringer fra andre faner.
- Tekster, veiledning, knapper, stemmeforklaring og AI-instruksjoner er tilpasset direkte utføring. «Try it · 1 turn» og mellomskjermen for godkjenning er fjernet fra den aktive flyten.
- Nye spilleregler, endringer i turkostnad og lagringsmigrering inngår ikke. Eksisterende historikk gjenopprettes som før. Ny start av ekspedisjonen krever fortsatt spillerens bekreftelse.

## Kontroll

Alle nettlesertester bruker separate, syntetiske øvingsrunder. Brukerens produksjonsekspedisjon er ikke lest eller endret. AI- og lydsvar er simulert i regresjonstestene; eventuell ekte AI-kontroll dokumenteres særskilt under publisering.

Kilde `c95da1c`.

- 81 enhetstester bestått: `unit-final.log`.
- 102 nettlesertilfeller på desktop Chromium og iPhone WebKit bestått: `browser-first.log`. Hele ekspedisjonen, kamp, reise, rapporter, fysisk samhandling, mobilpaneler, diktasjon, stemme, gamle lagringer og fri gange er kontrollert.
- 12 særskilte kontroller av direkte utføring bestått: `browser-immediate.log`. Omfatter mislykket risikabel handling, avklaring, ugyldig forslag, avbrudd, endring fra annen fane, feil request-ID, dobbeltinnsending og nettverksfeil. En faktisk utført handling øker turen én gang; avviste eller avbrutte forespørsler gjør det ikke.
- Typekontroll, ESLint, `git diff --check` og produksjonsbygg bestått: `types-final.log`, `lint-final.log`, `build.log`.
- Skjermbilder kontrollert i `screens/`: iPhone-tekstutkast med den nye sendeknappen, direkte romhandling etter tale, resultatopplesning og kamp. Mobilkontrollen bruker emulert iPhone WebKit, ikke en fysisk telefon.

## Publisering

Publisert og promotert til **delveworn.app** fra `c95da1c`.

- Deployment `dpl_5D1K9ajaSRdhDmHXhsjBfLAhXsyN`, [produksjonsbygg](https://delveworn-1gf3ov3ya-crypto-mickle.vercel.app). READY og vellykket promotering dokumentert i `deployment.log` og `promotion.log`.
- 12 offentlige kontroller av direkte handlinger bestått på desktop/iPhone WebKit. Én ekstra ekte AI-handling bestått på iPhone WebKit: innsendt sverdangrep ble tolket, utført og lagret uten en ny bekreftelse; helse og tur overlevde oppfriskning. Den tilsvarende desktopvarianten ble bevisst hoppet over for å sende bare ett ekte AI-kall. `public-browser.log`: 13 bestått, 1 planlagt utelatt.
- Offentlig visuell kontroll av den ekte AI-handlingen og direkte turøkning er lagret under `public-screens/`.

Brukeren kan oppfriske siden og fortsette den eksisterende ekspedisjonen. Det er ikke nødvendig å starte på nytt.
