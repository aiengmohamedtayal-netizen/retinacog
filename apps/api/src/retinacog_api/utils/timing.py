"""High-resolution timing utility."""

from __future__ import annotations

from time import perf_counter


def elapsed_ms(start_perf: float) -> float:
    return round((perf_counter() - start_perf) * 1000.0, 2)
