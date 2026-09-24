# Living Dungeon – Milos henteoppdrag

Dato: 24. september 2026. Kode: `643285c`. Pakke 8 fra arbeidsplanen: én gjenbrukbar, avbrytbar hjelpeoppgave, demonstrert med vann i Watch Room og Kevins hammer i Stores.

## Endringer

- Etter at Milo er fri, kan spilleren be ham hente én konkret bærbar gjenstand. Oppdraget kan gis med egne ord til Tilly eller fra inspeksjonen av en tilgjengelig gjenstand.
- Milo går en begrenset avstand etter hver handling som bruker en tur. Han må nå gjenstanden, plukke den opp og deretter nå spillerens aktuelle posisjon før overlevering. Henting og levering er separate faser. Fri gange, inspeksjon, rene råd/preferanser og gjentatt avspilling gir ingen ekstra fremdrift.
- Spilleren kan fortsette med andre handlinger, vente, stoppe oppgaven eller gi Milo en ny. En allerede hentet gjenstand blir hos Milo ved avbrytelse. Direkte bruk av den reserverte gjenstanden overtar oppgaven; automatisk materialvalg kan ikke snike den ut av et aktivt oppdrag.
- Milo tar løse, intakte gjenstander og ting en vennlig eier vil dele. Garys nøkkel krever reell tillatelse. Festede materialer, bundet/beseiret Milo og ulovlige overleveringer avvises. Manglende rute gir synlig ventestatus; neste handling forsøker igjen. Romskifte eller manglende handleevne avslutter oppgaven.
- Motorens gangrute og faktiske overlevering brukes i romanimasjonen. Journalen skiller at Milo tok opp en ting fra at han leverte den. Tilly får oppgaven, aktuell fase og faktiske hendelser i sin kontekst; en avtale om henting er ikke en påstand om fullført levering.
- Mobilkontrollene ligger kompakt under rommets avspilling. «Stop Milo» avbryter resten av oppgaven; «Wait for Milo» bruker en vanlig tur. Som andre romhandlinger er det allerede avspilte/registrerte steget ikke en angrebar forhåndsvisning.
- Nye reiser bruker v8. Aktive v4–v7-reiser får en fjerde regelgrense når de fortsetter. Hele den eldre historien, inkludert komprimert journal og gamle vandringer, beholder tidligere regler. Innlasting alene endrer ikke lagringen.

## Kontroll før publisering

- Hele enhetssuiten har **223 beståtte tester**. TypeScript, målrettet ESLint og produksjonsbygg er godkjent. Logger: `unit-final.log`, `types-final.log`, `lint-final.log`, `build.log`.
- Sju v7-verdener ble lagret før motorendringen. Deres verdenshasher er identiske etter endringen. Eldre historiske kontroller er videreført.
- De 17 nye kontrollene dekker rute og avstand, begge hentemiljøer, vandring til ny mottakerposisjon, avbrytelse før/etter henting, erstatning av oppdrag, faktisk materialeierskap, hindret vei, ufrie figurer, romskifte, lån, fri refleksjon, mislykkede turer og nøyaktig én henting/levering gjennom lagring og journalpakking.
- 28 nettleserkontroller er bestått i Chromium og liten iPhone WebKit: henteoppdrag, stopp, omlasting, uendret gammel v7-historie, materialbruk, kontakt og hele fire-romsekspedisjonen. Ytterligere 16 kontroller dekker fri gange, omdirigering, pending AI og stemme/rotasjon.
- Visuell kontroll av liten iPhone viser Milos gangfase og tilgjengelige stopp-/venteknapper over den faste handlingslinjen. Kontrollene bruker egne øvingslagringer. Brukerens ekspedisjon er ikke åpnet.
- Første testrunde avdekket en mobilselektor som bare fantes på desktop, og en ny test som brukte desimaltall fremfor heltallsbasert tilfeldig utfall. Testene er korrigert. React Compiler avviste en unødvendig memo rundt tilgjengelighetskontrollen; UI bruker nå en enkel ren kontroll. En typekontroll traff Nexts genererte rutefiler under oppstart; den endelige typekontrollen etter ferdig bygg er godkjent.

## Avgrensning og neste arbeid

Dette er henteoppdrag, ikke permanente følgeavtaler, fri NPC-planlegging eller en bakgrunnssimulering som fortsetter mens spilleren står stille. Milo følger oppgaven når romtid går. Frivillig deling bruker eksisterende vennlig/tillatelse-tilstand. Henteordren er et trygt forsøk. Sammensatte beskjeder som både gir henteordre og ber om en risikohandling trenger videre arbeid; i denne utgaven kan spilleren gi oppgaven først og så utføre andre forsøk. Hjelpeoppdrag endrer ikke den avtalte stemmen eller innfører ekstra turbekreftelser.

Neste avgrensede oppgave kan bygge på dette for en holdeoppgave: Milo holder en faktisk snor mens spilleren gjør noe annet, med samtykke, rekkevidde, frigjøring av materialet og tydelig avbrytelse. Bevis bruken i to forskjellige situasjoner før flere typer NPC-initiativ legges til. Fysisk iPhone/VoiceOver og førstegangstesting gjenstår; nettleseremulering er ikke en erstatning.

## Publisering

Publisert og promotert til **https://delveworn.app** med `643285c`.

- Utgave: `dpl_H9hAcupNpg9UdVoXGoGFeGHU91md` – `https://delveworn-3gltebizo-crypto-mickle.vercel.app`.
- Vercel-bygget er godkjent, og `inspect https://delveworn.app` bekrefter samme utgave som **Ready**.
- **30 offentlige kontroller bestått**: 28 med simulerte AI-svar fordelt på Chromium og liten iPhone WebKit, samt to WebKit-scenarioer med ekte AI gjennom spillets vanlige API. Desktop-utgavene av de to live-prøvene ble bevisst hoppet over for å unngå overflødige AI-kall.
- Ekte AI tolket både «Milo, please fetch the water flask and bring it to me while I wait here» og «Milo, fetch Kevin's spare hammer and bring it to me while I wait here» som én `help`/`bring` med riktig material-ID. Begge svar forklarte at det var en påbegynt oppgave, ikke en allerede utført levering. Begge oppgaver ble fullført gjennom de virkelige reglene, med spilleren stående på samme sted og Milo innen overleveringsavstand. Én gjenstand, én henting, én overlevering; hovedlagringen i testnettleseren ble bevart.
- Offentlig mobilvisning er visuelt kontrollert både under henting og etter levering i Kevins lager. Status og stopp-/venteknapper er tilgjengelige over handlingslinjen. Desktop-levering er også visuelt kontrollert lokalt.
- Ekte svar og bilder finnes under `public/journey-milo-live-real-AI-asks-Milo-to-fetch-the-water-flask-small-iphone-webkit/` og `public/journey-milo-live-real-AI-asks-Milo-to-fetch-Kevin-s-hammer-small-iphone-webkit/`.
- Logger: `browser.log`, `movement-voice.log`, `public.log`, `deploy.log`, `promote.log`, `production-inspect.log`. Dette er funksjonskontroller, ikke en måling av generell AI-latens eller kapasitet. Stemmetestene bruker kontrollerte svar/lyd; ingen ny vurdering av Marin-klangen inngår.
