---
name: tip-film
description: Gebruik wanneer Furkan films wil maken of herschrijven bij de tips van de dag ("films voor eiwit", "maak een film bij deze tip", "verwerk de keuring", "volgende ronde films"). Schrijft per artikel de `film:` (formaat v2, vertelvormen) onder de tips in content/tips/<slug>.yaml volgens Carve-AI ADR-128, controleert met pnpm wiki:films en verwerkt notities uit de keuring.
---

# Films bij de tips van de dag (formaat v2)

Een film is geen video maar data: één vertelvorm met ingevulde vakjes onder een tip, die de app met
één engine afspeelt (Carve-AI `docs/decisions/ADR-128-tipfilm-vertelvormen-en-props.md`, die ADR-121
deels vervangt). Jij schrijft wát er uitgelegd wordt. Hoe het eruitziet (kleur, beweging, timing)
beslist de engine. Zet dus nooit iets over vorm in de data.

**v1 (scènes) bestaat niet meer.** Een film met `v: 1` of `scenes:` krijgt van `pnpm wiki:films` de
melding dat hij herschreven moet worden. Vertaal hem niet scène voor scène: kies een vorm en begin
bij de vraag hieronder.

## Werkwijze

1. **Eén artikel per ronde.** Lees `content/wiki/<categorie>/<slug>.md` helemaal, en alle tips in
   `content/tips/<slug>.yaml`. Films van één onderwerp mogen elkaar niet herhalen.
2. **Sorteer elke tip met één vraag: "wat doe je hierna anders?"** (ADR-128 §5b). Elke film laat
   zien hoe het nu gaat en hoe het gaat als je de tip volgt, en die draai is verplicht. Heeft de tip
   daar geen antwoord op, dan is het een weetje: schrijf een `kort` film of geen film.
3. **Kies de vorm** (hieronder). Past geen vorm die de app kent, dan wordt het `kort` of geen film.
   Verzin geen vorm: de lint weigert alles behalve `mechanisme` en `kort`.
4. **Verwerk eerst de notities.** Staat er bij een film `review_note:`, dan is hij in de keuring op
   "aanpassen" gezet. Herschrijf hem met die notitie en haal `review_note` en `reviewed` weg.
5. **Schrijf de film** onder `    film:` bij de tip (voorbeeld hieronder), in alle zeven talen
   (`en nl de es fr pt tr`).
6. **Controleer:** `pnpm wiki:films <slug>`. Los elke fout op tot hij groen is.
7. **Niet zelf goedkeuren.** Zet nooit `reviewed:`. Dat doet `pnpm wiki:film-reviews --write`
   na de keuring op Furkans toestel.
8. **Daarna:** `pnpm sync-wiki --tips --write`. De films gaan als draft naar de keuring in de app
   (Instellingen, Admin, Films keuren).

## Welke vorm

| Vorm | Wanneer | Wat je invult |
|---|---|---|
| `mechanisme` | Iets volgt een curve door de tijd: een hoeveelheid die na een tijdstip halveert (cafeïne) | `start`, `curve` (halfwaarde), `van`, `moment`, `draai`, vier zinnen |
| `kort` | Alles wat in geen vorm past, maar wel een punt heeft | haak, payoff, `sub`, `bewijs`, en waar het kan voor en na: `dacht`, `klopt`, zinnen `aanloop` en `uitkomst` |

De andere vormen uit ADR-128 (`experiment`, `verdelen`, `opbouw`, `plafond`) zijn nog niet in de app.
Een film in zo'n vorm speelt daar als `kort` en is voor de lint een fout. Wacht tot ze gebouwd zijn.

Gebruik `mechanisme` alleen als het artikel écht een startwaarde en een halfwaardetijd geeft, allebei
met een eigen citaat. Anders `kort`.

## Wat er in staat

- `v: 2`, `vorm`, `categorie` (`cafeine`, `slaap`, `eiwit`, `training`, `stappen`: bepaalt alleen de kleur).
- `haak`: de vraag of de bewering, **max 10 woorden**. Bij een mythe-tip is het de bewering en
  staat er `mythe: true`.
- `payoff`: wat je doet, **max 8 woorden**. `sub`: een regel eronder, **max 10 woorden**, mag weg.
- `prop`: de naam van het hoofdobject in de propbibliotheek (`coffee-cup`), nooit een bestandsnaam.
- `zinnen` bij mechanisme: `werkt`, `halveert`, `moment` en `draai`, alle vier verplicht,
  **max 8 woorden per zin** (geteld na het invullen van de plekhouders).
