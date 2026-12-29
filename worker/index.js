// Entry point on Cloudflare. The free plan allows 10 ms of CPU per request and a page takes
// longer than that to render, so pages for visitors who are not signed in are rendered once a
// minute at most and served from Cloudflare's cache. Members always get a page made for them.
import { WorkerEntrypoint } from "cloudflare:workers";
import next from "../.open-next/worker.js";
// Loads Next.js while the Worker starts, which has its own limit, instead of during the first request.
import "../.open-next/server-functions/default/handler.mjs";

const FRESH = "public, max-age=60, stale-while-revalidate=600, stale-if-error=86400";
// Next.js answers the same address differently depending on these.
const NEXT_HEADERS = ["rsc", "next-router-prefetch", "next-router-segment-prefetch", "next-router-state-tree", "next-url"];

/** What a visitor's page depends on besides its address, or null when the request is not a plain visit. */
function visit(request) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  if (/^\/(auth|_next)\//.test(new URL(request.url).pathname)) return null;
  const cookie = request.headers.get("cookie") ?? "";
  if (/(^|;\s*)(sb-|__prerender_bypass)/.test(cookie)) return null;
  // The same rule as getLang() in src/lib/i18n.ts.
  const lang = /(?:^|;\s*)lang=(tr|en)(?:;|$)/.exec(cookie)?.[1]
    ?? (/^\s*tr/i.test(request.headers.get("accept-language") ?? "") ? "tr" : "en");
  return { lang, next: NEXT_HEADERS.map((h) => request.headers.get(h) ?? "") };
}

const app = {
  async fetch(request, env, ctx) {
    const props = visit(request);
    if (!props) return next.fetch(request, env, ctx);
    // Nothing else about the visitor may reach a page that others will see.
    const headers = new Headers({ cookie: `lang=${props.lang}`, "accept-language": props.lang, "user-agent": "Mozilla/5.0" });
    NEXT_HEADERS.forEach((h, i) => { if (props.next[i]) headers.set(h, props.next[i]); });
    const page = await ctx.exports.VisitorPages({ props }).fetch(new Request(request.url, { method: request.method, headers, redirect: "manual" }));
    const out = new Response(page.body, page);
    out.headers.delete("cloudflare-cdn-cache-control");
    return out;
  },
};
export default app;

export class VisitorPages extends WorkerEntrypoint {
  async fetch(request) {
    const page = await next.fetch(request, this.env, this.ctx);
    const out = new Response(page.body, page);
    const shared = page.status === 200 && !page.headers.has("set-cookie");
    // Browsers ask again every time, so signing in or out shows at once.
    out.headers.set("cache-control", "private, no-cache");
    out.headers.set("cloudflare-cdn-cache-control", shared ? FRESH : "no-store");
    return out;
  }
}
