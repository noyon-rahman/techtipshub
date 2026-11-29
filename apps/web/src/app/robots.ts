import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/**
 * /robots.txt, generated with the build.
 *
 * Accounts, the composer and the API answer only to a signed-in session, so
 * they are disallowed: a crawler has nothing to index there and every crawl of
 * one is a wasted request. Everything else is open.
 */
const disallowed = [
  "/api/",
  "/profile",
  "/profile/",
  "/login",
  "/signup",
  "/forget-password",
  "/reset-password",
  "/md/",
];

/**
 * AI search and answer crawlers, allowed by name. A named group replaces the
 * `*` group for that bot, so each one repeats the disallow list.
 */
const aiCrawlers = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "Amazonbot",
  "meta-externalagent",
  "MistralAI-User",
  "cohere-ai",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: disallowed },
      { userAgent: aiCrawlers, allow: "/", disallow: disallowed },
      // Ad crawlers only need the page, the SDK script and the text files.
      {
        userAgent: "Mediapartners-Google",
        allow: "/",
        disallow: ["/api/", "/profile/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
