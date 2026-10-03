# Avgrensning og kontroll av de betingede planpakkene

Dato: 3. oktober 2026. Grunnlag: gjeldende LD01–LD20-plan, de tre uavhengige simulerte spillerprøvene frem til Kevin, de to simulerte fortsettelsene frem til overflaten, og aktuell kildekode. Dette dokumentet er en uavhengig gjennomgang. Runtime-utgivelse og sluttstatus føres av hovedleveransen. Det er ikke en ny ønskeliste.

## Beslutninger

| Pakke | Observert grunnlag | Avgrenset beslutning |
| --- | --- | --- |
| LD15 | Gary har allerede et varslet eget trekk etter et mislykket forsøk på tyveri/tvang: neste hele forsøk er svarvinduet før han inspiserer arbeidsbenken. Kevin sikrer uavhentet lager. Kampmotoren har allerede forsvar, avvæpning, retrett og fysiske hindringer. Ingen av de fem innfangede frie spillerrollene gjennomførte en kamp som begrunnet et nytt system for fiendemål. | Behold og kontroller samspillet mellom eksisterende agenda og kamp. Ny generell taktisk kamp er ikke valgt i denne leveransen. Dette skal ikke omtales som om en ny kampopplevelse er menneskevalidert. Fem nye regresjoner bekrefter at Gary ikke får et ekstra slag av agendaen, og at eksisterende motvalg virker. |
| LD16 | Rollene prøvde forskjellige egne metoder i samme åpning. De registrerte problemene var avviste verktøyideer, feil ved samtykke/betaling, passiv Milo og uklar Echo-motivasjon. Det finnes ingen innfanget gjenspillerprøve som viser at identisk starttilstand er problemet. | To nye startvarianter velges ikke nå. Å flytte nøkkelen uten slik begrunnelse gjør innlæring og feilsøking mer uforutsigbar og retter ingen av de observerte feilene. Gjenåpnes bare ved et konkret gjenspillerfunn, med lagret variant og forståelige startspor som opprinnelig beskrevet. |
| LD17 | LD03 har allerede gjort de lange rutineforløpene kortere. LD05-køen er seriell, kan pauses/redigeres og stopper ved avklaring, nettfeil, avbrutt forsøk eller endret lagring. De fem innfangede rollene forsøkte ikke å stoppe en allerede lagret delhandling under avspilling. | Ny motor for stopp mellom utførte delhandlinger velges ikke nå. Eksisterende Stop waiting avbryter venting; Done/hastighetsvalg gjelder avspilling, ikke tilbakespoling av verdensutfall. Fremtidig reell delstegsavbrytelse krever egne lagringshendelser og skal ikke simuleres ved å hoppe over animasjon. |
| LD18 | Den endrede Echo-reserven bruker den eksisterende malte vannkrukken, med egne lesbare båret/klar/tom-tilstander. Milo og eksisterende maskindeler trenger korrekte aktører og tilstander, ikke generell ny kunst. Fanget sosial forespørsel 9 ba eksplisitt om sliring av sverdet; det ble utelatt, mens UI fortsatt sa Sword equipped. | Ingen generell omtegning av ferdige rekvisitter. Sliring er derimot et faktisk eget sammenhengsbrudd og er meldt til hovedleveransen. Den krever enten virkelig utstyrstilstand og riktig bilde eller et ærlig avslag; en fredelig replikk skal ikke brukes som bevis på sliret sverd. Milo-nærhet og reparasjon kontrolleres som del av LD13. |
| LD20 | Enkeltvise timeout-, kvote-, feil- og avbruddskontroller finnes allerede. De undersøkte testfilene manglet en samlet samtidig prøve av dagens Journey-tolkning med de faktiske idekvotene og uavhengig avbrudd/reparasjon. | Fire nye endelige mock-kontroller er skrevet. De endrer ingen kvoter, modeller eller tjenestekonfigurasjon. De er ikke produksjonskapasitetsmålinger. Den sammenhengende nye v16-reisen er nå kontrollert i fem nye tester; se nedenfor. Kandidatbygg, offentlig nettleserkontroll og de manuelle restene er fortsatt hovedleveransens ansvar. |

