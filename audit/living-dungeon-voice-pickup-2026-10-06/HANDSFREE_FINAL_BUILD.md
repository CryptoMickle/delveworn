# Continuous Voice play — final local build

Next production build ID: `yjJI7tfeUMAvNoyuE3Eqe`. Lokal Next på port 3100 via privat TLS på port 3443. Ingen publisering.

4/4 målrettede nettlesertilfeller bestått: ny fem sekunders forsinket PCM-test og eksisterende avbrytelsestest ved tale-start, hver i `desktop-chromium` og `small-iphone-webkit`.

Ny test bruker `loan` + `rescue` + vanlig Milo-følging, med faktiske løse pickups av vannkannen og bjellen. Motorens samlede uholdte presentasjon varer 3,953 s, kortere enn den påførte lydforsinkelsen. Målingen starter når planleggingsforespørselen sendes; derfor inkluderer målt lydstart også lokal planlegging og presentasjonsforberedelse.

| Profil | Første tale-sample | Ferdige pickups ved lydstart | Andre pickup ferdig |
| --- | --- | --- | --- |
| desktop-chromium | 5.898 s | 0 | 9.829 s |
| small-iphone-webkit | 5.794 s | 0 | 9.764 s |

Begge profiler verifiserte:

- Nøyaktig én planleggingsforespørsel, én TTS-forespørsel og én lagring av den autoriserte handlingen.
- Hele lagringen samsvarer med motorens faktisk løste forslag og staged scene-posisjoner; alle objekter og øvrige verdensfelt samsvarer etter gjenoppretting.
- Vannkannen og bjellen bæres av spilleren, mens Gary fortsatt har nøkkelen.
- Alle syv andre lagringsplasser forblir urørt.
- Samme mikrofon forblir aktiv: én oppstart, null stopp og ett klikk frem til kontrollene er fullført. Den går tilbake til `Listening` og tar imot en ny syntetisk ytring uten klikk eller ny forespørsel om lyd.
- Tale-start avbryter pågående lyd; `Stop` og gjentakelse utfører ikke den lagrede handlingen på nytt.

Rå klokker og skjermbilder: `browser-final-build-handsfree/`. Testlogg: `HANDSFREE_FINAL_BUILD.log`. Egen testfil passerer ESLint.

Mikrofon, transkripsjon, planlegging og PCM er syntetiske eller mockede. AudioBufferSourceNode bruker nettleserens opprinnelige avspilling. Tillys mono én-sample 24 kHz-unlock identifiserer riktig lydkontekst, slik at ambient-lyd ikke regnes som tale. Dette er ikke en fysisk mikrofon-, akustisk-, Marin- eller iPhone-enhetstest.
