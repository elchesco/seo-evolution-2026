"""Dynamic XML sitemaps.

Mounted at root (not under ``/api/v1``) so URLs look natural to
crawlers. The root domain's static ``sitemap.xml`` is a sitemap
INDEX that references the static landing list + these dynamic ones.

Cross-host caveat: serving sitemaps from ``api.myapp.example`` while
the root domain is ``myapp.example`` requires both hosts to be
verified in Google Search Console as the same property.
"""

from __future__ import annotations

from datetime import datetime
from xml.sax.saxutils import escape

from fastapi import APIRouter, Depends, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from myapp.api.deps import get_db
from myapp.models.blog import BlogPost
from myapp.models.user import RegistrationStatus, User

router = APIRouter(tags=["sitemap"])

SITE_URL = "https://myapp.example"
_MAX_URLS_PER_SITEMAP = 50_000


def _url_entry(loc, lastmod, changefreq, priority):
    parts = ["  <url>", f"    <loc>{escape(loc)}</loc>"]
    if lastmod is not None:
        parts.append(f"    <lastmod>{lastmod.strftime('%Y-%m-%d')}</lastmod>")
    parts.append(f"    <changefreq>{changefreq}</changefreq>")
    parts.append(f"    <priority>{priority}</priority>")
    parts.append("  </url>")
    return "\n".join(parts)


def _xml_response(urls):
    body = "\n".join([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        *urls,
        "</urlset>",
    ]) + "\n"
    return Response(
        content=body,
        media_type="application/xml",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@router.get("/sitemap-blog.xml", include_in_schema=False)
async def sitemap_blog(db: AsyncSession = Depends(get_db)) -> Response:
    """Published blog posts only — never half-published."""
    posts = (
        await db.execute(
            select(BlogPost.slug, BlogPost.published_at)
            .where(BlogPost.is_published == True)  # noqa: E712
            .where(BlogPost.published_at.isnot(None))
            .order_by(BlogPost.published_at.desc())
            .limit(_MAX_URLS_PER_SITEMAP)
        )
    ).all()
    urls = [
        _url_entry(
            f"{SITE_URL}/blog/{slug}",
            lastmod=published_at,
            changefreq="weekly",
            priority="0.7",
        )
        for slug, published_at in posts
    ]
    return _xml_response(urls)


@router.get("/sitemap-profiles.xml", include_in_schema=False)
async def sitemap_profiles(db: AsyncSession = Depends(get_db)) -> Response:
    """Active, approved users with public profiles. Excludes bots
    + pending registrations."""
    users = (
        await db.execute(
            select(User.username, User.updated_at)
            .where(User.is_active == True)  # noqa: E712
            .where(User.registration_status == RegistrationStatus.APPROVED)
            .where(User.is_agent == False)  # noqa: E712
            .order_by(User.updated_at.desc())
            .limit(_MAX_URLS_PER_SITEMAP)
        )
    ).all()
    urls = [
        _url_entry(
            f"{SITE_URL}/profile/{username}",
            lastmod=updated_at,
            changefreq="monthly",
            priority="0.5",
        )
        for username, updated_at in users
    ]
    return _xml_response(urls)
