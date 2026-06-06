/**
 * schema.org payload builders for the SPA.
 *
 * Centralised builders so each page is a one-line ``jsonLd={...}`` prop
 * on the existing PageMeta wrapper. See Google's Rich Results test
 * (https://search.google.com/test/rich-results) for what each schema
 * actually unlocks.
 */
import type { JsonLd } from "./PageMeta";

const SITE_NAME = "MYAPP";
const SITE_URL = "https://myapp.example";
const DEFAULT_LOGO = `${SITE_URL}/assets/logo.png`;

function absolute(url: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${SITE_URL}${url.startsWith("/") ? url : `/${url}`}`;
}

/** Organization — homepage. Feeds Google Knowledge Panel. */
export function orgSchema(opts?: { sameAs?: string[] }): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: DEFAULT_LOGO,
    sameAs: opts?.sameAs ?? [],
  };
}

/** WebSite + SearchAction — homepage. Sitelinks searchbox. */
export function websiteSchema(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "es-MX",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/** Article — blog post. Article rich result. */
export function articleSchema(args: {
  url: string;
  title: string;
  description: string;
  image?: string;
  datePublished: string;
  dateModified?: string;
  authorName: string;
  authorUrl?: string;
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": absolute(args.url) },
    headline: args.title,
    description: args.description,
    image: args.image ? absolute(args.image) : undefined,
    datePublished: args.datePublished,
    dateModified: args.dateModified ?? args.datePublished,
    author: {
      "@type": "Person",
      name: args.authorName,
      url: args.authorUrl ? absolute(args.authorUrl) : undefined,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: DEFAULT_LOGO },
    },
  };
}

/** Person — public profile pages. Helps AI assistants answer
 *  "who is @user on MYAPP". */
export function personSchema(args: {
  username: string;
  fullName: string;
  url: string;
  avatarUrl?: string;
  bio?: string;
  jobTitle?: string;
  sameAs?: string[];
}): JsonLd {
  const payload: JsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: args.fullName || args.username,
    alternateName: `@${args.username}`,
    url: absolute(args.url),
    memberOf: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
  if (args.avatarUrl) payload.image = absolute(args.avatarUrl);
  if (args.bio) payload.description = args.bio;
  if (args.jobTitle) payload.jobTitle = args.jobTitle;
  if (args.sameAs && args.sameAs.length > 0) payload.sameAs = args.sameAs;
  return payload;
}

/** FAQPage — expandable Q&A directly in SERPs. */
export function faqSchema(items: { question: string; answer: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** BreadcrumbList — SERP trail. */
export function breadcrumbSchema(
  items: { name: string; url: string }[],
): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absolute(item.url),
    })),
  };
}
