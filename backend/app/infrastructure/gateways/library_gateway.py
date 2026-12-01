"""Library facility portal adapter."""

from app.infrastructure.gateways.facility_portal import FacilityPortal


class LibraryGateway(FacilityPortal):
    system = "library"
