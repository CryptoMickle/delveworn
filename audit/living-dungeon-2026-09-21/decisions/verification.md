# Kontrollbevis — spillvalg, 22. september

Kode: `e52d43c`.

- `unit.log`: 417/417 spill-, kontrakt-, lagrings- og integrasjonskontroller. `unit-initial.log` dokumenterer første kjøring med syv forventninger som fortsatt krevde versjon 5; de er oppdatert til versjon 6, og nye migreringskontroller er lagt til.
- `types.log` og `lint.log`: uten feil.
- `desktop.log`: 22 bestått; én ekspedisjonskjøring mistet en ugodkjent plan mens utviklingssiden ble oppdatert under kjøringen.
- `expedition-rerun.log`: full ekspedisjon, Echo og fortsettelse bestått uten oppdatering av hovedklienten underveis.
- `mobile.log`: 10 bestått; to inspeksjonstester forventet fortsatt den gamle vaktbeskrivelsen.
- `mobile-rerun.log`: begge inspeksjonstestene består med beskrivelsen av den nye, faktiske vaktreaksjonen.
- `decisions-final.log`: begge nye beslutningsforløp kontrollert på PC, Android og liten iPhone, 6/6. Omfatter egen sammensatt redning, direkte redning, forventet og faktisk helse, lagret minne, endret grense, rapportvisning og adskilte/valgbare figurer på samme celle.

Alle 35 opprinnelig planlagte kombinasjoner har dermed et bestått sluttresultat. De seks beslutningskontrollene er dessuten gjentatt etter den siste justeringen av figurplassering og laptoprulling.

Visuell kontroll i integrert nettleser: `desktop-report-trail.png` og `mobile-report-trail.png`. Lave laptopvinduer var del av kontrollen, også ved 720 pikslers høyde. Mobilkontroller bruker isolerte testlagringer. Brukerens produksjonsekspedisjon endres ikke av dem.

Produksjon `dpl_CAMaogH95ZDYd7ddMNRe9bxMBnhv` er Ready og aliaset `delveworn.app` er verifisert. Publisert kode: `e52d43c`. Vercel-bygget besto.

Den ekte AI-forespørselen i tutorialen var: “Put out the lantern, distract Gary with the bell, hide, then free Milo. Do not attack.” Rook foreslo lys → lyd → skjul ved alkoven → frigjøring. Forslaget var på 17 turer med helse 40 → 37 og energi 16 → 14. Etter godkjenning var Milo fri på tur 17, med nøyaktig 37 helse og 14 energi. AI-en valgte en ekstra tur via dekningen, så dette var ikke den billigste tilgjengelige løsningen; kostnaden var synlig før godkjenning. Se `production-ai-plan.txt`, `production-ai-result.txt` og skjermbildet. Ingen nettleserfeil ble rapportert i denne kontrollen.


Hovedspillet er lest i produksjon uten spillhandlinger: den eksisterende ekspedisjonen åpnet på kammer 1, tur 13, Milo fri, 40 helse og 14 energi, med «Saved on this device». Rooks nye oppfølging stemte med den faktiske distraksjonsredningen. Se `production-main.txt`. Tutorialen er lastet på nytt fra starten etter AI-kontrollen.