- `zinnen` bij kort: `aanloop` (optioneel, de zin vóór de draai) en `uitkomst` (verplicht als er
  voor en na is), **max 8 woorden**.
- `moment.label`: **max 2 woorden**, per taal.
- Hooguit **één `*kernwoord*`-stuk** per tekst. Geen em-dash, geen markdown, geen "Zo kun je".
- Duits, Frans, Spaans en Portugees krijgen een of twee woorden speling op elke grens; meer niet.

## Getallen: vakjes en plekhouders

Een getal staat één keer, als vakje. Een getal dat de vorm uitrekent schrijf je niet maar noem je met
een plekhouder: `{moment}` (wat er over is op het moment, vanaf `van`) en `{draai}` (idem, maar
vanaf `draai.van`). Andere plekhouders bestaan niet.

`lintFilm` rekent na wat de app toont (`niveau = start * 0.5 ** ((uur - begin) / halfwaarde)`) en
weigert een getal in haak, payoff, sub of zinnen dat niet te verklaren is als:

- een vakje (`start.waarde`, `curve.uur`),
- een uitkomst: `{moment}`, `{draai}`, of het verschil `moment.om` min `draai.van` (de "9 uur" in de payoff),
- een kloktijd uit `van`, `moment.om` of `draai.van` (16:00 telt als 16, en op een 12-uursklok als 4),
- of een getal in een van de citaten van de film.

## Bronnen en citaten

Elk vakje met een getal (`start`, `curve`, bij `kort` het `bewijs`) krijgt:

- `ref`: het nummer van de bron in de `sources` van het artikel (volgorde in de frontmatter, vanaf 1).
  Kies de bron die de bewering in de tekst draagt (het `[n]` erachter).
- `bron`: een **letterlijk** citaat uit het artikel waarin het getal van dat vakje staat. Markdown en
  `[3]` mogen weg; verder letterlijk. Twee citaten mogen, gescheiden door " … ".

Een getal dat je zelf uitrekent (80 × 1,6) mag alleen als het artikel die som zelf maakt. Staat het
er niet, dan zoek je een ander getal of schrijf je geen film. Verzin nooit een getal of een citaat.

Getallen schrijf je in `vakjes` Engels (`1.6`); in de zinnen en teksten per taal zoals die taal ze
schrijft (`1,6` in het Nederlands). De lint leest beide.

De sync maakt van de refs voetnoten (auteur, jaar, tijdschrift) en haalt de citaten uit de
gepubliceerde film; in de keuring zie je ze wel.

## Voorbeeld: mechanisme

```yaml
  - key: halfwaardetijd
    kind: fact
    en: { ... }
    film:
      v: 2
      vorm: mechanisme
      categorie: cafeine
      prop: coffee-cup
      haak:
        en: "Your 6 pm pre-workout is *still up* at bedtime."
        nl: "Je pre-workout van 18:00 drinkt *vannacht* nog mee."
        # ... de, es, fr, pt, tr
      zinnen:
        werkt:    { en: "Your dose goes *into your blood.*", nl: "Je dosis gaat je *bloed* in.", ... }
        halveert: { en: "After *5 hours,* half is gone.", nl: "Na *5 uur* is de helft eruit.", ... }
        moment:   { en: "Bedtime: still *{moment} mg* in you.", nl: "Bedtijd: nog *{moment} mg* in je bloed.", ... }
        draai:    { en: "Take it 13.2 hours earlier? Then *{draai} mg.*", nl: "Neem hem 13,2 uur eerder? Dan *{draai} mg.*", ... }
      vakjes:
        start:
          waarde: 200
          eenheid: mg
          ref: 1
          bron: "A half-life of 5 hours means that a 200 mg pre-workout at 6 pm still leaves about 100 mg in your blood at 11 pm"
        curve:
          soort: halfwaarde
          uur: 5
          ref: 1
          bron: "A half-life of 5 hours means that a 200 mg pre-workout at 6 pm still leaves about 100 mg in your blood at 11 pm"
        van: "18:00"
        moment:
          om: "23:00"
          label: { en: bedtime, nl: bedtijd, ... }
        draai:
          van: "09:48"        # 23:00 min 13,2 uur: de afstand die het artikel noemt
      payoff:
        en: "Stop *13.2 hours* before bed."
        nl: "Stop *13,2 uur* voor je slaapt."
      sub:
        en: "That is the gap for a standard pre-workout."
```

