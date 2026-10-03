# Spillerroller som utviklingsprøve

3. oktober 2026. Bestilt direkte av brukeren: «Du må ta på deg rollen som faktiske spillere».

## Metode og faktiske forløp

Tre AI-roller fikk ingen samtalehistorikk, kildekode eller løsningsoppskrift. De valgte handlinger fra synlig spillflate. Hver hadde egen ny lokal opprinnelse foran publisert prøveåpning (8a92a1d). Forespørslene gikk til det ekte spill-API-et med eksisterende Vercel-innlogging; ingen provider-respons eller terning ble fabrikert i disse forløpene. Inspeksjon og reiseknapper ble brukt i den faktiske nettleseren. Kilde og lagringer var adskilt fra brukerens. Nettleserens mikrofon/opplesning ble ikke brukt.

Dette er **simulerte spillere**, ikke menneskelige deltakere. Formuleringer som «ville mistet interessen» er vurderinger fra rollene. Registrerte avslag, flyttinger, dialog, turer og løfter er observerte resultater. Prøven dekker åpningen og møtet med Kevin, ikke hele kampanjen.

| Rolle | Egne valg og observert resultat | Vurdering fra rollen |
| --- | --- | --- |
| Utålmodig nybegynner | Inspector-bløff, akseptert lån, frigjøring og nøkkelretur, reiseknapp til Kevin, forespørsel om reparasjonsutstyr. Siste forsøk registrerte et returløfte, men overleveringen feilet og mistanken steg uten svar fra Kevin. 4 AI-forespørsler. | Klar redning, men uforklart feil ved vennlig lån svekket lysten til å fortsette. |
| Kreativ bygger | Inspiserte lenken gratis. Forsøkte sverdet som vektstang, så en løs planke. Begge ble avvist før handling; Tilly foreskrev klokke og planke som konstruksjon. Stoppet etter 2 AI-forespørsler, fortsatt tur 0. | Opplevelsen ble å gjette tillatte kategorier fremfor å prøve praktiske ideer. |
| Sosial spiller som ombestemmer seg | Bløffet, innrømmet bløffen, inngikk lån, reddet Milo og leverte nøkkelen tilbake. Ønsket om at Gary deretter åpnet porten ble utelatt. Reiseknappen fungerte. Bytte av ost mot bord og lån av hammer ble avvist som mer enn ett bytteobjekt. 4 AI-forespørsler. | Faktiske følger fungerte; tilståelsen og sammensatte avtaleforslag ble flatet ut til enkle transaksjoner. |

Første pass: **10 primære forespørsler / 11 provider-kall / 0 TTS**. Én ytterligere forespørsel ble avvist av Vercels kant før API-et; den er separat dokumentert. En tolkning brukte reparasjonskall. Provider-timing og forespørsler finnes i `live-before.json`; dette lille og syntetiske utvalget er ikke en kapasitetstest eller p95-måling.

## Konkrete feil som leveransen retter

- Prøveåpningen lar det faktiske utstyrte sverdet og de eksisterende plankene brukes til et risikabelt forsøk på lenken. Ingen duplikatsverd skapes. Mislykket sverdforsøk glipper; plankene kan splintres. Motoren bestemmer utfallet.
- Lånt nøkkel som straks returneres får én korrekt sluttplassering i kortsvaret. Senere binding overstyrer en tidligere frigjøring. Historisk full journal er uendret. Mobilsvaret er visuelt kontrollert for at frihet og nøkkelretur faktisk får plass.
- Et rommål lover ikke lenger et uavklart portproblem når Gary allerede har gitt adgang. Kevins sammenraste rampe nevnes før valget om å fortsette.
- Nye sammensatte forespørsler i prøveåpningen kan frigjøre Milo, returnere nøkkelen og la Gary åpne porten i samme forespørsel. Riktig person går bort til porten. Tidligere fullførte steg beholdes dersom et senere steg faktisk feiler.
- Nye forespørsler om Kevins allerede tilbudte hammer skal ikke gi et gjennomført låneløfte etterfulgt av ny tilfeldig avvisning av samme tilbud. Å låne utstyr *for å reparere* skal ikke utføre en reparasjon spilleren ennå ikke ba om.
- Et bytte kan hente Kevins faktiske løse bordlager, med riktig fysisk tilnærming og samtidig utveksling. Ett objekt hver gjelder det enkelte byttet; et separat avtalt hammerlån kan følge i samme forespørsel. Feil underveis beholder tidligere faktiske følger.
- «La Gary være uskadd» skal registreres som det eksisterende løftet om ikke å angripe, ikke som et løfte om ikke å binde ham. Gamle løfters mening endres ikke.