## Nye gratis tekniske kontroller

`frontend/tests/journey-plan-combat-agenda.test.ts` består **5/5**:

- Mislykket angrep varsler inspeksjonen og gir ett eksisterende gjenslag. Neste ventehandling gir ett gjenslag og den varslede bevegelsen, uten et ekstra agenda-angrep.
- Forsvar under svarvinduet blokkerer slaget; inspeksjonen blir fremdeles utført.
- Avvæpning reduserer det ene slaget til ett skadepoeng, uten å forby en faktisk mulig inspeksjon.
- Vellykket retrett stopper kampen, beholder tidligere skade og opphever ikke den separate varslede inspeksjonen.
- En reell klokkeavledning hindrer både inspeksjon og slag i svarvinduet.

Alle fem bruker nye syntetiske lagringer, faktiske validerte forslag, motorens kast og gjenspilling etter lagring. Avspillingskontrollen sammenligner autoritativ helse og Garys plassering; den krever ikke at et mellomliggende bilde har samme journalbuffer som ferdiglagringen.

`frontend/tests/journey-plan-reliability.test.ts` består **4/4**:

- Tolv samtidige forespørsler fra én syntetisk adresse starter nøyaktig seks simulerte providere ved den gjeldende idekvoten. Seks avvises før provider. Alle svar beholder riktig forespørsel/reise, og ingen verdenshandling utføres av tolkningen.
- 312 samtidige syntetiske adresser gir nøyaktig 300 godkjenninger under dagens felles idegrense; tolv får kapasitetsavslag. Tale og transkripsjon beholder sine separate budsjetter.
- Avbrudd av én av to pågående tolkninger lukker en sent ankommet svarstrøm uten å skade den andre forespørselen eller hurtigbufferen. Et uttrykkelig nytt forsøk starter en ny provider for den avbrutte forespørselen.
- Én ugyldig tolkning får sin ene reparasjon, mens en samtidig gyldig forespørsel fullfører uavhengig. Ingen ekstra forsøk startes for den gyldige forespørselen.

Samlet **9/9**, ingen utelatte/avbrutte tester. Målrettet ESLint består. Logger: `/tmp/journey-plan-controls.log` og `/tmp/journey-plan-controls-lint.log`. Første kampkjøring avdekket to feil i den nye testharnessen: feil import og for streng likhet mellom et avspillingsbilde og sluttjournalen. Ingen runtime-feil ble skjult eller endret for å få kontrollen til å bestå.

**Målegrense:** Rate-lager og provider er lokale simuleringer. Dette kontrollerer de faktiske autorisasjons- og forespørselsbanene, men ikke Redis-nettverk, distribuerte Vercel-instanser, OpenAI-kapasitet, hørbar tale eller praktisk maksimal spillerbelastning. Resultatet kan ikke omregnes til samtidige produksjonsspillere eller en p95-latenstid. Ingen sanne API-nøkler eller betalte kall er brukt.

## Utført samlet teknisk kontroll etter integrasjon

Eksisterende `journey-heart*`-tester bruker hovedsakelig v14/v15-fortsettelsene `heartSave`/`deeperLiftSave`. `journey-opening-playthrough` slutter ved Kevin. Begge er verdifulle, men ingen av dem alene beskytter en ny markert v16-reise gjennom alle de nye reglene.

Denne restkontrollen består nå **5/5** i `frontend/tests/journey-plan-integrated.test.ts`, med én gjenbrukbar kilde i `frontend/tests/fixtures/plan-integrated.ts`. Forløpet opprettes som en helt ny v16-åpning med Echo-markør, ikke en ommerket historisk lagring. Det bruker 35 lagrede forespørsler med kontrollerte kast 0, faktisk validering, løsning og aktørposisjoner fra avspilling. Hvert romlig kontrollpunkt er gjenspilt og kontrollert mot motorverdenen.

