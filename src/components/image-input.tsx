"use client";
import { useState } from "react";
import { imageUrl } from "@/lib/format";
import { browserDb } from "@/lib/supabase/client";
import { useT } from "./i18n";

/** Redraws the picture at a sensible size. This also proves it is a real image and drops location data. */
export async function uploadImage(file: File, userId: string, max: number, square = false): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("type");
  if (file.size > 10 * 1024 * 1024) throw new Error("size");
  const bmp = await createImageBitmap(file).catch(() => { throw new Error("type"); });
  const side = Math.min(bmp.width, bmp.height);
  const [sx, sy, sw, sh] = square ? [(bmp.width - side) / 2, (bmp.height - side) / 2, side, side] : [0, 0, bmp.width, bmp.height];
  const k = Math.min(1, max / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * k); canvas.height = Math.round(sh * k);
  canvas.getContext("2d")!.drawImage(bmp, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.86));
  if (!blob) throw new Error("type");
  const ext = blob.type === "image/webp" ? "webp" : "png";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await browserDb().storage.from("images").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw new Error("upload");
  return path;
}

export function useImageError() {
  const { t } = useT();
  return (e: unknown) => {
    const m = e instanceof Error ? e.message : "";
    if (m === "type") return t("Bu dosya açılamadı. JPEG, PNG veya WebP seç.", "This file could not be read. Choose a JPEG, PNG or WebP.");
    if (m === "size") return t("Dosya 10 MB'tan büyük. Daha küçük bir görsel seç.", "The file is over 10 MB. Choose a smaller image.");
    return t("Görsel yüklenemedi. Yeniden dene.", "The image could not be uploaded. Try again.");
  };
}

export function ImageInput({ name, label, userId, value, shape }: {
  name: string; label: string; userId: string; value: string | null; shape: "round" | "square" | "wide";
}) {
  const { t } = useT();
  const explain = useImageError();
  const [path, setPath] = useState(value);
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  const box = shape === "wide" ? "aspect-[4/1] w-full rounded-lg" : `size-20 ${shape === "round" ? "rounded-full" : "rounded-lg"}`;
  return (
    <div>
      <span className="label" id={`${name}-l`}>{label}</span>
      <input type="hidden" name={name} value={path ?? ""} />
      <div className={shape === "wide" ? "space-y-2" : "flex items-center gap-4"}>
        {path ? <img src={imageUrl(path)} alt="" className={`${box} border border-line object-cover`} /> : <span aria-hidden="true" className={`${box} block border border-dashed border-line-2 bg-wash`} />}
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn btn-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
            {state.busy ? t("Yükleniyor…", "Uploading…") : path ? t("Değiştir", "Change") : t("Görsel seç", "Choose image")}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={state.busy} aria-labelledby={`${name}-l`}
              onChange={async (e) => {
                const input = e.currentTarget, file = input.files?.[0];
                if (!file) return;
                setState({ busy: true });
                try { setPath(await uploadImage(file, userId, shape === "wide" ? 1600 : 512, shape !== "wide")); setState({}); } catch (err) { setState({ error: explain(err) }); }
                input.value = "";
              }} />
          </label>
          {path && <button type="button" className="btn-text" onClick={() => setPath(null)}>{t("Kaldır", "Remove")}</button>}
        </div>
      </div>
      {state.error && <p role="alert" className="mt-2 text-nar">{state.error}</p>}
    </div>
  );
}
