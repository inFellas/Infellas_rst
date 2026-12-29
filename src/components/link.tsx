import type { ComponentProps } from "react";

/**
 * A plain anchor. `Navigation` in the layout turns clicks on every one of them into client-side
 * navigation, so a list of a hundred links costs the server and the browser no more than its HTML.
 */
export default function Link(props: ComponentProps<"a"> & { href: string }) {
  return <a {...props} />;
}
