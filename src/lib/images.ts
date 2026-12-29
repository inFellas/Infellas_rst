import "server-only";
import { after } from "next/server";
import type { db } from "./supabase/server";

type Db = Awaited<ReturnType<typeof db>>;
const bucket = (s: Db) => s.storage.from("images");

/** Storage paths of the pictures that these posts show. */
export const imagesIn = (posts: { body: string }[] | null) =>
  (posts ?? []).flatMap((p) => [...p.body.matchAll(/\/storage\/v1\/object\/public\/images\/([0-9a-f-]{36}\/[\w.-]+)/g)].map((m) => m[1]));

/** Removes pictures. Storage only lets a member remove their own; an admin can remove anybody's. */
export async function removeImages(s: Db, paths: (string | null | undefined | false)[]) {
  const list = [...new Set(paths.filter((x): x is string => !!x))];
  if (list.length) await bucket(s).remove(list);
}

/** Once the answer is sent, clears the member's pictures that nothing shows any more. */
export const tidyImages = (s: Db) =>
  after(async () => {
    const { data } = await s.rpc("my_unused_images");
    if (data?.length) await bucket(s).remove(data);
  });
