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

## Første rom publisert

[Spill frispillrommet](https://delveworn.app/living-dungeon/freeplay). Kode b5d83e9 er publisert og kontrollert. Lenke finnes også som «Try free play» i hovedspillet og seksromsrunden.

Du kan snakke med Gary, forhandle om nøkkelen, prøve bedrag, kle deg ut, bygge av materialene og bruke det du bygger i en senere handling. Eksempel: AI laget en bærbar skjerm og brukte den i neste forespørsel til å skjule et nøkkeltyveri. Forberedelsen gav faktisk bedre sjanse, ikke bare en annen beskrivelse. Forsøk kan mislykkes; du ser sjanse, konsekvenser og antakelser før godkjenning.

479 enhetstester og ti PC/iPhone-scenarier bestod. Ekte norske AI-forespørsler avdekket og førte til rettinger av dialogens taler, bytte versus tyveri og overflødige delsteg. Siste sammenhengende samtale–bytte–redning gav tre brukbare forslag. Testen brukte fast utfall for å kontrollere suksessgrenene og beviser ikke sannsynlighet eller generell modellkvalitet. Se [kontrollbevis og begrensninger](audit/living-dungeon-2026-09-22/freeplay/verification.md).

Dette er første spillbare utprøving av retningen. Den støtter ikke bokstavelig talt alt ennå. Nye konstruksjoner vises foreløpig med navn/markør, og rommet har soner fremfor taktisk rutefinning. Gamle lagringer og brukerens opprinnelige ekspedisjon er bevart. Den avsluttede natt-automasjonen er fortsatt pauset.

## Publisert: Gary husker avtaler

Publisert som kode `eb020dc`: gjennomførbare avtaler om å returnere nøkkelen, unngå nye branner eller la være å binde Gary. Spilleren ser betingelsene før forslaget forsøkes; Gary kan avslå. Avtalebrudd trekker tilbake hans hjelp og øker mistanken. Oppfylte og brutte løfter følger med til senere AI-svar. Gamle frispillhandlinger spilles av med frosne regler før nye handlinger legges til i en separat versjon 2-lagring. Se [kontrolljournal](audit/living-dungeon-2026-09-22/agreements/verification.md).


Kontrollert med 491 enhetstester, 22 PC/iPhone-scenarier og to sammenhengende forløp med ekte AI: forhandling → avtale → oppfylt løfte, og forhandling → avtale → svik → Gary husker sviket. Et ekte funn før publisering var at AI-en blandet et mottilbud med en inngått avtale. Mottilbud er nå en egen kontrollert beslutning som bare kan inneholde dialog. Modellens frie språk kan fremdeles ta feil; testene beviser konkrete forløp, ikke all mulig forhandling.

Neste prioritet er flere kreative bruksmåter for gjenstander og synlige reaksjoner i rommet. Deretter bør ting, avtaler og vitner følge spilleren gjennom flere rom i en ny ekspedisjonsversjon. Behold friheten til å prøve og også til å svikte; konsekvensene skal følge det spilleren faktisk gjorde.

## Publisert: ting påvirker rommet

Versjon 3 er publisert som kode `3212290`: endelig vannmengde, våt kappe som slukker lys, flyttbar og dempet bjelle, avledning som flytter Gary, fysisk støtte som holder porten åpen, og røyk som gir dekning mens materialet brenner. Lys, røyk, støtte og lyd vises i rommet. Materialer kan ikke brukes to steder samtidig; tid og reaksjoner inngår også i forhåndsvisningen av mislykkede forsøk.

Gamle frispillhistorier beholdes med sine opprinnelige regler og gjenstander. Ingen vannkrukke legges automatisk inn i et rom som allerede finnes. Nytt frispill starter med to mål vann. Publiseringsstatus og bevis føres i [kontrolljournal for materialer](audit/living-dungeon-2026-09-22/materials/verification.md).


Sluttkontroll: 501 enhetstester, 34 PC/iPhone-scenarier og ti ekte AI-forespørsler i fire sammenhengende forløp. En ekstra direkte AI-kontroll på delveworn.app bestod etter publisering. Virkelige modellprøver avdekket to misforståelser før publisering: mørke endret ikke grunnrisikoen for å stjele fra Gary, og naturlig utbrenning skulle ikke legges inn som spillerens slukkehandling. Begge er rettet i instruksjonene og kontrollert i nye forløp. Modellprøvene bruker faste suksessutfall og beviser konkrete samspill, ikke at alle tenkelige ideer tolkes riktig.

Neste prioritet: flere rom der medbrakte ting, avtaler og reaksjoner følger spilleren videre. Den kreative retningen er nå hovedsporet. Kombinerbare egenskaper og forståelige konsekvenser må komme før flere isolerte forhåndsskrevne løsninger. Romgrafikken trenger også et eget kunstpass for nye gjenstander, som foreløpig har enkle markører/tegninger.
