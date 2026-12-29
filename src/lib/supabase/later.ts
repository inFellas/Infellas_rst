/** The browser's own database client, downloaded the first time something needs it. */
export const laterDb = () => import("./client").then((m) => m.browserDb());
