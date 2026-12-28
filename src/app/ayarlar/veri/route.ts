import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });
  const { data, error } = await (await db()).rpc("export_my_data");
  if (error) return new Response("Could not prepare the file. Try again.", { status: 500 });
  return new Response(JSON.stringify({ email: viewer.email, ...(data as object) }, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="infellas-verilerim.json"', "cache-control": "no-store" },
  });
}
