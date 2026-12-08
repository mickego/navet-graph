"""Lägg till Navet Graph med ett klick."""
from homeassistant import config_entries


class NavetGraphConfigFlow(config_entries.ConfigFlow, domain="navet_graph"):
    """Konfigurationsflöde utan inställningar."""

    VERSION = 1

    async def async_step_user(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(title="Navet Graph", data={})
        return self.async_show_form(step_id="user")
