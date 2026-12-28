"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Result } from "@/lib/result";
import { useT } from "./i18n";

type Action = (fd: FormData) => Promise<Result>;

const NETWORK: [string, string] = [
  "Bağlantı kurulamadı. Yazdıkların duruyor, internetini kontrol edip yeniden dene.",
  "Could not connect. Your text is still here; check your connection and try again.",
];

/** Submits without a page load, so what was typed survives any error. */
export function ActionForm({ action, children, className, reset, onDone, label }: {
  action: Action; children: React.ReactNode; className?: string; reset?: boolean; onDone?: () => void; label?: string;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const { t } = useT();
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (result?.error) alert.current?.scrollIntoView({ block: "nearest" }); }, [result]);

  return (
    // Should someone press the button before the scripts arrive, "post" keeps what they typed out of the address bar.
    <form
      method="post"
      aria-label={label}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget;
        const submitter = (e.nativeEvent as SubmitEvent).submitter;
        const fd = new FormData(form, submitter);
        setResult(null);
        start(async () => {
          let r: Result;
          try { r = await action(fd); } catch { r = { error: t(...NETWORK) }; }
          setResult(r);
          if (r.error) return;
          if (reset) form.reset();
          onDone?.();
          if (r.to) router.push(r.to); else router.refresh();
        });
      }}
    >
      <fieldset disabled={pending} role="presentation" className={`min-w-0 ${className ?? ""}`}>
        {children}
        {result?.error && <p ref={alert} role="alert" className="notice mt-3 bg-nar-wash text-nar">{result.error}</p>}
        <p role="status" className={result?.message ? "notice mt-3 bg-ok-wash text-ok" : "sr-only"}>
          {pending ? t("Gönderiliyor", "Sending") : result?.message}
        </p>
      </fieldset>
    </form>
  );
}

/** A single-click action. With `confirm`, asks first in a dialog. */
export function ActionButton({ action, children, className = "btn", confirm, pressed, title }: {
  action: () => Promise<Result>; children: React.ReactNode; className?: string; pressed?: boolean; title?: string;
  confirm?: { title: string; body: string; yes: string };
}) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = useT();
  const run = () =>
    start(async () => {
      setError("");
      let r: Result;
      try { r = await action(); } catch { r = { error: t("Bağlantı kurulamadı. Yeniden dene.", "Could not connect. Try again.") }; }
      if (r.error) return setError(r.error);
      dialog.current?.close();
      if (r.to) router.push(r.to); else router.refresh();
    });
  return (
    <>
      <button type="button" className={className} disabled={pending} aria-pressed={pressed} title={title} aria-label={title}
        onClick={() => (confirm ? dialog.current?.showModal() : run())}>
        {children}
      </button>
      {error && !confirm && <span role="alert" className="text-[0.84rem] text-nar">{error}</span>}
      {confirm && (
        <dialog ref={dialog} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-white p-6 text-left font-normal whitespace-normal text-ink">
          <h2>{confirm.title}</h2>
          <p className="mt-2 text-ink-2">{confirm.body}</p>
          {error && <p role="alert" className="notice mt-3 bg-nar-wash text-nar">{error}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>{t("Vazgeç", "Cancel")}</button>
            <button type="button" className="btn btn-danger" disabled={pending} onClick={run}>{confirm.yes}</button>
          </div>
        </dialog>
      )}
    </>
  );
}

/** Shows a form in place when asked for. */
export function Reveal({ label, children, className = "btn-text", open: initial = false }: {
  label: React.ReactNode; children: React.ReactNode; className?: string; open?: boolean;
}) {
  const [open, setOpen] = useState(initial);
  const { t } = useT();
  return open ? (
    <div className="w-full">
      {children}
      <button type="button" className="btn-text mt-2" onClick={() => setOpen(false)}>{t("Kapat", "Close")}</button>
    </div>
  ) : (
    <button type="button" className={className} aria-expanded={false} onClick={() => setOpen(true)}>{label}</button>
  );
}

/** Filters live in the address, so a result list can be shared. */
export function FilterForm({ children, className }: { children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const { t } = useT();
  const go = (form: HTMLFormElement) => {
    const q = new URLSearchParams();
    new FormData(form).forEach((v, k) => { if (typeof v === "string" && v.trim()) q.append(k, v.trim()); });
    start(() => router.push(`${location.pathname}${q.size ? `?${q}` : ""}`, { scroll: false }));
  };
  return (
    <form role="search" className={className} aria-busy={pending}
      onSubmit={(e) => { e.preventDefault(); go(e.currentTarget); }}
      onChange={(e) => { const el = e.target as HTMLElement; if (el.tagName === "SELECT" || (el as HTMLInputElement).type === "checkbox") go(e.currentTarget); }}>
      {children}
      <span role="status" className="sr-only">{pending ? t("Liste yenileniyor", "Updating the list") : ""}</span>
    </form>
  );
}
