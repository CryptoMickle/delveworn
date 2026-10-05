# Spilltest av alle rom — 6. oktober 2026

**Publisert og kontrollert på delveworn.app:** spillkode `c043653`, `dpl_4QLugwiJPgK261LY4YvRncbJQNxc`. Gjennomgangen omfatter alle **15 fysiske rom**, reiser tilbake, avslutningen på overflaten og gjenåpning. Dette er kontrollerte spillerforløp i ekte motor og nettleser, med egne syntetiske lagringer; ingen brukerlagringer er lest eller endret.

## Påviste og rettede feil

| Funn | Hva spilleren opplevde | Rettelse |
|---|---|---|
| Manglende retur fra elven | Etter lovlig fjerning og forbruk av begge sikkerhetslinjene fantes ingen vei tilbake. | Journey tilbyr et uttrykkelig risikabelt klatreforsøk fra den korte landingshyllen. Fra den andre bredden tilbyr Journey også den faktiske kryssingen og klatringen tilbake som et uttrykkelig valg. Hvert steg vurderes mot ekte støtte og fare; et mislykket steg stopper senere reise, mens allerede gjennomførte trygge steg beholdes. |
| Romnavn tolket som lokal gange | For eksempel «go to the Old Lift» startet bare gåing i samme rom. | Faktiske romnavn og korte engelske aliaser går videre til vanlig kontrollert reisetolkning. Dette er kontroll av kommandotekst, ikke en fysisk mikrofonprøve. |
| Arbeidssted og resultat på feil side av elven | Bygging krevde en usynlig benk under vann; et bakkenært resultat på den andre bredden havnet utenfor rekkevidde. | Arbeidet følger den faktiske tørre siden etter materialinnsamling. Bare ellers utilgjengelige resultatplasseringer flyttes til en kontrollert ledig gulvplass. Tidligere gyldige plasseringer beholdes. |
| Ødelagt reparasjonsdel stoppet ikke maskinen | Pumpetømmer, heisens sele eller smiens plate kunne brenne/brekkes mens maskinen fortsatt virket. | Nye skadehandlinger stopper den aktuelle maskinen. En avgrensning i lagringen bevarer gamle aksepterte utfall og avspilling. |
| Misvisende reisehjelp | Feil dørspråk og gammel tekst om ventende Milo skjulte hva spilleren faktisk kunne gjøre. | Journey forklarer den konkrete åpningen, sikkerhetslinjen eller kampen. Gratis inspeksjon endrer ingen tur eller spilltilstand. |

Munnpassasjen ble også undersøkt for samme tap av linje. En lovlig permanent blindvei ble **ikke** gjenskapt: den øvre linjen kan ikke fjernes på avstand fra innsiden. Derfor ble ingen ny regel lagt til der. Bevis: [kontrollen](mouth-anchor-review-2026-10-06.log).

## Romdekning

En faktisk Journey-utgang, turendring og eksakt omlasting er kontrollert i begge nettleserprofilene for hver rad. Flere alternative og mislykkede veier er kontrollert i motorprøvene.

| Rom | Kontrollert nettleserretur/utgang |
|---|---|
| The Watch Room | The Undercroft |
| Kevin’s Stores | The Watch Room |
| The Listening Archive | Kevin’s Stores |
| Echo’s Threshold | The Listening Archive |
| The Supply Alcove | Kevin’s Stores |
| The Flooded Works | Echo’s Threshold |
| The Beast Pens | Echo’s Threshold |
| The Old Lift | The Flooded Works |
| The Broken Foundry | The Old Lift |
| The Overseer’s Office | The Old Lift |
| The Dungeon Heart | The Broken Foundry |
| The Undercroft | The Watch Room |
| The River Crossing | The Watch Room |
| The Face Passage | The Watch Room |
| The Hidden Court | The Face Passage |

## Kontrollbevis

