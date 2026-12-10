# Navet Graph

Modern, animated charts for Home Assistant: a custom integration with a dashboard card, a visual editor and its own sidebar page. A fresh alternative if you are looking to replace the ApexCharts card.

[Svenska](README.sv.md)

![Data charts](docs/charts.png)

![Living charts](docs/living.png)

*Screenshots show sample data.*

## Features

- **38 chart types** and **12 themes**
- **Visual editor**, no YAML required. Every chart type also appears as its own card in the card picker
- **Living charts:** beer glass, thermometer, tree branch, battery, plant, light bulb, wind turbine and your own picture
- **Your own pictures**, uploaded or created with Google Gemini (optional), animated by the card
- **Weather forecasts**, **electricity cost**, **events** and **alarms** with phone notifications
- Limits (`min`, `max`, `target`, alerts) can be numbers **or entities**
- English and Swedish, with a **built-in guide**
- No external JavaScript dependencies

## Installation

### HACS (recommended)

1. HACS → ⋮ → **Custom repositories** → add this repository as type **Integration**.
2. Download **Navet Graph** and restart Home Assistant.
3. **Settings → Devices & services → Add integration → Navet Graph**.
4. Hard-refresh the browser (Ctrl+F5), or close and reopen the app.

### Manual

Copy `custom_components/navet_graph` to `/config/custom_components/`, restart, then follow steps 3 and 4 above.

### Card only (no sidebar page)

Copy `navet-graph.js` to `/config/www/` and add `/local/navet-graph.js` as a JavaScript module resource. Use either this or the integration, not both.

## Getting started

- **Sidebar → Navet Graph:** pick a chart, set it up and press **Add to dashboard**.
- **From a dashboard:** Add card → search **Navet**.
- **Full documentation:** Navet Graph in the sidebar → **Guide** tab. The sidebar page is for administrators.

## Chart types

| Group | Types (`chart_type`) |
|---|---|
| Over time | `line` `area` `bar` `scatter` `candle` `sparkline` `stat` |
| Current value | `gauge` `rings` `tank` `radar` `bullet` |
| Distribution | `pie` `donut` `rose` `ranking` `treemap` `waterfall` |
| Patterns | `heatmap` `calendar` `clock` `timeline` `histogram` `xy` |
| Flows, wind, spread | `sankey` `windrose` `compass` `yearly` `profile` `boxplot` |
| Living | `glass` `thermometer` `branch` `battery` `plant` `bulb` `windmill` `picture` |

Themes (`theme`): `auto` `aurora` `neon` `glass` `midnight` `sunset` `ocean` `forest` `retro` `ovako` (Steel) `paper` `mono`

## Examples

```yaml
# Energy flow (Sankey)
type: custom:navet-graph-card
chart_type: sankey
source: statistics
period: hour
hours_to_show: 24
entities:
  - {entity: sensor.solar_energy, flow_from: Solar, flow_to: House}
  - {entity: sensor.grid_energy, flow_from: Grid, flow_to: House}
  - {entity: sensor.charger_energy, flow_from: House, flow_to: Car}
```

```yaml
# Wind rose from a weather entity, last 7 days
type: custom:navet-graph-card
chart_type: windrose
hours_to_show: 168
entities: [weather.home]
```

```yaml
# Temperature with range buttons
type: custom:navet-graph-card
title: Temperature
chart_type: area
theme: aurora
hours_to_show: 48
show: { ranges: true, min_max: true, sun: true, stats: true }
entities:
  - sensor.indoor
  - sensor.outdoor
  - entity: sensor.humidity
    type: line
    axis: right
```

```yaml
# Weather forecast
type: custom:navet-graph-card
entities:
  - { entity: weather.home, forecast: temperature }
  - { entity: weather.home, forecast: precipitation, type: bar, axis: right }
```

```yaml
# Electricity cost per day (the energy meter needs long-term statistics)
type: custom:navet-graph-card
chart_type: bar
period: day
hours_to_show: 336
entities:
  - entity: sensor.house_energy
    price: sensor.electricity_price   # or a fixed price, e.g. 1.25
    price_add: 0.75                   # grid fee and tax per kWh
    price_vat: 0                      # 25 if prices exclude VAT
```

```yaml
# A fan that spins with its speed, with events below
type: custom:navet-graph-card
chart_type: windmill
rpm_min: 60
rpm_max: 600
entities:
  - { entity: fan.living_room, attribute: percentage }
events:
  - { entity: binary_sensor.front_door, name: Door }
```

```yaml
# Limits taken from entities
type: custom:navet-graph-card
chart_type: battery
min: input_number.low_limit
max: sensor.peak_power
entities: [sensor.power]
```

## Controls

Put on/off switches, sliders and buttons on top of any chart (position in percent):

```yaml
controls:
  - {type: toggle, entity: switch.fan, x: 85, y: 12}
  - {type: slider, entity: fan.living_room, x: 50, y: 92, width: 60}
  - {type: button, name: Boost, x: 15, y: 12, tap_action: {action: perform-action, perform_action: script.boost}}
```

## Zoom, tap actions and card-mod

Zoom charts with a time axis by pinching, dragging with the mouse or Ctrl + scroll (`zoom_wheel: true` removes the need for Ctrl, `zoom: false` turns zoom off).

```yaml
tap_action: {action: more-info}
hold_action: {action: navigate, navigation_path: /lovelace/energy}
double_tap_action: {action: toggle, entity: switch.heater}
card_mod:
  style: |
    ha-card { background: #101820; --ng-text: #fff; }
```

## Own pictures and Gemini

Choose the chart type **Own picture** and open the **Image** tab. Upload images, or enter your Gemini API key, pick a subject, edit the prompt and press **Create image**.

- Gemini creates still images; the card does the animation.
- Calls are billed to your own key. The key is stored only in your browser, never in the card.
- Images stored in Home Assistant can be opened by anyone who has the link.

## Moving from ApexCharts

Change `type: custom:apexcharts-card` to `type: custom:navet-graph-card`.

- **Translated:** `series`, `graph_span`, `header.title`, `span.start`, `group_by`, `type: column/line/area`, `curve`, `stroke_width`, `transform`, `invert`, `statistics`, `now`, `yaxis` min/max, `data_generator`.
- **Not supported:** `apex_config`, `color_threshold`, `offset`, `experimental`, `all_series_config`. `data_generator` does not receive `moment`.

Editing an old card in the visual editor rewrites its YAML, so keep a copy first.

## Releases

A GitHub Actions workflow creates a release whenever the version in `manifest.json` changes, so HACS shows proper version numbers.
