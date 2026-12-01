"""Auditorium facility portal adapter."""

from app.infrastructure.gateways.facility_portal import FacilityPortal


class AuditoriumGateway(FacilityPortal):
    system = "auditorium"
