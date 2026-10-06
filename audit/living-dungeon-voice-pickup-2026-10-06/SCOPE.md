# Tale under innsamling — 6. oktober 2026

Brukerens feil: ved «pick up everything» fullfører rommet innsamlingen før Tilly begynner å lese den faktiske kvitteringen.

## Påvist årsak og retting

Koden ba allerede om tale samtidig med romhandlingen. En kontrollert 5-sekunders PCM-forsinkelse viste at den rundt 3,3 sekunder lange innsamlingen sluttet før første lyd. Dette var ulik oppstartstid for lyd og animasjon, ikke en eksisterende callback etter siste animasjon.

En vellykket innsamling av minst to faktiske løse gjenstander i samme rom holder nå sin første presentasjonsramme til første virkelige PCM-kilde er planlagt for avspilling. Forespørselen sendes straks. Vanlig avtalt Milo-følging mellom innsamlingene inngår. Én eksisterende kort kvittering leses mens rommet spiller innsamlingen; ingen ekstra tale per gjenstand og ingen garanti om presis ord-for-ord-synkronisering.

Ventingen avbrytes ved Stop, lydfeil, manglende lydkontekst eller ti sekunder uten lydstart. Da fortsetter rommet med lesbar kvittering; en avbrutt lyd kan ikke dukke opp senere. Manuell Pause beholdes også når stemmen er klar. Next, Done og Replay er uttrykkelige presentasjonsvalg som kan omgå ventingen. Replay utfører eller lagrer aldri handlingen på nytt.

## Avgrensning

Tilstand og faktisk lagring fullføres én gang før presentasjonen. Ventingen endrer verken turkostnad, overføringsrekkefølge, utfall, eierskap, håndtering av neste køhandling eller gammelt lagringsformat. Bare presentasjonen samordnes. Dialog, gaver, tyveri fra NPC, bygging, reparasjon, skade, rapportering, avbrutte planer og rombytte får ikke denne innsamlingventingen.

Dette reduserer ikke AI-APIets svartid: ved treg lydstart venter første innsamlingsanimasjon kort på lyd. Ingen endring av Marin, modeller, serverruter, kvoter eller automasjon. Ingen virkelige brukerlagringer eller betalende AI-, tale- eller transkripsjonsforsøk. Alle nettleserforløp bruker egne syntetiske profiler og simulerte svar; ekte Web Audio-kilder testes i nettleseren. Fysisk iPhone, faktisk mikrofon, hørbar Marin, VoiceOver og menneskelig innlevelse er uutført.
