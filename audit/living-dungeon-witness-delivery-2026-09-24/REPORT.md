# Living Dungeon – Witness leverer rapporten

Dato: 24. september 2026. Kode: `89cf4ac`. Pakke 10 fra arbeidsplanen. Publisert og offentlig kontrollert.

## Endringer

- En observert hendelse gir en fysisk rapport. Witness registrerer den først, går til kanalen i begrensede steg og bruker en separat, senere handling på selve leveringen. Spilleren får dermed en siste mulighet til å gripe inn ved ankomst.
- Ruten beregnes rundt faktiske hindringer. Blokkert vei og kamp forsinker levering. Distraksjon varer gjennom neste hele handling. Stengt eller ødelagt kanal, binding, nederlag, overgivelse eller samarbeid stopper uleverte rapporter. Stoppede rapporter gjenopptas ikke; leverte rapporter kan ikke trekkes tilbake.
- Rapporten er synlig ved Witness og følger figurens bevegelse. Rommet viser ruten og skiller registrert, underveis, ankommet, forsinket og levert. Inspeksjon, journal og Tilly får samme tilstand. Bare leverte rapporter gir Echo mottiltak.
- Witness fortsetter fra samme posisjon når spilleren reiser videre. Ruten i det forlatte arkivet inkluderer det som faktisk ble igjen, uten at spillerens følge blokkerer fra et annet rom. Etterpå går Witness tilbake til porten, og kan ikke stenge den fra den andre siden av rommet.
- Fri gange, inspeksjon, egne preferanser, råd og gjenavspilling bruker ingen ekstra rapporttur. Milo kan arbeide samtidig med en egen fysisk oppgave. Ingen ny turbekreftelse er lagt til.
- Nye forløp bruker v9. Ved fortsettelse av en aktiv v4–v8-lagring registreres en ny grense etter historien. Tidligere hendelser følger sine opprinnelige regler, også gamle rapporter som allerede var underveis. Innlasting alene overskriver ikke lagringen. Avsluttede reiser endres ikke.

## Kontroll

- Full regel- og lagringssuite: **258 bestått**, inkludert 17 nye rapporttester. Ni v8-forløp fanget før endringen gir identiske verdenshasher, og tidligere historiske tester består fortsatt. Logg: `unit-final.log`.
- Rapporttestene dekker fysisk avstand, hindringer, separat levering, avbrudd før/etter ankomst, distraksjon, kamp, binding, romskifte, Milos samtidige oppgave, faktisk Echo-bonus, journalens romtilhørighet, grenseoppgradering, komprimering og uendret fri gange/gjenavspilling.
- **42 lokale nettleserkontroller bestått** i Chromium og liten iPhone WebKit: 24 for rapporter, Milo, fysisk kontakt og materialbruk; 16 for hele reisen, oppgradering av gammel rapport, gange og parallell tale; to for fortsettelse av gammel v4-reise. Logger: `browser-final.log`, `continuity.log`, `legacy.log`. Første runde med fire rapportkontroller er ikke telt dobbelt.
- Skjermbilder av bæring, ankomst, stopp og Echos mottiltak er visuelt gjennomgått på liten iPhone og desktop. Bare levering gir «Smoke-proof». Etter stenging forsvinner rapporten og statusen viser stoppet kanal. Reload og gjenavspilling beholder lagringen uendret, og hovedlagringens testmarkør består.
- Målrettet ESLint, TypeScript og produksjonsbygg er godkjent. De 17 rapporttestene er også kjørt på nytt etter siste justering av illustrasjonstekst og testen av Echos faktiske røykbonus. Logger: `lint-final.log`, `types-final.log`, `build.log`, `report-final.log`.
- En eldre nettlesertest forventet fortsatt v5 etter oppgradering. Forventningen er oppdatert til v9; scenariet beviser fortsatt identisk historikk, én ny handling og riktig gjeninnlasting.
- Visuell gjennomgang fant at et rapportikon i romlaget ikke ville følge figuren gjennom selve gåanimasjonen. Ikonet ble flyttet inn i Witness-figuren; ruten ligger fortsatt på gulvet.

## Avgrensning

Dette gir Witness én målrettet oppgave. Ingen generell NPC-planlegger, tilfeldig patruljering eller nye rom er lagt til. Rapportenes observasjonskategorier og øvrige synsregler er de eksisterende. Oppgaven følger spillhandlinger, ikke veggklokketid. Historiske rapporter underveis beholder sin opprinnelige nedtelling.

Nettleserkontroll er emulering, ikke fysisk iPhone, mikrofon eller VoiceOver. Ingen kapasitets- eller stemmeklangmåling inngår. Brukerens faktiske hovedekspedisjon er ikke åpnet; testene bruker isolerte øvingslagringer og kontrollerer uendret hovedlagring.

## Publisering

Publisert og promotert til **https://delveworn.app** med `89cf4ac`.

- Utgave: `dpl_3grHjJKL3xxmFMb2J4V9Un76xS5u` – `https://delveworn-liq8s5jbs-crypto-mickle.vercel.app`.
- Produksjonsbygget er godkjent. `inspect https://delveworn.app` bekrefter denne utgaven som **Ready**. Logger: `deploy.log`, `promote.log`, `production-inspect.log`.
- **Sju offentlige kontroller bestått**: seks for fysisk levering, avbrudd og gammel rapportoppgradering i Chromium og liten iPhone WebKit, samt ett WebKit-forløp med to ekte AI-forespørsler. Desktop-kopien av AI-testen ble bevisst hoppet over. Logg: `public.log`.
- Ekte AI svarte på forespørselen om råd med én `reflect`-handling: rapporten var fortsatt uleverert ved kanalen, og neste uavbrutte tur ville levere den. Ingen tur eller Echo-kunnskap ble lagt til. Beskjeden om å stenge kanalens luke ga deretter én `tag(open:false)` med usikker risiko; det kontrollerte forsøket lyktes, brukte én tur og stoppet rapporten. Det ga verken vennskap eller en ny rapport. Hovedlagringens markør var uendret.
- De reelle svarene og det offentlige mobilbildet er gjennomgått. Bevis: `public/journey-report-delivery-li-cab4b-ime-then-closes-its-conduit-small-iphone-webkit/advice.json`, `interception.json` og `live-intercepted.png`. Dette demonstrerer forløpet; det er ikke en generell kvalitets- eller latensmåling.
- Mindre oppfølgingsfunn: AI-rådets separate `reason`-felt sluttet midt i en setning ved feltgrensen, mens selve `reflect.text`-svaret var helt og korrekt. Fullstendige avslutninger i korte begrunnelsesfelt bør inngå i neste samtalegjennomgang.
