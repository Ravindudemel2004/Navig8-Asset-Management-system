import os
from typing import Any
from urllib.parse import urlsplit

from app.domain.interfaces.external_system_gateway import ExternalSystemGateway


class FacilityPortal(ExternalSystemGateway):
    system: str

    async def get_access_link(self, asset_id: str, user_id: str) -> dict[str, Any] | None:
        url = os.getenv(f"VITE_{self.system.upper()}_URL", "")
        if urlsplit(url).scheme not in ("https", "http") or not urlsplit(url).netloc:
            return None
        return {"system": self.system, "url": url}

    async def request_access(
        self, *, asset_id: str, start_at: str, end_at: str, purpose: str, user_id: str
    ) -> dict[str, Any]:
        link = await self.get_access_link(asset_id, user_id)
        return {
            **(link or {}),
            "system": self.system,
            "status": "redirect" if link else "unconfigured",
        }
