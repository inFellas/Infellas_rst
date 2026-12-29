/**
 * A redirect within the site. The address stays relative, so it is right behind any proxy or
 * host: the server's own idea of its address can be an internal one.
 */
export const redirectTo = (path: string, status: 302 | 303 | 307 = 307) =>
  new Response(null, { status, headers: { Location: path, "Cache-Control": "no-store" } });
