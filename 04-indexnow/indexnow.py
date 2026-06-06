"""IndexNow ping helper.

Bing, Yandex, Naver, Seznam, and Cloudflare crawlers index new URLs
within minutes when you POST them here. Google deprecated their
equivalent in 2023 — for Google, rely on the dynamic sitemap.

Spec: https://www.indexnow.org/documentation
"""

from __future__ import annotations

import logging
from typing import Sequence

import httpx

from myapp.core.config import settings

logger = logging.getLogger(__name__)
INDEXNOW_ENDPOINT = "https://api.indexnow.org/IndexNow"
_MAX_URLS_PER_PING = 100


async def ping(urls: Sequence[str], *, host: str = "myapp.example") -> bool:
    """Submit ``urls`` to IndexNow. Best-effort: returns True on 2xx,
    False on missing config, empty urls, or any HTTP failure.
    Never raises — the caller fires-and-forgets."""
    key = settings.INDEXNOW_KEY
    if not key or not urls:
        return False

    payload = {
        "host": host,
        "key": key,
        # ``keyLocation`` optional when the .txt file lives at the
        # site root (default = ``https://{host}/{key}.txt``).
        "urlList": list(urls)[:_MAX_URLS_PER_PING],
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                INDEXNOW_ENDPOINT,
                json=payload,
                headers={"Content-Type": "application/json"},
            )
    except httpx.HTTPError as exc:
        logger.warning("indexnow.ping transport error: %s", exc)
        return False

    if 200 <= response.status_code < 300:
        logger.info(
            "indexnow.ping accepted host=%s urls=%d status=%d",
            host, len(payload["urlList"]), response.status_code,
        )
        return True
    logger.warning(
        "indexnow.ping rejected host=%s status=%d body=%s",
        host, response.status_code, response.text[:200],
    )
    return False
