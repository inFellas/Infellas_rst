import NextLink from "next/link";
import type { ComponentProps } from "react";

/** Next.js would fetch every linked page in advance: about 30 requests per visit, each one counted by the free hosting plan. */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
