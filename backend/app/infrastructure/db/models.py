"""SQLAlchemy ORM models (infrastructure layer only; ORM objects never leak out)."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class AssetTypeOrm(Base):
    __tablename__ = "asset_types"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    code: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[str] = mapped_column(String(50), default="active")
    bookable: Mapped[bool] = mapped_column(Boolean, default=False)
    source_schema_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    source_schema_version: Mapped[str | None] = mapped_column(String(50), nullable=True)
    json_schema_snapshot: Mapped[dict[str, Any] | None] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    created_by: Mapped[str | None] = mapped_column(String(200), nullable=True)


class AttributeDefinitionOrm(Base):
    __tablename__ = "attribute_definitions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    asset_type_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("asset_types.id"), nullable=False, index=True
    )
    key: Mapped[str] = mapped_column(String(100), nullable=False)
    label: Mapped[str] = mapped_column(String(200), nullable=False)
    data_type: Mapped[str] = mapped_column(String(50), nullable=False)
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    searchable: Mapped[bool] = mapped_column(Boolean, default=False)
    unit: Mapped[str | None] = mapped_column(String(100), nullable=True)
    enum_values: Mapped[list[str] | None] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"), nullable=True
    )
    help_text: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        Index("ix_attribute_definitions_type_key", "asset_type_id", "key", unique=True),
    )


class ServiceOfferingOrm(Base):
    __tablename__ = "service_offerings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    asset_type_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("asset_types.id"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class LocationOrm(Base):
    __tablename__ = "locations"

    location_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    kind: Mapped[str] = mapped_column(String(100), nullable=False)
    parent_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("locations.location_id"), nullable=True, index=True
    )


class TagOrm(Base):
    __tablename__ = "tags"

    tag_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    label: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)


class AssetTagOrm(Base):
    __tablename__ = "asset_tags"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    asset_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("assets.id"), nullable=False, index=True
    )
    tag_id: Mapped[str] = mapped_column(String(64), ForeignKey("tags.tag_id"), nullable=False)


class AssetOrm(Base):
    __tablename__ = "assets"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="active")
    asset_type_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("asset_types.id"), nullable=False, index=True
    )
    location_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("locations.location_id"), nullable=True, index=True
    )
    attributes: Mapped[dict[str, Any] | None] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"), nullable=True
    )
    photo_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    created_by: Mapped[str | None] = mapped_column(String(200), nullable=True)

    __table_args__ = (Index("ix_assets_attributes_gin", "attributes", postgresql_using="gin"),)


class BookingOrm(Base):
    __tablename__ = "bookings"

    booking_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    asset_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("assets.id"), nullable=False, index=True
    )
    user_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    purpose: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="PENDING")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (Index("ix_bookings_asset_slot", "asset_id", "start_at", "end_at"),)


class UserOrm(Base):
    __tablename__ = "users"

    user_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(200), unique=True, nullable=False, index=True)
    user_type: Mapped[str] = mapped_column(String(50), default="student")
    password_hash: Mapped[str] = mapped_column(String(300), nullable=False)


class SchemaImportLogOrm(Base):
    __tablename__ = "schema_import_logs"

    log_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    source_schema_id: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    imported_by: Mapped[str | None] = mapped_column(String(200), nullable=True)
    imported_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    mapping_notes: Mapped[str | None] = mapped_column(Text, nullable=True)


__all__ = [
    "Base",
    "AssetTypeOrm",
    "AttributeDefinitionOrm",
    "ServiceOfferingOrm",
    "LocationOrm",
    "TagOrm",
    "AssetTagOrm",
    "AssetOrm",
    "BookingOrm",
    "UserOrm",
    "SchemaImportLogOrm",
]
