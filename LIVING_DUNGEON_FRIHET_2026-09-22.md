# Living Dungeon: spilleren velger forsøket

Brukerens nye retning: kunne forsøke nesten hva som helst — snakke, lure, bygge og bruke ting kreativt. Verden skal reagere; spilleren skal ikke kunne erklære gratis seier eller skrive om virkeligheten uten handling.

## Første spillbare leveranse

Ett separat rom på /living-dungeon/freeplay med Milo, Gary og Rook. Fritekst tolkes til kombinasjoner av endringer i gjenstander, eierskap, forhold, konstruksjoner og dialog. Det er ikke en liste over ferdigskrevne løsninger. En egen versjonert lagring bevarer alle gamle ekspedisjoner.

AI foreslår et forsøk med forståelse, antakelse, nødvendige gjenstander, risiko og mulige endringer. Spilleren kan korrigere eller forsøke. Et forsøk bruker tid; usikre forsøk kan mislykkes. Resultatet oppdaterer det synlige rommet og huskes i senere forespørsler. Rook er følgesvennen som vurderer ideen, ikke en allmektig fe som gjør alle ønsker sanne.

Første rom er en utprøving, ikke et løfte om en ferdig generell verdenssimulator. Geografi er soner uten taktisk rutefinning. Ingen nye konkurranse-/kjederesultater. AI vurderer fysisk og sosial rimelighet; motoren kontrollerer gjenstander, ressursbruk, grenser og faktisk tilstand. Modellens skjønn kan fortsatt ta feil.

## Kvalitetskrav

- Minst tre reelt forskjellige fremgangsmåter: samtale/bytte, fysisk konstruksjon og bedrag/avledning.
- Lagede ting kan brukes i neste forespørsel; ingen forsvunne eller dobbeltbrukte materialer.
- Ingen automatisk handling når svaret kommer. Avbrytelse og sene svar endrer ikke rommet.
- Bevar lokal lagring ved ødelagt data, skrivefeil, reload og annen fane. Separat ny start krever tydelig valg.
- AI-feil omtales som feil; authored eksempler må aldri fremstå som reelle AI-svar.
- PC/mobilkontroll og ekte isolerte produksjonsprøver dokumenteres før ferdigmelding.

## Deretter

1. Brukertest med egne uventede ideer, registrer hva spilleren faktisk savner.
2. Flere materielle egenskaper og vedvarende avtaler; forbedre risikovurderingen med faste evalueringscaser.
3. Overfør samme samspill til flere rom, vitner og Echo i en ny versjon av ekspedisjonen. Ikke muter historiske regler.
4. Først da vurder generert rominnhold. Mer frihet kommer av kombinerbare systemer og konsekvenser, ikke bare mer AI-prosa.

Teknisk kilde for svarformat: https://developers.openai.com/api/docs/guides/structured-outputs (lest 22. september 2026). Strukturert format erstatter ikke mekanisk validering eller vurdering av modellkvalitet.
