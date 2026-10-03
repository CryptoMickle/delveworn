# Prøvevariantens lagring og tilbakeføring

Den nye prøveinngangen `/living-dungeon/opening` bruker `OPENING_SAVE_KEY` og versjon 16. Hovedreisen og alle historiske nøkler beholder sine versjoner. Ingen eksisterende reise importeres automatisk i prøvevarianten. Ugyldig eller feilplassert data blir liggende urørt i sin opprinnelige lagringsnøkkel. Når dataene er tilgjengelige, gir «Download original saved data» en separat kopi av den opprinnelige teksten uten tolking eller omformatering. «Download this visit» eksporterer bare den midlertidige reisen som vises; den gjenoppretter ikke originaldataene. Hvis nettleseren nekter tilgang til selve lagringen, kan spillet heller ikke tilby originalkopien. Kontroll av disse eksportene dokumenteres separat i RESULTAT.md.

Ved en feil etter at noen har brukt prøvevarianten:

1. Behold versjon 16-leseren, reglene og journalformatet. Fjern eller skjul tilbudet om nye prøvereiser i en rettingsutgivelse ved behov.
2. Rett feilen i samme versjonsgren dersom det er en presentasjonsfeil; frys historisk regelbetydning hvis nye regler må innføres.
3. Kontroller den innfangede syntetiske lagringen og eksisterende historikkregresjoner før ny publisering.
4. Ikke promoter fase-1-bygg `3f64e3c` som en generell rollback etter v16-bruk: det bygget mangler den nye leseren. Det er tillatt å bruke gammel presentasjon i en ny utgivelse som fortsatt kan lese v16.

Ingen faktisk brukerlagring er hentet eller endret i dette arbeidet. Lokal lagring innebærer fortsatt at enhet/nettleser og eksportfil må bevares. Dette dokumentet er en driftsprosedyre, ikke bevis på gjennomført fysisk enhetsgjenoppretting.