- **44/44** tilfeller på den endelige kontrollversjonen: 36 nye og åtte eksisterende, desktop Chromium og smal iPhone-WebKit. [Logg](browser-verified-candidate.log).
- **14/14** offentlige etterkontroller på delveworn.app: elveretur ved begge kast, opphenting av laget flåte, gammel avslutning, sperret rute med bevart utkast og døråpning/reise. Disse overlapper de 44; de summeres ikke til 58 nye tilfeller. [Logg](browser-public-final.log).
- Nye romforløp: 22 tidlige, 33 nedre og 31 discovery-tilfeller består. Siste samlede retur-/material-/discovery-/hjelpegruppe består **142/142**, inkludert seks nye stegvis-returprøver og hjelp-/minnegruppen på 15. Samlet retursjanse for de to sammensatte kryssing-/klatrevariantene er kontrollert mot alle 100 registrerte kast. Reise-/kontaktgruppen på 96 og eksisterende lagringskompatibilitet på 23 bestod tidligere i denne gjennomgangen. Gruppene overlapper andre kjøringer; se [leveranseposten](DELIVERY.json) for presise bevis.
- Talekommando/handsfree 27/27 og surface return 9/9 består i tidligere fanget verktøyoutput fra denne gjennomgangen, uten egne loggfiler. Ingen fysisk eller hørbar taleprøve er utført.
- Typekontroll, lint av 24 berørte filer, lokal produksjonsbygging og vertens produksjonsbygging består. [Endelig bygg](build-final.log).
- Tidligere gyldig flåteplassering er bevart nøyaktig. Den nye flåten på motsatt bredd kunne faktisk hentes, brukes til kryssing og gjenbrukes etter eksakt reload. [Motorbevis](safari-ground-output-proof.log).
- Gamle journaler og skadetilstander bevares. Nye regler gjelder fremtidige handlinger; avslutningskopier og øvrige lagringsplasser ble kontrollert som urørte.
- Visuell kontroll av [desktop-retur](visuals/river-return-desktop.png), [mobil-retur](visuals/river-return-mobile.png), [mislykket mobilforsøk](visuals/river-failed-return-mobile.png) og [laget flåte på mobil](visuals/river-ground-craft-mobile.png). Hovedagenten og en uavhengig agent inspiserte sluttbildene. [Offentlig mobilkontroll](visuals/river-ground-craft-public-mobile.png) er også inspisert etter publisering.

**Gjenstående layoutsvakhet:** På den minste mobilprofilen ligger returknappens nederste del under Journey-panelets synlige kant og krever intern skrolling. Sjanse og turkostnad er synlige, og selve valget fungerer. Dette er ikke en permanent romlås; en kortere presentasjon av returvalget er fortsatt et konkret forbedringspunkt.

De første lokale nettleserkjøringene inneholdt en avspillingsrace i testhjelperen og en feil skalering av kontrollert tilfeldig kast. Disse testfeilene er rettet; alle 44 på endelig kandidat består. Underveis ga en full kontroll 42/44: flåten kunne hentes, men Journey-knappen nektet selve retursekvensen fra den andre bredden. Dette konkrete grensesnittbruddet er rettet og etterkontrollert; bevisene fra det første forsøket beholdes. Den første beskyttede kandidatadressen viste vertens innlogging, ikke spillet. Vercels [dokumenterte autentiserte testtilgang](https://vercel.com/docs/cli/curl) ble brukt med midlertidig privat tilgang og uten sporarkiv; beskyttelsen ble ikke slått av.

Den brede suiten er ikke kjørt på nytt her. Forrige 1365/1367 og de to dokumenterte eldre forventningsfeilene beholdes som historikk, ikke som en full grønn suite.

## Grenser og neste avgrensede kontroll

Ingen betalende AI-, transkripsjons- eller taleforsøk i denne gjennomgangen. Planforslag i nettleserprøver er tydelig simulerte; resten bruker faktisk motor, turer, plassering, avspilling, lagring og reise. Modeller, Marin og kvoter er uendret. Automasjonen forblir PAUSED.

Fysisk iPhone, mikrofon, hørbar Marin/lydeffekter, VoiceOver og menneskelig førstegangsopplevelse er fortsatt **uutført**. Disse kontrolleres med virkelig utstyr og spiller. Egen live fri-AI-prøve for elven er heller ikke utført; den tidligere betalende rammen forblir lukket. Ingen test kan dokumentere alle fremtidige kreative forespørsler. Kortere returvalg på den minste mobilskjermen er dokumentert som en avgrenset UI-rest.

Hvis en konkret blokkering gjentar seg etter oppdatering, bruk romnavn og siste forespørsel til en ny avgrenset reproduksjon. Gjennomgangen fant ingen ytterligere utilsiktet permanent romlås i de kontrollerte forløpene; kamp, mangel på samtykke, stengte dører og faktisk tap kan fortsatt gi tilsiktede sperrer.