## Neste designarbeid etter rettingene

Prøvene begrunner at vi fjerner feilaktige hindringer før mer innhold. De beviser ikke at spillet nå er gripende. Neste avgrensede forløp skal ta egne spillerideer fra Kevin gjennom Witness til Echo, med særlig oppmerksomhet på om svarene faktisk reagerer på sosial ombestemmelse og gir en grunn til å fortsette. Ingen ny generell ønskeliste eller flere rom bare for lengdens skyld. LD12–LD14 kan vurderes fra eksplisitt merkede simulerte funn; menneskeprøver og fysisk enhetskontroll holdes som separat uutført validering.

## Kontroll og publisering

Publisert kilde **32cadea**, deployment **dpl_HHNxXzGmyfjsbg7UFv7nw1rHFL6c**, på [prøveåpningen](https://delveworn.app/living-dungeon/opening). Vercel bekreftet READY med kompilering og TypeScript; promotering er bekreftet. De nye mekanikkene gjelder opening v16. Vanlig/historisk reise beholder sine regler og lagringsnøkler. Kvoter, modeller og Marin er uendret.

- Samlet Journey-kontroll: **745/745** bestått, ingen utelatt. Den siste låneavgrensningen og to nye fangede svar ble deretter kontrollert i **14/14** fokuserte tester (delvis overlapp, ikke 14 ekstra uavhengige egenskaper).
- Lokal nettleserkontroll: **12/12** på Chromium og emulert iPhone/WebKit. De siste to viser det faktiske sammensatte svaret bilde for bilde: frigjøring, nøkkelretur, Garys egen tilnærming, portåpning, deretter replikken. Ingen dobbel utførelse ved replay/reload; seks gamle lagringsplasser består.
- **18 historiske verdens-/minnepar er identiske**. De syntetiske lagringene dekker v4, v11 og v15 med rå og arkivert historikk. Ytterligere testsjekker beskytter allerede gyldige v16-handlinger.
- TypeScript og målrettet lint består. Kandidatens avgrensede feilloggsøk returnerte ingen feiloppføringer; dette er ikke en kapasitetsgaranti.
- Ekte etterkontroll: **2 forespørsler  / 2 provider-kall  / 0 TTS**. Sverdforsøket godtatt som bold; faktisk kast 16 lyktes. Hele nøkkel/redning/retur/Gary-port-sekvensen ble tolket safe under det allerede vunne samtykket; faktisk kast 25. Samlet spillerprøve: **12 forespørsler /13 provider-kall  / 0 TTS**. Prøverammen er lukket. Svarene finnes som medfølgende fixtures for gratis regresjon.
- Offentlig etterkontroll: **12/12** består på delveworn.app (seks desktop og seks emulert iPhone; ingen retry, ingen betalte kall). Domenet er kontrollert mot riktig deployment. Typekontroll med de siste fangede regresjonene består. Ekte brukerlagringer ble ikke lest eller endret.

Tre testfaner og den lokale proxyen er avsluttet. En tidlig race mellom eksport og bygg opprettet et tomt testprosjekt; dette er slettet, og berørte aldri produksjonsdomenet. Det faktiske bygget brukte den komplette eksporten med kontrollert prosjekttilknytning. Se `deployment-note.md`.

Skjermbilder: [kort mobilsvar](mobile-receipt.png), [sverd som verktøy](mobile-sword.png), [planker som splintres](desktop-planks.png). Fysisk iPhone, mikrofon, hørbar Marin, VoiceOver og menneskelige førstegangsspillere er **uutført**.
