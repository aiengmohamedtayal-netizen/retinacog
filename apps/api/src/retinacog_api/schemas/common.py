"""Shared Pydantic schema base configuration."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class CamelModel(BaseModel):
    """Base schema configured for camelCase API output and strict field validation."""

    model_config = ConfigDict(populate_by_name=True)
