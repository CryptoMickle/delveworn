# Living Dungeon – rapport fra nattarbeidet

Status: Nattarbeidet er avsluttet 22. september 2026 kl. 08:15 Europe/Oslo. Spillforløpskontrollen og siste tekstpresisering er ferdige og publisert. Automasjonen living-dungeon-nattutvikling-til-08-35 er bekreftet PAUSED. Ingen nye utviklingsoppgaver er startet i avslutningsperioden.

## Det viktigste som er levert

**En kort, sammenhengende ekspedisjon med seks rom.** Milo, Kevin, Nell, rapportvalget, Rooks valg og Echo gir en tydeligere reise. Gamle tolvromsrunder beholdes. Eksisterende spillere kan prøve den korte runden separat på [seksromsekspedisjonen](https://delveworn.app/living-dungeon/expedition), uten å overskrive sin gamle runde.

**Rook bruker faktisk erfaring i nye AI-forespørsler.** Hun får utførte handlinger, bekreftede regler og spillerens rettelser. Etter en redning kan hun foreslå hva den betydde; spilleren bekrefter eller korrigerer før noe lagres. Neste rom kan bruke denne erfaringen i et nytt AI-forslag. Dette er lagrede minner som sendes som kontekst, ikke trening av en ny modell under spill. Rooks private lærdommer er atskilt fra rapportene som når dungeonens motstandere.

**Konsekvensene er lettere å vurdere før man handler.** Planer viser helse og energi før/etter, hvem som faktisk ser redningen og om en relevant rapport kommer frem. Rooks egen forklaring er ikke fasit: kontrollpanelet bygger på den simulerte utførelsen. Lange serier med venting er samlet. Valgfrie redninger forsvinner ikke bare fordi rommets andre mål er løst. Rapportvisningen skiller observasjon, ventende rapport, faktisk levering og Echo-bevis fra forskjellige rom.

**Spilleren beholder kontrollen.** Inspeksjon, lesefaner, sikt og rapportdetaljer pauser planen. Retur til siden starter ikke avspilling automatisk. Piltaster i lesepaneler flytter ikke spilleren. Act now forkaster ikke en godkjent plan før uttrykkelig avbrytelse. Stop waiting ved AI-forespørsler beholder teksten og ignorerer sene svar. Etter fall er lesing tilgjengelig, mens nye handlings-/læringsforespørsler venter på retur. Potion- og returtekster viser reelle kostnader og hva som bevares.

Den malte 2D-romvisningen, figurportrettene og mobilkameraet er beholdt og kontrollert gjennom tutorial og ekspedisjoner. [Tutorialen](https://delveworn.app/living-dungeon/tutorial) viser samme kontrollerte konsekvenser som hovedspillet.

## Slik prøver du resultatet

Start med [tutorialen](https://delveworn.app/living-dungeon/tutorial) hvis du vil lære kontrollene. Prøv deretter [den separate seksromsekspedisjonen](https://delveworn.app/living-dungeon/expedition). Gi Rook et mål, les det kontrollerte utfallet før du godkjenner planen, og bekreft eller korriger lærdommen etter redningen. I neste rom kan du se hvilken erfaring hun bruker. Den opprinnelige runden ligger fortsatt på [hovedspillet](https://delveworn.app/living-dungeon).

## Kontrollbevis

| Kontroll | Resultat |
| --- | --- |
| Full enhetspakke | 467 bestått, 0 feil |
| Samlet spillforløpspakke på PC og liten iPhone | 48 bestått, inkludert alle fem tutorialleksjoner, originalens 12 rom, seksromsrunden, Echo og videre spill |
| Ny avbrytelse av AI-venting | 10 beståtte tilfeller for fem forespørselsinnganger på begge skjermtyper; sene og nyere svar kontrollert |
| Eksisterende AI-læring og rapportflyt etter venteknappen | 12 beståtte kontroller |
| Tidligere rettinger av pauser, tastatur, fall, valg og forhåndsvisning | Avgrensede regresjonstester og skjermbilder dokumentert per leveranse |
| Kode og publisering | Typekontroll/lint og produksjonsbygg bestått; Ready og delveworn.app-alias kontrollert |
| Brukerens opprinnelige produksjonsrunde | Lest uten spillhandlinger: Milo fri, rom 1/tur 13, helse 40/40, energi 14, potioner 3, tillit 5 |

De 48 sluttkontrollene passerte på kode ef72dc2. Siste publiserte kode er 174b244: en liten tekstpresisering om redningsrapporter, kontrollert med seks målrettede nettlesertilfeller inkludert hele tutorialen på begge skjermtyper. Ingen regler eller lagringsdata ble endret.

Nettlesertester bruker isolerte lagringer. Kontrollerte AI-testsvar beviser klientens oppførsel ved feil og sene svar, ikke modellens kvalitet. Bakgrunn/retur er testet med simulerte nettleserhendelser; alle fysiske mobilers frysing er ikke dokumentert.

## Ekte AI som er kontrollert i natt

Produksjonskall ble utført i egne runder i minnet, uten brukerens nettleserlagring. Et sammenhengende forløp gav ekte refleksjon og senere planer for Kevin og Nell. Spilleren bekreftet/rettet lærdommen; senere forespørsler brukte den sammen med rommålet. Forhåndsberegning og faktisk gjennomføring stemte, og journalen kunne spilles av til samme tilstand.

En vanskelig offentlig redning er også prøvd som to uttrykkelige valg: først en redning et vitne faktisk ser, deretter levering fra den nye situasjonen. Begge trinn passerte i en reell prøve. Ingen sammensatt brukerforespørsel forkortes stilltiende til bare det første delmålet.

**Dette beviser ikke optimal eller generell pålitelig AI.** En Kevin-plan tok 19 turer mot omtrent 12 i et godt manuelt eksempel. Rapportplaner kunne koste mer helse enn referansen, og en prøve på en annen tilstand fikk timeout. Mer taktisk kontekst forbedret en del av en redning, men dokumenterte ingen samlet helsegevinst. Frister ble ikke økt videre for å skjule problemet, og uendrede forespørsler ble ikke gjentatt for å få et heldig resultat.

En rettelse av omfanget til en regel gir heller ikke nødvendigvis en annen rute når begge rom oppfyller samme betingelse. Neste scenarioversjon bør gi tydeligere situasjoner der denne forskjellen endrer valget.

## Det som gjenstår

1. **Eksterne spillertester.** La nye spillere forklare målet, hva Rook gjør, hvem som så handlingen og hvorfor de velger en plan. Automatiske tester erstatter ikke dette.
2. **AI-planenes taktiske kvalitet og stabilitet.** Evaluer flere forhåndsbestemte romtilstander og sammensatte mål; behold ærlige feil og kontrollert godkjenning.
3. **Kortere beslutningsflater på mobil.** Aktivt valg er prioritert, men historikk, refleksjon og rapporter kan fortsatt gi mye rulling.
4. **Neste versjon av innhold og balanse.** Nye dilemmaer bør gjøre spillerens lærdommer viktigere. Publiserte first-expedition-v1-rom og historiske journaler må bevares.
5. **Monad og konkurranseleveranse.** Nattarbeidet dokumenterer ikke en ny Monad-integrasjon eller ferdig konkurranseinnsending. Dette må håndteres som egne leveranser med presise løfter om hva som faktisk er på kjeden.

## Dokumentasjon

- [Løpende arbeidsdokument](LIVING_DUNGEON_NATTARBEID_2026-09-22.md)
- [Sluttkontroll](audit/living-dungeon-2026-09-22/final-review/verification.md)
- [Ekte AI-oppfølging](audit/living-dungeon-2026-09-22/companion/verification.md)
- [Seks rom og ekte produksjonsprøver](audit/living-dungeon-2026-09-22/expedition/verification.md)
- [Offentlig redning i to trinn](audit/living-dungeon-2026-09-22/public-rescue/verification.md)
- [AI-prøver med ulike romtilstander, kostnader og timeout](audit/living-dungeon-2026-09-22/public-rescue-variants/verification.md)
- [Siste tekstpresisering og seks oppfølgende kontroller](audit/living-dungeon-2026-09-22/report-wording/verification.md)

Siste kontrollerte produksjonsutgave er kode `174b244`, deploy `dpl_6BL4Z1rovFwaBJm65k9QDbAgRzdr`: [fast adresse for denne utgaven](https://delveworn-1cfho4eeb-crypto-mickle.vercel.app).

Publisert adresse: [delveworn.app](https://delveworn.app/living-dungeon). Kode- og dokumentcommits ligger i den eksisterende grenen codex/mind-beneath. Testbevis beholdes i repoet, men lastes ikke opp som del av produksjonsappen.
