import { saveEvent } from "@/app/actions/content";
import { toLocalInput } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { Check, TextArea, TextField } from "./fields";
import { ActionForm } from "./form";

export async function EventForm({ e }: { e?: { id: string; name: string; description: string; starts_at: string; online: boolean; place: string | null; url: string | null } }) {
  const { t } = await getT();
  return (
    <ActionForm action={saveEvent.bind(null, e?.id ?? null)} className="narrow space-y-5">
      <TextField name="name" label={t("Ad", "Name")} value={e?.name} required />
      <TextArea name="description" label={t("Açıklama", "Description")} value={e?.description} required />
      <TextField name="starts_at" type="datetime-local" label={t("Tarih ve saat (Türkiye saati)", "Date and time (Türkiye time)")} value={e && toLocalInput(e.starts_at)} required />
      <Check name="online" label={t("Çevrim içi", "Online")} on={e?.online} />
      <TextField name="place" label={t("Yer", "Place")} value={e?.place} hint={t("Çevrim içi değilse zorunlu", "Required unless it is online")} />
      <TextField name="url" type="url" label={t("Bağlantı", "Link")} optional={t("isteğe bağlı", "optional")} value={e?.url} placeholder="https://" />
      <button className="btn btn-primary">{e ? t("Kaydet", "Save") : t("Etkinliği yayımla", "Publish event")}</button>
    </ActionForm>
  );
}
