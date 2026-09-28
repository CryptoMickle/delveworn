# Inngang og personlige avslutninger – 29. september 2026

Pakke 22 i arbeidsplanen. Spillendring: `4ed69d2`. Publisert på [delveworn.app](https://delveworn.app).

## Resultat

Forsidens Living Dungeon-knapp går direkte til den utvidede reisen for nye spillere. Med bare den tidligere reisen lagret går knappen dit. Med utvidet reise lagret vises en eksplisitt fortsett-knapp; hvis begge finnes, har den tidligere reisen en egen direktelenke. Innlasting, fokus, tilbakevending og lagringshendelser oppdaterer valget uten å gjenspille eller skrive data. En siste sjekk av lagringsplassene ved trykk beskytter mot et foreldet valg. Uleselige verdier regnes fortsatt som eksisterende lagringer; utilgjengelig lagring leder til reisevalg og eksisterende gjenoppretting.

Avslutningen viser hvordan Milo faktisk ble frigjort, konkrete konstruksjoner, kampresultater og rampeløsning, besøkt eller utelatt forsyningsnisje, materialenes siste tilstand, løfter og rapporter. Bare leverte rapporter teller som Echos kunnskap; stoppede og uleverte rapporter merkes særskilt. Tidligere avtalebrudd forsvinner ikke fra historikken. Nisjeøving påstår aldri en redning som skjedde før øvingen begynte.

Mobilens hovedknapp og panel heter «Your ending» etter flukt. Oppsummeringen har utvidbare detaljer, og «Open your full journal» åpner og fokuserer direkte på hele hendelseslisten. Hendelser og ord/råd kan leses i bolker på 20. Ordene holdes adskilt fra faktiske utfall.

## Avgrensning og lagring

Presentasjonen avledes fra validert gjenavspilling og dens faktajournal. Ingen endring i spillregler, tilfeldighet, lagringsformat eller lagringsnøkler. Gamle direktelenker beholder sin reise. Ingen reise migreres eller startes på nytt ved sideåpning. Tillys modell, instruksjon, stemme og avspillingsrekkefølge er uendret.

Dette er en forbedring av inngang og slutt, ikke en ny NPC- eller fysikkmodell. Testene er ikke førstegangstesting med mennesker og dokumenterer ikke 10–20 minutters spilletid. Ingen ny akustisk stemmetest er gjennomført. Fysisk iPhone og VoiceOver gjenstår.

## Kontroller

401 enhetstester består (`unit.log`). De nye testene dekker tre komplette v13-reiser, uriktig replikk/feilet bygg som ikke må bli en bragd, brutt nøkkelavtale, komprimert historikk, øving uten redningshistorie og leverte kontra stoppede/pågående rapporter. Nærværslesing og rutevalg testes uten tilgang til skrivefunksjoner.

Gjennomspillingene bruker faktiske motorhandlinger og kontrollerte vellykkede kast: sosial nøkkellån/retur og reparert rampe; samme redning med nisjematerialer brukt til skjerm og levert konstruksjonsrapport; kamp mot vaktene, Kevins begrensede helsehjelp og avvæpning av Echo. Nettleseren gjenopptar disse validerte reisene og gjennomfører selve flukten. Separate hoved-, øvings- og nisjelagringer kontrolleres før/etter flukt og reload. Det er ikke brukt ekte AI-kall til de nye sluttkontrollene.

Den første kampforventningen antok at Gary overga seg, men gjeldende kampskade beseiret ham. Forventningen ble korrigert mot det faktiske utfallet. Ingen motorendring ble gjort for å få testen til å bestå. Ny avslutningspresentasjon skriver «Gary was defeated» i stedet for en rå helseendring. Første nettleserkjøring hadde samme foreldede forventning; sluttkjøringen bruker den korrigerte testen.

36 lokale nettleserkombinasjoner består i Chromium og iPhone-WebKit (`local-final.log`); de to eksplisitte ekte AI-kontrollene fra forrige pakke er ikke aktivert i denne kjøringen. 20 offentlige nettleserkontroller består (`public.log`). De omfatter direkte inngang med null/én/to lagringer, endringer fra en annen fane, uleselig eller blokkert lagring, tre avslutninger, fokusert full journal, reload og 320/812-visning med 200 % tekst. Offentlige tester bruker egne Playwright-kontekster, aldri brukerens nettleserlagring.

Fire av sluttforløpene ble kjørt på nytt med et strengere krav om synlige utvidede detaljer, fremfor bare tekst til stede i dokumentet; alle fire består (`public-details.log`).

TypeScript, ESLint og produksjonsbygg består (`typecheck.log`, `lint.log`, `build.log`). Skjermbilder fra Chromium og WebKit er visuelt gjennomgått; de offentlige mobilbildene av avslutningen bruker faktisk test-viewport fremfor fullsideskjermbilde. Dette er nettleseremulering, ikke fysisk iPhone-kontroll.

## Publisering

Før endringen: `dpl_5gmbVirPLHdjoPucgtEeAtFxibm5` (`delveworn-h91ht8ui0-crypto-mickle.vercel.app`). Se `production-before.log`.

Endelig utgave: `dpl_HuBD99iGSVzfZd9LpzsVaAWSmwfC`, kandidat `https://delveworn-4qqdujzsb-crypto-mickle.vercel.app`. Kandidaten ble bygget Ready før promotering, og `production-final.log` bekrefter den samme utgaven på domenet. `deploy.log`, `candidate.log` og `promote.log` dokumenterer overgangen.

## Neste leveranse

En avgrenset evaluering av sammenhengende frie ideer med ekte Tilly-svar, etterfulgt av rettelser av faktiske brudd i forståelse eller synlig utfall. Førstegangstesting, fysisk telefon og opplevd talelatens er fortsatt åpne kontrollpunkter. Se oppdatert arbeidsplan.
