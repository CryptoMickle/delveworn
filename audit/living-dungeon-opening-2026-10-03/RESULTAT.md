# LD06–LD10: publisert valgfri åpning

Status 3. oktober 2026: **Publisert som valgfri prøvevariant og teknisk kontrollert.** Kilde `8a92a1d`, deployment `dpl_Cp9JKbJWXR2CjMrCMSbfAVrD3FUM`. [Prøv åpningen](https://delveworn.app/living-dungeon/opening). Ekstern build, typekontroll, tre virkelige AI-forespørsler og 32 offentlige nettlesertilfeller består. Dette er ikke bevis på menneskelig spilleglede eller fysisk enhetskontroll.

Fase 1, LD02–LD05, er allerede publisert fra `3f64e3c`. Den har separat [resultatrapport](../living-dungeon-clarity-2026-10-03/RESULTAT.md) og [utgivelseskvittering](../living-dungeon-clarity-2026-10-03/release.json). Den utgivelsen dokumenterer ikke publisering av åpningen nedenfor.

## Avgrenset leveranse

Prøveinngangen er `/living-dungeon/opening`. Den er valgfri i reisevelgeren; den eksisterende hovedreisen forblir standardvalget. Prøven bruker `HEART_SCENARIO`, en ny lagring med versjon 16 og egen nøkkel `delveworn:journey-opening:v1`. Den kopierer ikke en eksisterende reise, bruker ikke `origin`, og migrerer ikke historiske nøkler. Den nye dramatiske utformingen er avgrenset til Watch Room og Kevin. De eksisterende rommene videre ned er tilgjengelige, men er ikke omskrevet som LD12–LD14.

| Arbeidspakke | Implementert i kandidaten | Grense for påstanden |
| --- | --- | --- |
| LD06: versjon og lokale følger | Gary og Kevin har lagrede, avgrensede tilstander: uvarslet, varslet og avgjort. Varsel kommer etter hele spillerforsøket; neste innsendte handling kan endre situasjonen før den varslede følgen. Nytt varsel pauser usendte ideer i køen. | Ingen generell NPC-planlegger, tidsstyrt overraskelse eller universell avbrytelse midt i en allerede innsendt flertrinnshandling. Utførte trinn rulles ikke tilbake. |
| LD07: åpning og Milo | En tilstedeværende Milo tilbyr rollen med “The inspector. Finally. Please look disappointed.” Spilleren kan delta, avslå eller prøve noe annet. Kartet er hans personlige interesse. Førstescenen gjentas ikke etter handling, gjenbesøk eller uten Milo. Eksisterende hjelp og fysiske regler gjelder. | Ingen obligatorisk replikk, fasit eller ny universell evne. Kartomtalen oppretter ikke en ny gjenstand eller et løfte fra spilleren. |
| LD08: konkret tilgang | V16 skiller konkret tillatelse, eierskap, utlevering og risikabel tilegnelse fra generelt vennskap. En gjenstandsavtale gir ikke automatisk andre tjenester. | Historiske regelversjoner beholder sin betydning. Fravær eller fysisk overtak beskrives ikke som frivillig samtykke. Konkrete forsøk på å omgå tillatelsen gjennom automatisk innsamling, Milo, bygging, plassering og kast er kontrollert. |
| LD09: materialer og endrede valg | Kevin har endelige materialer. Samme bord kan ikke samtidig bære rampen og inngå i en skjerm. Løsning og ny bruk beholder den faktiske kostnaden. Garys og Kevins varsler gir endrede lokale forhold etter feilslåtte forsøk. | Dette er ikke et tvunget enten–eller hvis spilleren har annet treverk eller en annen anvendelig løsning. Tekniske feil skal ikke registreres som mislykkede spillhandlinger. |
| LD10: sammenheng og hjelp | Korte Tilly-reaksjoner bygger på faktiske endringer. Valgfri hjelp har egne lag. Milo og Kevin kan gi lokal kunnskap om vannkraft til den gamle heisen; en senere faktisk aktivering gir en kort bekreftelse. Gjenopptakelse viser registrert sted/hendelse og bare spillerens uttrykkelig lagrede mål. | Ingen ekstra AI-runde for disse visningene. Et mål lagres, erstattes eller fjernes i journalen uten tur eller NPC-følge. Verken hint eller tidligere handlinger brukes til å finne på spillerens intensjon. |

Synlige varseltekster angir både person og tidspunkt. På telefon vises et kort varsel ved de faste handlingskontrollene, også etter at avspillingen er ferdig; den opprinnelige feil-/skademeldingen beholdes separat. Dette løser et påvist problem der et varsel fantes i dokumentet, men lå utenfor det synlige beslutningsområdet.

## Gjennomførte tekniske kontroller

Prøvene nedenfor har ulike formål og delvis overlapp. De skal ikke summeres til ett antall uavhengige bevis eller brukes som statistikk om spilleglede.

| Kontroll | Resultat | Hva den underbygger |
| --- | --- | --- |
| `tests/journey-opening-playthrough.test.ts` | **5/5** | Tre ulike sammenhengende veier fra en ekte ny v16-lagring til Kevin, én prøve av materialkostnad og én prøve etter journalpakking. |
| `tests/journey-opening-story.test.ts` | **7/7** | Valgfri og ikke gjentatt åpning, fraværende/nedkjempet Milo, to lokale kilder til vannsporet, reaksjoner på faktiske endringer, alternative materialer, faktisk vannkraft og et uttrykkelig lagret mål. |
| Åpningens første nettlesermatrise | **14/14** | Sju tilfeller på desktop Chromium og iPhone SE WebKit-emulering. |
| Etter synlig telefonvarsel og målfelt | **10/10** | Fem berørte tilfeller på begge nettlesere. Dette overlapper den første matrisen; det er ikke ti nye, forskjellige forløp. |
| Eksisterende avspillingsavbrudd | **2/2** | Kontroll etter at en foreldet bildeselektor ble erstattet med en semantisk porttilstand. |
| `tests/e2e/journey-save-recovery.spec.ts` | **6/6** | Feilformet tekst, tom tekst og gyldig v15-lagring i v16-feltet, hver på desktop og iPhone-emulering. Eksakt originaleksport, separat midlertidig reise, uendret lagring og ny innlasting. |

De tre gjennomspillingene er konkrete tekniske eksempler på frihet, ikke en liste over godkjente løsninger:

- **Lån:** frigjør Milo med Garys nøkkel, leverer nøkkelen tilbake som avtalt og går videre. Gary forblir uskadd; tilbakeleveringen blir registrert.
- **Improvisert verktøy:** lager et eget verktøy av planker og bjelle, bruker tau til å holde Gary fast og løsner Milo uten å ta nøkkelen. Ingen lånegjeld oppstår.
- **Kamp:** tvinger Gary til overgivelse, tar nøkkelen og frigjør Milo. Skader og overgivelse følger med videre; dette har en annen historikk enn låneveien.

Materialprøven reparerer rampen med reservebordene, avviser gjenbruk av de fastmonterte bordene, løsner dem, lager en skjerm og avviser at de samme forbrukte bordene reparerer rampen igjen. Planker som faktisk ble tatt med fra Watch Room, kan deretter reparere rampen. Gjenbesøk skaper verken nye bord eller en ekstra skjerm. Prøven av journalpakking kontrollerer identisk gjenopprettet verden og hukommelse.

Nettleserprøvene bruker isolert syntetisk lagring og registrerte forslag, uten betalte AI- eller talekall. De kontrollerer blant annet én fysisk NPC-følge etter varsel, korrekt aktør, forebygging, køpause før neste forespørsel, uendret avspilling/ny innlasting og seks beskyttede eldre lagringsnøkler. Detaljer, begrensninger og skjermbilder finnes i [BROWSER_VERIFICATION.md](BROWSER_VERIFICATION.md).

I den målte friske åpningen på en emulert iPhone SE, 320 × 568 CSS-piksler, begynte rommet ved **228,1875 CSS-piksler**. Det er dokumentasjon av ett konkret oppsett, ikke garanti for alle telefoner, tekststørrelser eller feiltilstander.

### Historisk lagring

Alle **18 sammenlignede `worldHash`- og `memoryHash`-par samsvarer** med fase 1s `replay-after.json`. Sammenligningen koblet postene på `version`, `count` og `representation`: versjon 4, 11 og 15; 120, 500 og 1000 journalføringer; rå og arkivert representasjon. Dette er ni historikkoppsett i to representasjoner, ikke 18 uavhengige menneskelige gjennomspillinger. Det verifiserer disse syntetiske historikkene, ikke alle mulige gamle lagringer. Målingen sier heller ikke noe om AI-ventetid eller p95.

Arkivert måling: [legacy-hashes.json](legacy-hashes.json). Referanse: [fase 1s replay-after.json](../living-dungeon-clarity-2026-10-03/replay-after.json). Målingen ble utført før siste v16-avgrensede rettelser; berørte regler har egne regresjoner.

### Siste integrasjonskontroll

Samlet typekontroll består etter siste rettelse i talekoden (`tsc --noEmit --incremental false`). Typefeilen som den mellomliggende kontrollen fant, er rettet. Fokuserte regler-/talekontroller består 35/35, inkludert avvist fredelig forhandling, sluttverdier etter flere skader, og et varsel som tidligere kunne forsvinne fra kort tale. Etter TypeScript-rettelsen er også 7/7 berørte taletester kjørt på nytt. Produksjonsbygget, virkelig AI-prøve og offentlig nettleserprøve består nå. Se utgivelsen nedenfor.

## Lagring og gjenoppretting

Gjennomgangen fant at den gamle nedlastingsknappen eksporterte den midlertidige reisen når originalen ikke kunne leses. En egen **Download original saved data** er nå implementert. Den skriver ut originalteksten uten JSON-tolking eller omformatering; **Download this visit** gir den separate, gyldige midlertidige reisen.

De seks nye nettleserprøvene sammenligner eksporterte UTF-8-byte med originalen, også ved tom tekst, særtegn, mellomrom og linjeskift. De lagrer et mål i den midlertidige reisen, eksporterer den, laster siden på nytt og kontrollerer at originalfeltet og de seks andre feltene fortsatt er uendret. Ingen API-forespørsel ble sendt. Hvis nettleseren nekter selve tilgangen til lagringen, kan en utilgjengelig original ikke eksporteres gjennom spillet.

[RECOVERY.md](RECOVERY.md) skiller nå de to eksportene. Etter faktisk v16-bruk må en rettingsutgivelse fortsatt kunne lese v16. En direkte tilbakeføring til fase 1s bygg `3f64e3c` ville fjerne denne leseren. Originaleksporten er bevaring av data, ikke bevis på automatisk reparasjon eller import av en ødelagt reise.

## LD11 og LD19: manuell prøve er fortsatt nødvendig

**Ingen menneskelig spillprøve, fysisk iPhone-prøve, faktisk mikrofonprøve, hørbar Marin-kontroll eller VoiceOver-prøve er dokumentert her. Ingen deltakere er invitert gjennom dette arbeidet.** Nettleseremulering og vellykkede regler viser ikke om spillet griper noen eller er morsomt.

[HUMAN_PLAYTEST.md](HUMAN_PLAYTEST.md) er gjennomgått. Den skiller baseline fra prøveåpningen, lar hver førstegangsspiller møte én variant, registrerer testlederhjelp og bruker nøytrale spørsmål. Observasjonene skal avgjøre om spillere prøver egne ideer, forstår følgene og selv velger å fortsette. Gjentatt leting etter en fasitsetning eller vilkårlig motstand betyr omarbeiding. Et lite kvalitativt utvalg gir ikke effektprosenter.

Den separate LD19-listen omfatter fysisk telefon, tastatur, skjermlås, nettbrudd, mikrofon, faktisk lyd, fokus og redusert bevegelse, med engelsk spill på norsk systemspråk. Resultater skal fylles inn først etter gjennomføring.

## Avhengigheter videre

| Pakke | Videre beslutning |
| --- | --- |
| LD12–LD14 | Venter på LD11. Ikke utvid Echo, forbindelsene mellom rommene eller Heart-avslutningen før åpningen viser forståtte følger og selvvalgt interesse. |
| LD15 | Mer kampdesign krever et konkret behov fra LD11 og fungerende grenser fra LD06–LD08. Flere kampverdier er ikke i seg selv et mål. |
| LD16 | Startvariasjon krever en validert åpning og korrekt lagret variantidentitet. Kandidatens egen v16-nøkkel er ikke ferdig LD16. |
| LD17 | Reell avbrytelse mellom trinn krever dokumentert gjenværende behov etter dagens avspilling og kø. Dagens pause/stoppe-venting er ikke denne mekanikken. |

LD18 følger konkrete nye mekanikker; det er ikke en generell kunstoppgradering som skal fylles inn mens menneskeprøven venter. LD20 må fortsatt skille teknisk kandidat, manuelt verifisert opplevelse og publisert utgivelse. En publisert prøvevariant vil ikke alene fullføre LD11 eller LD19.

## Faktisk utgivelse og virkelige AI-kall

- **Kilde:** `8a92a1d`; et isolert Git-uttrekk ble bygget før offentlig promotering. Ingen videre spillkode er endret etter denne kilden.
- **Deployment:** `dpl_Cp9JKbJWXR2CjMrCMSbfAVrD3FUM`, [eksakt kandidat](https://delveworn-5f3hblph4-crypto-mickle.vercel.app), promotert til delveworn.app. Vercel-kompilering og TypeScript besto. To HTML-ruter ble kontrollert før promotering. Den første HTML-kontrollen forventet en knapp som først vises etter klientoppstart; kontrollen ble rettet til de faktisk serverrenderte tekstene, og interaktive knapper ble deretter prøvd i nettleseren.
- **Offentlig nettleserprøve:** 32/32 bestått, 16 på desktop Chromium og 16 på liten iPhone WebKit-emulering. Ingen feil, omkjøringer eller betalte provider-kall. Omfatter åpning, varsler/aktørbevegelse, køpause, mål, gjenbesøk, gamle innganger, avbrudd, dialogrekkefølge og nøyaktig originaleksport. Se [PUBLIC_VERIFICATION.md](PUBLIC_VERIFICATION.md) og [public-browser.log](public-browser.log).
- **Virkelig AI:** 3 primærforespørsler, 3 provider-kall, 0 TTS. Alle svarte uten automatisk reparasjon. Gary behandlet inspektørrollen som en ubekreftet påstand; spørsmål ga bare dialog. En uttrykkelig ombestemmelse til nøkkellån, frigjøring, retur og avreise ga den faktiske sekvensen. Kevin overleverte supply key uten oppdiktet ny gjeld; eierskapet forble hans. Utfallet ble kontrollert med fast vellykket kast for mekanisk kontroll, ikke som måling av vinnersjanse. Ingen spillerlagring ble brukt.
- **Fanget regresjon:** `frontend/tests/fixtures/opening-live.json` og `tests/journey-opening-live.test.ts`; 1/1 gratis prøve av samme sammenhengende forløp består. Senere typekontroll og målrettet lint av denne testtilføyelsen består. Ingen nye betalte forsøk er brukt.
- **Grafikk:** Eksisterende malte gjenstander brukes; denne leveransen introduserer ikke nye fysiske gjenstander som krever ny kunst. Aktørene flytter på seg når den varslede handlingen utføres. LD18 er derfor dekket for denne avgrensningen, ikke ferdig for eventuelle fremtidige mekanikker.

Samlet kvittering: [release.json](release.json). Andre bevis: [build.log](build.log), [promotion.log](promotion.log), [live-check.log](live-check.log), [captured-live-regression.log](captured-live-regression.log) og [publisert åpningsbilde](public-opening.png). Den eksisterende nattutviklingsautomasjonen var allerede PAUSED og er ikke endret.

**Neste arbeid krever faktisk prøve med mennesker/enheter:** LD11 og LD19 står uutført. LD12–LD14 avventer den avtalte LD11-vurderingen, og LD15–LD17 er fortsatt betingede. Det er ingen teknisk rest fra denne leveransen som begrunner flere automatiske innholdsutvidelser nå. Hele LD20 er ikke ferdig før relevant menneskelig/enhetsbasert sluttprøve er gjennomført.
