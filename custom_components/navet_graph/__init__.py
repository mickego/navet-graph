"""Navet Graph: serverar diagramkortet och laddar det automatiskt i gränssnittet."""
from pathlib import Path

from homeassistant.components import panel_custom
from homeassistant.components.frontend import (
    add_extra_js_url,
    async_remove_panel,
    remove_extra_js_url,
)
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

DOMAIN = "navet_graph"
VERSION = "1.7.0"
BASE = "/navet_graph_files"
URL = f"{BASE}/navet-graph.js?v={VERSION}"
PANEL = "navet-graph"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Registrera kortet."""
    if not hass.data.get(DOMAIN):
        folder = str(Path(__file__).parent / "frontend")
        await hass.http.async_register_static_paths([StaticPathConfig(BASE, folder, False)])
        hass.data[DOMAIN] = True
    add_extra_js_url(hass, URL)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL,
        webcomponent_name="navet-graph-panel",
        sidebar_title="Navet Graph",
        sidebar_icon="mdi:chart-areaspline",
        module_url=URL,
        require_admin=True,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Sluta ladda kortet."""
    remove_extra_js_url(hass, URL)
    async_remove_panel(hass, PANEL)
    return True
