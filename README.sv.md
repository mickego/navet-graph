# Navet Graph 1.7.0

[English](README.md)

Eget diagramkort för Home Assistant. 38 diagramtyper, 12 teman, visuell editor på svenska, inga beroenden.

**Fullständig guide (svenska och engelska):** Navet Graph i sidomenyn → fliken **Guide**.

## Installera med HACS
HACS → ⋮ → Anpassade arkiv → lägg till det här repot som **Integration** → ladda ner **Navet Graph** → starta om Home Assistant → lägg till integrationen.

## Installera manuellt
1. Kopiera mappen `custom_components/navet_graph` till `/config/custom_components/` (t.ex. med Samba eller File editor).
2. Starta om Home Assistant.
3. Inställningar → Enheter och tjänster → Lägg till integration → **Navet Graph**.
4. Ladda om webbläsaren (Ctrl+F5). I appen: stäng och öppna den igen.
5. Redigera en dashboard → Lägg till kort → **Navet Graph**.

## Lägga till grafer
- **Sidomenyn → Navet Graph:** välj diagram, ställ in, tryck "Lägg till på dashboard".
- **Från en dashboard:** Lägg till kort → sök "Navet". Varje diagramtyp är ett eget kort.

## Språk / Language
Svenska och engelska. Följer Home Assistants språk. Kan väljas på Navet Graph-sidan (per webbläsare) eller per kort med `language: en`.

**English:** copy `custom_components/navet_graph` to `/config/custom_components/`, restart, add the **Navet Graph** integration, reload the browser. Open **Navet Graph** in the sidebar.

## Nytt i 2.1
Dra och släpp för att placera kontroller, och rullgardiner för knappåtgärder.

## Nytt i 2.0: kontroller
`controls:` lägger på/av-knappar, reglage och knappar ovanpå valfritt diagram. Se guiden.

## Nytt i 1.9: fingerzoom, tryckåtgärder och card-mod
Nyp för att zooma. `tap_action`, `hold_action` och `double_tap_action` fungerar som i Home Assistants egna kort. card-mod fungerar utan `!important`.

## Nytt i 1.8
Sex nya diagramtyper: flöden (Sankey), vindros, kompass, år mot år, dygnsprofil och lådagram.

## Nytt i 1.7: händelser överallt
Händelser fungerar i alla diagramtyper. Diagram utan egen händelsemarkering får en händelserad under sig (`events_hours` styr hur långt bakåt, standard minst 24).

## Nytt i 1.6: entiteter som gränser
`min`, `max`, `target`, `alert_above` och `alert_below` kan vara en siffra, en entitet (`sensor.x`) eller ett attribut (`climate.x.max_temp`).

## Nytt i 1.4: styr rörelserna

Under fliken **Bild**, rubriken **Rörelser och hastighet** (levande diagramtyper):

| YAML | Betydelse | Standard |
|---|---|---|
| `rpm_min` | Varv/min strax över lägsta värdet | 0 |
| `rpm_max` | Varv/min vid högsta värdet (högst 1500) | vindsnurra 62, egen bild 76 |
| `spin_reverse` | Snurra moturs | false |
| `anim_speed` | Fart på vågor, bubblor och gungning (%) | 100 |
| `anim_strength` | Hur stora rörelserna är (%) | 100 |
| `anim_bubbles` | Mängd bubblor (%) | 100 |
| `anim_response` | Hur snabbt kortet följer ett nytt värde (%) | 100 |

Vid lägsta värdet står rotorn alltid stilla. För en `fan`-entitet: sätt seriens attribut till `percentage`.

## Nytt i 1.3
**Levande diagram:** ölglas (11 drycker), termometer, trädgren, batteri, planta, glödlampa, vindkraftverk och egen bild.
**Datadiagram:** trädkarta, vattenfall, målstapel.
**Funktioner:** larmeffekt, tryck för att slå av/på, "Testa värde" i byggaren.

```yaml
type: custom:navet-graph-card
chart_type: glass
liquid: beer
min: 0
max: 100
entities: [sensor.din_sensor]
```

### Egna bilder och Gemini
Välj diagramtypen **Egen bild** och öppna fliken **Bild**.
1. Välj motiv. Prompten visas och kan ändras innan den skickas.
2. Fyll i din API-nyckel och tryck **Skapa bild**.
3. Justera vridpunkt eller fyllområde så att det passar just din bild. Använd "Testa värde".

Gemini ger stillbilder. Animationen görs av kortet. Enfärgad bakgrund tas bort automatiskt.
Du kan även ladda upp egna bilder, t.ex. skapade i Gemini-appen.

