"""Gym facility portal adapter."""

from app.infrastructure.gateways.facility_portal import FacilityPortal


class GymGateway(FacilityPortal):
    system = "gym"
