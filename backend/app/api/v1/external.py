from fastapi import APIRouter

from app.infrastructure.gateways.auditorium_gateway import AuditoriumGateway
from app.infrastructure.gateways.gym_gateway import GymGateway
from app.infrastructure.gateways.library_gateway import LibraryGateway

router = APIRouter(tags=["Facilities"])


@router.get("/external")
async def facility_links() -> list[dict[str, str]]:
    links = []
    for portal in (AuditoriumGateway(), GymGateway(), LibraryGateway()):
        link = await portal.get_access_link("", "")
        if link:
            links.append({"system": portal.system, "url": str(link["url"])})
    return links