## Nytt i 1.2

### Väderprognos
Välj en `weather.`-entitet som serie (eller mallen "Väderprognos 48 h", eller kortet "Navet: Väderprognos").
```yaml
type: custom:navet-graph-card
entities:
  - { entity: weather.hemma, forecast: temperature }
  - { entity: weather.hemma, forecast: precipitation, type: bar, axis: right }
```

### Elkostnad
Energimätare (kWh, med långtidsstatistik) gånger pris, timme för timme.
```yaml
type: custom:navet-graph-card
chart_type: bar
period: day
hours_to_show: 336
entities:
  - entity: sensor.husets_energi
    price: sensor.ditt_elpris   # eller ett fast pris, t.ex. 1.25
    price_add: 0.75             # nät och skatt, kr/kWh
    price_vat: 0                # 25 om priserna är utan moms
```
- Priset läses ur långtidsstatistik, annars ur historiken. Historiken sparas normalt 10 dagar.
- Timmar utan pris räknas inte med, och kortet visar hur många de är.
- `price_vat` läggs på både pris och påslag.
- Prisenheter i öre/kWh och /MWh räknas om till kr/kWh.

### Händelser
Fliken Händelser i editorn, eller:
```yaml
events:
  - { entity: binary_sensor.ytterdorr, name: Dörr }
  - { entity: climate.varmepump, attribute: hvac_action, state: heating }
  - { entity: automation.kvallsbelysning }
```

### Redigera kort
Navet Graph i sidomenyn → Mina kort.

### Larm
Navet Graph → Larm. Skapar en vanlig automation (kräver `automation: !include automations.yaml`, vilket är standard).
Larmet går när värdet passerar gränsen, inte om det redan ligger över när du skapar det.

## Uppgradera
Skriv över mappen, starta om Home Assistant och ladda om webbläsaren. Dina befintliga kort fungerar som förut.

## Alternativ: bara kortet (utan sidan i sidomenyn)
Lägg `navet-graph.js` i `/config/www/` och lägg till resursen `/local/navet-graph.js` som JavaScript-modul.
Använd ett av sätten, inte båda.

## Flytta från ApexCharts
Byt `type: custom:apexcharts-card` till `type: custom:navet-graph-card`.

Det som översätts: `series`, `graph_span`, `header.title`, `span.start`, `group_by`, `type: column/line/area`,
`curve`, `stroke_width`, `transform`, `invert`, `statistics`, `now`, `yaxis` min/max, `data_generator`.

Det som **inte** stöds: `apex_config`, `color_threshold`, `offset`, `experimental`, `all_series_config`.
`data_generator` får `entity, start, end, hass` men inte `moment`.
Ska du redigera ett gammalt kort i den visuella editorn skrivs YAML om till Navet Graphs format. Spara en kopia först.

## Exempel

```yaml
# Elpris idag och imorgon (sensor med attributen raw_today / raw_tomorrow)
type: custom:navet-graph-card
title: Elpris
chart_type: bar
span: today_tomorrow
color_by_threshold: true
thresholds:
  - { value: -100, color: '#22c55e' }
  - { value: 1, color: '#eab308' }
  - { value: 2, color: '#ef4444' }
show: { now_line: true, dim_past: true, min_max: true }
entities:
  - entity: sensor.ditt_elpris
    data_attribute: [raw_today, raw_tomorrow]
```

```yaml
# Temperatur med periodknappar
type: custom:navet-graph-card
title: Temperatur
chart_type: area
theme: aurora
hours_to_show: 48
show: { ranges: true, min_max: true, sun: true, stats: true }
entities:
  - sensor.inne
  - entity: sensor.ute
  - entity: sensor.luftfuktighet
    type: line
    axis: right
```

```yaml
# Netto: sol minus förbrukning, jämfört med igår
type: custom:navet-graph-card
span: today
compare: 24h
entities:
  - name: Netto
    unit: W
    formula: sol - hus
    vars: { sol: sensor.solceller, hus: sensor.husets_effekt }
```

## Värden
- `chart_type`: line, area, bar, scatter, candle, sparkline, stat, gauge, rings, tank, pie, donut, rose, radar, ranking, heatmap, calendar, clock, timeline, histogram, xy, sankey, windrose, compass, yearly, profile, boxplot, glass, thermometer, branch, battery, plant, bulb, windmill, picture, treemap, waterfall, bullet
- `theme`: auto, aurora, neon, glass, midnight, sunset, ocean, forest, retro, ovako, paper, mono
