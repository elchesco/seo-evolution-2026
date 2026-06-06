/**
 * Post-build per-route HTML snapshots.
 *
 * The runtime PageMeta (react-helmet-async) is correct for browsers
 * and JS-aware crawlers, but every AI crawler in 2026 fetches the
 * raw HTML and reads the meta tags before any JS runs. Without this
 * script, every AI fetch for ``/about`` returns the homepage's
 * static meta and the route's specific title / description never
 * lands.
 *
 * What it does: for each static landing route, copy
 * ``dist/index.html`` to ``dist/{route}/index.html`` AND replace the
 * default ``<title>`` / ``<meta name="description">`` / OG /
 * Twitter / canonical / hreflang tags with route-specific values.
 *
 * No Puppeteer. 100 lines of string replacement. The trade-off vs
 * full SSR is in the post; the short version is "AI crawlers prefer
 * structured data over body text, and we already emit JSON-LD via
 * PageMeta at runtime."
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, "../dist");
const SITE_URL = "https://myapp.example";
const SITE_NAME = "MYAPP";

const ROUTES = [
  { path: "/about", title: "About", description: "..." },
  { path: "/pricing", title: "Pricing", description: "..." },
  { path: "/blog", title: "Blog", description: "..." },
  { path: "/faq", title: "FAQ", description: "..." },
  { path: "/contact", title: "Contact", description: "..." },
];

function escape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function patchHtml(template, route) {
  const url = `${SITE_URL}${route.path}`;
  const fullTitle = `${route.title} | ${SITE_NAME}`;

  let out = template.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escape(fullTitle)}</title>`,
  );
  out = out.replace(
    /<meta name="description" content="[^"]*" \/>/,
    `<meta name="description" content="${escape(route.description)}" />`,
  );
  out = out.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${escape(fullTitle)}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:description"\s*content="[^"]*"\s*\/>/s,
    `<meta property="og:description" content="${escape(route.description)}" />`,
  );
  out = out.replace(
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${escape(url)}" />`,
  );
  out = out.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${escape(fullTitle)}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s*content="[^"]*"\s*\/>/s,
    `<meta name="twitter:description" content="${escape(route.description)}" />`,
  );

  const headInject = [
    `<link rel="canonical" href="${escape(url)}" />`,
    `<link rel="alternate" hreflang="es-mx" href="${escape(url)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escape(url)}" />`,
  ].join("\n    ");
  out = out.replace("</head>", `    ${headInject}\n  </head>`);

  return out;
}

function main() {
  const template = readFileSync(join(DIST, "index.html"), "utf-8");
  let written = 0;
  for (const route of ROUTES) {
    const outDir = join(DIST, route.path.replace(/^\/+/, ""));
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "index.html"), patchHtml(template, route));
    written++;
  }
  console.log(
    `[build-seo-snapshots] wrote ${written} per-route HTML snapshots`,
  );
}

main();