Forløpet er Garys nøkkellån → frigjøring og nøkkelretur → Kevins hammerløfte → Milo-støttet reparasjon → hammerretur og virkelig gave → Milo ved siden av spilleren når kanalen stenges → ost som betinget betaling til Witness → hammer som betinget betaling til Echo → fri Thud og virkelig gave av sele → reparert manuell heis → Overseers faktiske seglgave → åpnet manifold og reversibelt stanset governor → fysisk retur til Thud → hans egen hjemreise → spillerens og Milos utgang.

Kontrollen følger samme hammer gjennom lån, reparasjon, retur, gave og senere betaling: den ender hos Echo med Echo som eier, mens det opprinnelige returløftet står holdt. Rampens bord og heisens sele finnes nøyaktig én gang hver og forblir montert. Ingen levert rapport betyr at Echos eksisterende vannreserve fremdeles står ubrukt med ett mål vann. Milo er faktisk nær spilleren ved kanalstengingen. Thud forlater ikke fengselet før spilleren faktisk vender tilbake og inviterer ham. Hans hjemreise og Milos konkrete hjelp er registrert som hendelser, ikke avledet fra påstander.

En alternativ gren går fra den samme reparerte heisen tilbake til Thud og lar ham dra hjem med manuell heis uten noe besøk i Heart. Dermed blir Heart ingen kunstig obligatorisk løsning. JSON-reload og faktisk arkivkomprimering gir identisk verden/minne; arkivtesten legger til 16 gratis råd før første handling bare for å krysse pakketerskelen, uten ekstra turer. En fast historisk verdenshash for den opprinnelige solo-reparasjonen er uendret, og gammel umerket v16 får ingen reserve eller ny samarbeidstilstand.

Samlet etter integrasjonen: **14/14** endelige tekniske tilfeller; den etterfølgende uavhengige gjennomgangen nedenfor legger til **3/3**, totalt **17/17**. Kontrollene er ikke 14 nye menneskelige forløp. Ingen betalte kall. Logger: `/tmp/journey-plan-integrated-tests.log`, `/tmp/journey-plan-reliability-final.log` og `/tmp/journey-plan-final-lint.log`. Første integrasjonskjøring hadde to feil i den nye testen: feil feltnavn i den fangede fixture og en feilaktig forventning om at reparasjonshendelsens primæraktør var Milo. Journalen registrerer korrekt spilleren som reparatør, Milo som deltaker og at han støttet delen. Testen kontrollerer nå det konkrete samarbeidsbeviset.

Nettlesertest kan bruke navngitte kopier fra `planIntegratedSave`: `stores-before-repair`, `stores-repaired`, `archive-closed`, `echo`, `pens-freed`, `lift-ready`, `heart`, `heart-open`, `thud-home` og `finished`. Ingen av disse leser brukerens lagring.

## Fortsatt manuell og ekstern kontroll

Menneskelige førstegangstestere/gjenspillere, fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og reell distribuert kapasitet står uutført. De betingede funksjonene ovenfor skal ikke holdes kunstig åpne som obligatorisk kodearbeid fordi disse prøvene mangler; samtidig skal menneskelig spilleglede eller fysisk tilgjengelighet aldri ferdigmeldes på grunnlag av tekniske tester.


## Visuell tilstandsmatrise for den aktuelle pakken

