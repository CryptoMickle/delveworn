# Living Dungeon – malte rom i hele spillet

Dato: 21. september 2026. Videreføring av den godkjente romprototypen.

## Levert

- Ny romvisning i alle eksisterende rom og alle fem tutorialleksjoner. Det klassiske brettet finnes fortsatt i sammenligningsprototypen.
- Fire malte rombakgrunner: steinrom, arkiv, overgrodd sisterne og tribunal/Echo. Flere romfamilier deler miljøkunst; hindringer, mekanismer, figurer og regler følger hvert rom.
- Sammenhengende malte hindringer følger faktiske veggposisjoner. Figurer og vegger sorteres etter dybde; navn vises over figurene slik at bossen ikke skjuler andre navn.
- Riktige identiteter: Milo, Kevin, Nell, hver navngitte vakt, vitner og Echo. Ingen generell Milo/Gary-merking utenfor deres egne rom.
- Siktlaget er valgfritt. Vitne- og bossleksjonene starter med det på. Stiplede fiolette linjer viser mulige rapportveier, heltrukne linjer en rapport som venter på levering. Linjene fjernes når forbindelsen lukkes.
- Farlige gulvfelt, bossens egenskaper og effekter for blant annet Storm, angrep, distraksjon og frigjøring vises i den nye scenen.
- Oversikt og nærvisning på mobil. Sveip/rull i nærvisningen; behold knapp for hele rommet. Bevegelse og planavspilling er roligere, og innstillingen for redusert bevegelse respekteres.
- Inspeksjon og beslutninger står i samme kolonne, med separate kort for valgt objekt og gjeldende oppgave. Hovedspillet har én godkjenning av planen. Ressursforhåndsvisningen viser før/etter og lar spilleren åpne den lengre forklaringen.
- Treffområdene følger de større figurene, slik at ansikter kan velges uten at gulvet bak får klikket. Ved flere personer på samme sted får spilleren velge hvem som menes.

Regler, lagringsformat, AI-kontrakt og kapitlenes rekkefølge er uendret. Dette er fase 2; nye strategivalg og seksroms-ekspedisjonen kommer senere.

## Kontroll

409 enhetstester passerer. Typekontroll og lint passerer. Nettleserkontrollene dekker PC, Android og liten iPhone, inkludert hele tutorialen, lagring/gjenopptakelse, tastatur/berøring, planlegging, AI-feil og sene AI-svar. Hele ekspedisjonen til og gjennom Echo samt fortsettelsen er kjørt på PC.

Tidlige testkjøringer brukte gamle forventninger om bakgrunnsbaner, automatisk siktvisning og et gulvpunkt nå dekket av den større spillerfiguren. Forventningene er oppdatert til den avtalte visningen, gulvtesten bruker et fritt gulvfelt, og en egen kontroll trykker på det malte ansiktet. De berørte kontrollene er kjørt på nytt på alle tre skjermtypene: 9 av 9 passerer. Hele ekspedisjonen og oppgaveveiledningen passerer i den separate sluttkontrollen.

Loggene ligger i `audit/living-dungeon-2026-09-21/room-rollout/`. Brukertest med fem nye spillere gjenstår; automatiske tester beviser ikke forståelse eller underholdningsverdi.

## Grafikk

De tre nye bakgrunnene ble laget med det innebygde image_gen-verktøyet og samme tomme gulv som prototypen. Originalbildene er beholdt. Produksjonsfilene ligger i `frontend/public/living-dungeon/`:

- `archive-room-v1.webp`
- `overgrown-room-v1.webp`
- `echo-room-v1.webp`

Fullstendige prompter: [art-prompts.md](audit/living-dungeon-2026-09-21/room-rollout/art-prompts.md).

## Neste prioritet

1. Gi spilleren to eller tre tydelig forskjellige hensikter/kostnader i samme rom, og la hen sette sammen handlingene.
2. La Rook kommentere det konkrete valget og huske en erfaring spilleren kjenner igjen.
3. Forklar fiendens læring med den faktiske kjeden: handling, vitne, rapport og forberedelse.
4. Bygg en kort ekspedisjon der disse forskjellene gir to ulike veier til Echo.

## Publisering

Publisert til [delveworn.app/living-dungeon](https://delveworn.app/living-dungeon) og [tutorialen](https://delveworn.app/living-dungeon/tutorial).

- Kode: `b79d95d`.
- Produksjon: `dpl_2VK4Zc1gnZ9ef4i66aM2V7duxJ92`, status Ready, alias delveworn.app kontrollert.
- Uforanderlig adresse: https://delveworn-158a5yz47-crypto-mickle.vercel.app
- Ekte AI-forespørsel gjennom tutorialen på delveworn.app returnerte en godkjennbar plan: slukke lys, lage lyd med bjellen, frigjøre Milo. Forhåndsvisning: 40 → 40 helse, 16 → 14 energi. Planen ble deretter godkjent og gjennomført: Milo fri, 40/40 helse og 14 energi, som forespeilet. Ingen nettleserfeil observert ved denne kontrollen.