## Voorbeeld: kort

```yaml
    film:
      v: 2
      vorm: kort
      categorie: eiwit
      haak:   { en: "How much protein *at once?*", nl: "Hoeveel eiwit *in één keer?*", ... }
      payoff: { en: "Aim for *20–40 g* per meal.", nl: "Neem *20–40 g* per maaltijd.", ... }
      vakjes:
        bewijs:               # alleen nodig als haak, payoff of sub een getal noemt
          ref: 3
          bron: "plateaus at 20–40 g of protein per meal"
```

`film:` staat op vier spaties, de inhoud op zes. `film-reviews.ts` rekent op die inspringing.

## Kort met voor en na (ADR-128, aanvulling 2026-11-09)

Schrijf dit bij elke korte film waar een "wat je dacht" bestaat. De app laat dan "Wat je dacht: …"
zien, streept het bij de draai door en zet "Wat klopt: …" op zijn plek. Drie regels, van Furkan:

1. **De uitkomst is een gewone zin met het getal als kernwoord.** "Een gewoonte kost *zo'n 2 maanden.*",
   niet "59–66". Lees hem los: zegt hij wat er gevonden is en of dat goed nieuws is?
2. **Voor en na zijn twee korte regels.** `dacht` en `klopt` zijn platte tekst (geen `*`), **max 5
   woorden**, zonder label: de app zet "Wat je dacht:" en "Wat klopt:" ervoor. Ze moeten naast elkaar
   te lezen zijn: dezelfde soort ding ("21 dagen" / "59 tot 66 dagen", "minder buikvet" / "zelfde buikvet").
3. **De film eindigt op wat je doet.** De payoff is een handeling, niet nog een keer de uitkomst.

`dacht`, `klopt` en `zinnen.uitkomst` horen bij elkaar: alle drie of geen. Geen "wat je dacht" (een
feit dat niemand anders dacht)? Laat ze dan alle drie weg; de film speelt dan als kale korte film.
Elk getal in `dacht`, `klopt`, `aanloop` en `uitkomst` staat in het citaat van `bewijs`, net als in de
haak. Zeg niet meer dan de bron: "niet minder buikvet" als de studie geen afname vond, niet "precies hetzelfde".

```yaml
    film:
      v: 2
      vorm: kort
      categorie: training
      mythe: true
      haak:   { nl: "Een gewoonte duurt *21 dagen.*", ... }
      dacht:  { nl: "21 dagen", ... }
      klopt:  { nl: "59 tot 66 dagen", ... }
      zinnen:
        aanloop:  { nl: "*20 studies* keken hoe lang het duurt.", ... }
        uitkomst: { nl: "Een gewoonte kost *zo'n 2 maanden.*", ... }
      payoff: { nl: "Plan *2 tot 5 maanden*, geen 3 weken.", ... }
      sub:    { nl: "Een dag missen maakt niets uit.", ... }
      vakjes:
        bewijs:
          ref: 1
          bron: "…"
```

## Met agents (veel films tegelijk)

1. **Eén agent per artikel**, zodat de films van één onderwerp elkaar niet herhalen en twee agents
   nooit in hetzelfde bestand schrijven.
2. De agent leest deze skill, het artikel en de tips, schrijft de films en draait
   `pnpm wiki:films <slug>` tot het groen is. Hij zet nooit `reviewed:` en raakt geen ander
   bestand aan dan `content/tips/<slug>.yaml`.
3. **Steekproef door Claude** in de hoofdsessie: per artikel minstens één film helemaal nalezen op
   toon (gewoon Nederlands, geen AI-tells), op feiten en of de draai echt iets laat zien.
4. `pnpm wiki:film-corpus` (zet alle films in het testcorpus van de app) en
   `pnpm sync-wiki --tips --write` (drafts naar de keuring).
5. Furkan keurt in de app; daarna `pnpm wiki:film-reviews --write` en weer de sync.

Het corpus hoort bij elke ronde: `TipFilmCorpusTests` in de app speelt elke film en wordt rood als
de engine of het formaat een film breekt.
