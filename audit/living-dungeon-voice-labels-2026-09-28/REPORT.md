# Tilly – replikk uten rollenavn, 28. september 2026

Brukerens ønskede endring er implementert i `0cd4d4e`: opplesning fjerner journalens «You:», «Gary:», «Milo Wrongturn:», «Quartermaster Kevin:», «The Witness:» og tilsvarende innledninger fra formaterte replikker. Den leser selve replikkinnholdet i faktisk rekkefølge. Et navn som sies inni en replikk («Gary, are you hungry?»), og vanlig hendelsesfortelling, beholdes. Skriftlig dialog/journal og lagringer er uendret.

Marin, stemmeinstruksjoner, tempo, tonehøyde, buffering og avbruddsmekanismen er uendret. Bare teksten til opplesningen er endret.

Kontroll: 12 relevante enhetstester, TypeScript, ESLint og produksjonsbygg passerer. To lokale nettleserkontroller (Chromium og iPhone/WebKit) bekrefter at forespørselen til taletjenesten har riktig replikkrekkefølge uten rollenavn. To offentlige kontroller med ekte Marin passerer også, med sammenhengende lydklokke og riktig tekst uten rollenavn i både Chromium og iPhone/WebKit.

Publisert på https://delveworn.app med `0cd4d4e`. Utgave: https://delveworn-da3oygmmq-crypto-mickle.vercel.app, Vercel-id `dpl_dZPcY8ngG5bYKGuE1YASGGFqd4j8`, bekreftet Ready.

Bevis: `unit.log`, `local.log`, `public.log`, `production.log` og `public/*/real-audio-clock.json`. Ingen brukerekspedisjon ble brukt; nettleserkontrollene har egen øving og en urørt kontrollverdi i hovedlagringen.
