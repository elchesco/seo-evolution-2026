"""Web Vitals intake — single endpoint, logs to CloudWatch.

Why no DB write: vitals are sampled (10% in prod) and ephemeral.
Volume is "thousands per day" and the value is statistical.
CloudWatch Logs Insights queries slice by metric / page / rating.
"""

from __future__ import annotations

import logging
from typing import Literal

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, Field

from myapp.core.limiter import limiter

router = APIRouter(tags=["rum"])
logger = logging.getLogger("myapp.rum")


class VitalsPayload(BaseModel):
    """Wire format the SPA's reportWebVitals POSTs."""

    v: int = Field(ge=1, le=1, description="Schema version. Bump in both ends together.")
    name: Literal["CLS", "INP", "LCP", "FCP", "TTFB"]
    value: float
    rating: Literal["good", "needs-improvement", "poor"]
    id: str = Field(min_length=1, max_length=80)
    navigation_type: str = Field(min_length=1, max_length=40)
    url: str = Field(min_length=1, max_length=300)


@router.post("/rum/vitals", status_code=204)
@limiter.limit("60/minute")
async def ingest_vitals(payload: VitalsPayload, request: Request) -> Response:
    """Log one Web Vitals measurement. Returns 204 — the SPA fires
    via sendBeacon and doesn't read the response."""
    logger.info(
        "web_vital name=%s value=%.2f rating=%s id=%s url=%s nav=%s",
        payload.name,
        payload.value,
        payload.rating,
        payload.id,
        payload.url,
        payload.navigation_type,
    )
    return Response(status_code=204)
