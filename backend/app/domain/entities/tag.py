"""Domain entity: Tag."""

from __future__ import annotations


class Tag:
    """A searchable/investible label linked to assets."""

    def __init__(self, label: str) -> None:
        self.label = label


__all__ = ["Tag"]