| Person eller gjenstand | Tilstander som må stemme | Kunst og avgrensning |
| --- | --- | --- |
| Milo | Lenket/fri; går til delen; støtter før reparasjonen er ferdig; følger før den avhengige handlingen; blir igjen ved venting. | Eksisterende Milo-identitet og portrett beholdes. Faktisk bevegelse og bidragsmarkering kontrolleres. Dette dokumentet hevder ikke at et nytt hånd-/kroppsrigg er produsert. |
| Rampen og delene | Ødelagt → riktig bord montert → reparert; samme hammer flyttes og bytter eier etter avtale. | Eksisterende malte rampe-, bord- og hammergrafikk. Ingen nye materialer eller oppdiktede duplikater. |
| Echo-reserven | Lagret, båret, klargjort, utilgjengelig, tom. | Publisert malt vannkrukke, lesbare navn/merker og faktisk aktørbevegelse fra LD12. Ingen generell omtegning. |
| Heis og Heart | Sele forblir montert; heis faktisk driftsklar; manifold åpen/stengt; governor kjører/stoppet/ødelagt. | Eksisterende kontrollerte malte maskintilstander. Personlig avslutning gir ikke nye virkninger til gamle maskinhendelser. |
| Thud | Låst/fri; lokal invitasjon; faktisk bevegelse til sjekket utgang; fravær etter hjemreise. | Eksisterende originale Thud-figur. Ingen ny permanent følgesvenn, teleportering eller lånt Milo-identitet. |
| Spilleren | Trukket eller sliret sverd må være faktisk tilstand, med tilhørende bilde, UI og AI-kontekst. | Fanget mismatch er meldt til hovedleveransen. Endelig illustrasjon, implementering og nettleserbevis føres der; ikke ferdigmeldt her. |


## Uavhengig sluttgjennomgang av de nye handlingene

Kildegjennomgangen kontrollerte uttrykkelig spillerbestilling, gammel gjenspilling, faktisk personstatus i avslutningen, fysisk rute, eierskap, ild og rekkefølgen på avspillingsbildene. Det ble ikke funnet et nytt brudd i Thuds rute-/eierskapskontroll eller et tilfelle der åpning av Heart alene ble til en oppdiktet redning. Nye hjelpe- og sverdhandlinger legges ikke inn i historiske journaler.

Ett konkret språkbrudd ble funnet og rettet av Milo-leveransen: «Milo, hold this brace in place while I hammer the ramp back together.» var uttrykkelig samarbeid, men en gyldig modellvalgt `assist-repair` ble avvist fordi teksten manglet ordene repair/fix/mend. Den obligatoriske kontrollen for utelatt medhjelper er fortsatt smal; tillatelsen til et gyldig uttrykkelig samarbeid godtar nå denne formuleringen uten en ny generell parser. Motoren kontrollerer fortsatt de konkrete delene, verktøyet og rutene.

`frontend/tests/journey-plan-review.test.ts` består **3/3**:

- Den nøyaktige formuleringen passerer den virkelige Journey-handleren med én lokal mock-respons, uten ekstra reparasjonskall, og den godkjente handlingen utføres av motoren.
- Kombinasjonen slir sverdet → be Milo gå ved siden av → steng kanalen tar tre faktiske turer. Sliringen vises før resten; Milo er nær spilleren før kanalen stenges; sverdet forblir sliret gjennom lagring/gjenspilling.
- En avskjedsreplikk kommer før Thuds sjekkede vandring og faktiske hjemkomst. En separat forespørsel om svar fra ham etter at han har forlatt rommet avvises uten å endre den registrerte redningen.

Logg: `/tmp/journey-plan-review-tests.log`. Målrettet ESLint for alle fem nye test-/fixture-filer: `/tmp/journey-plan-final-lint.log`. Første versjon av avskjedstesten forventet delvis utførelse av et allerede ugyldig samlet forslag; motorens eksisterende forhåndskontroll avviser korrekt hele det forslaget. Testen er rettet til en gyldig avskjed og avreise, etterfulgt av et separat umulig forsøk på fjernsamtale. Ingen runtime-endring ble gjort for denne testrettelsen.

Denne gjennomgangen er avsluttet. Ingen uavklarte materielle feil står igjen fra den avgrensede kodegjennomgangen. Hovedleveransen eier kandidatbygg, nettleserbevis, endelig illustrasjonskontroll og eventuell publisering. Ingen betalte modell-/talekall eller brukerlagringer er brukt av denne gjennomgangen. Menneskelig spilleglede og fysiske tale-/tilgjengelighetstester står fortsatt uutført.
