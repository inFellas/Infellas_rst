import Link from "@/components/link";
import { notFound } from "next/navigation";
import { decide, sendApplicationMessage, withdraw } from "@/app/actions/content";
import { StatusTag } from "@/components/application-row";
import { Chat } from "@/components/chat";
import { ActionButton } from "@/components/form";
import { Live } from "@/components/live";
import { Avatar, PersonLink } from "@/components/ui";
import { uuid } from "@/lib/action";
import { fmtDateTime } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export async function generateMetadata() { const { t } = await getT(); return { title: t("Başvuru", "Application") }; }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer(`/ekip/basvuru/${id}/`);
  if (!uuid(id)) notFound();
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const { data: a } = await s.from("applications")
    .select("*, roles(slug, title), startups(slug, name, owner_id, owner:profiles!startups_owner_id_fkey(id, username, full_name, avatar_path)), applicant:profiles(id, username, full_name, avatar_path, profile_details(title, city, skills), profile_member_details(experience, weekly_hours))")
    .eq("id", id).maybeSingle();
  if (!a?.startups || !a.applicant || !a.roles) notFound();
  const founder = a.startups.owner_id === viewer.id;
  const other = founder ? a.applicant : a.startups.owner!;
  const [{ data: messages }, { data: links }] = await Promise.all([
    s.from("application_messages").select("id, body, created_at, author_id, author:profiles(full_name)").eq("application_id", id).order("created_at", { ascending: false }).limit(300),
    s.from("profile_links").select("github, linkedin").eq("user_id", other.id).maybeSingle(),
  ]);
  const d = a.applicant.profile_details, m = a.applicant.profile_member_details;
  const yesNo = { title: t("Karar kesindir", "The decision is final"), body: t("Bu başvurunun sonucu sonradan değiştirilemez.", "The result of this application cannot be changed later.") };

  return (
    <div className="wrap grid gap-x-14 gap-y-10 pt-10 lg:grid-cols-[1fr_21rem]">
      <Live table="application_messages" filter={`application_id=eq.${id}`} />
      <div className="min-w-0">
        <p className="text-ink-2"><Link className="hover:underline" href={`/startuplar/${a.startups.slug}/`}>{a.startups.name}</Link></p>
        <div className="mt-1 flex flex-wrap items-center gap-3"><h1>{a.roles.title}</h1><StatusTag status={a.status} ended={a.ended_at} /></div>
        <p className="meta mt-1">{t("Başvuru:", "Applied:")} {fmtDateTime(a.created_at, lang)}{a.decided_at && `, ${t("karar:", "decided:")} ${fmtDateTime(a.decided_at, lang)}`}</p>
        <h2 className="mt-7">{t("Ekibe nasıl katkı sağlarsın?", "How would you contribute to the team?")}</h2>
        <p className="prose-text mt-1.5">{a.message}</p>

        {founder && a.status === "pending" && !viewer.isBlocked && (
          <div className="mt-6 flex flex-wrap gap-2.5">
            <ActionButton className="btn btn-primary" action={decide.bind(null, id, true)} confirm={{ ...yesNo, body: `${t(`${other.full_name} ekibe girer ve çalışma alanını görür.`, `${other.full_name} joins the team and sees the workspace.`)} ${yesNo.body}`, yes: t("Kabul et", "Accept") }}>{t("Kabul et", "Accept")}</ActionButton>
            <ActionButton action={decide.bind(null, id, false)} confirm={{ ...yesNo, yes: t("Reddet", "Decline") }}>{t("Reddet", "Decline")}</ActionButton>
          </div>
        )}
        {a.status === "accepted" && !a.ended_at && <p className="mt-6"><Link className="btn btn-primary" href={`/calisma-alani/${a.startups.slug}/`}>{t("Çalışma alanını aç", "Open the workspace")}</Link></p>}

        <h2 className="mt-10 mb-3">{t("Yazışma", "Conversation")}</h2>
        <Chat kind="application_message" messages={(messages ?? []).reverse()} viewerId={viewer.id}
          send={a.status !== "rejected" && !viewer.isBlocked ? sendApplicationMessage.bind(null, id) : undefined}
          closed={a.status === "rejected" ? t("Başvuru reddedildiği için yeni mesaj yazılamaz.", "The application was declined, so no new messages can be sent.") : undefined} />
        {!founder && a.status === "pending" && (
          <div className="mt-6"><ActionButton className="btn-text text-nar" action={withdraw.bind(null, id)} confirm={{ title: t("Başvuru geri çekilsin mi?", "Withdraw the application?"), body: t("Başvurun ve mesajları silinir. Rol açıksa yeniden başvurabilirsin.", "Your application and its messages are deleted. You can apply again while the role is open."), yes: t("Geri çek", "Withdraw") }}>{t("Başvuruyu geri çek", "Withdraw application")}</ActionButton></div>
        )}
      </div>
      <aside>
        <div className="panel">
          <div className="flex items-center gap-3"><Avatar person={other} size={48} /><div><PersonLink person={other} /><p className="meta">{founder ? (d?.title ?? t("Aday", "Applicant")) : t("Kurucu", "Founder")}</p></div></div>
          {founder && (
            <dl className="mt-4 space-y-3 text-[0.94rem] [&_dt]:text-ink-3">
              {d?.city && <div><dt>{t("Şehir", "City")}</dt><dd>{d.city}</dd></div>}
              {m?.weekly_hours && <div><dt>{t("Haftalık uygunluk", "Weekly availability")}</dt><dd>{t(`${m.weekly_hours} saat`, `${m.weekly_hours} hours`)}</dd></div>}
              {!!d?.skills.length && <div><dt>{t("Beceriler", "Skills")}</dt><dd className="mt-1 flex flex-wrap gap-1.5">{d.skills.map((k) => <span className="tag" key={k}>{k}</span>)}</dd></div>}
              {m?.experience && <div><dt>{t("Deneyim", "Experience")}</dt><dd className="whitespace-pre-line">{m.experience}</dd></div>}
            </dl>
          )}
          <div className="mt-4 border-t border-line pt-4 text-[0.94rem]">
            {links?.github || links?.linkedin ? (
              <p className="flex gap-4">{links.github && <a className="link" href={links.github} target="_blank" rel="noopener noreferrer">GitHub</a>}{links.linkedin && <a className="link" href={links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}</p>
            ) : <p className="text-ink-3">{a.status === "accepted" || (founder && a.share_links) ? t("GitHub veya LinkedIn eklememiş.", "No GitHub or LinkedIn added.") : t("GitHub ve LinkedIn bağlantıları kabulden sonra görünür.", "GitHub and LinkedIn links appear after acceptance.")}</p>}
          </div>
        </div>
      </aside>
    </div>
  );
}
