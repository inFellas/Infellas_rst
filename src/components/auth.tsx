"use client";
import Link from "@/components/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { safePath } from "@/lib/format";
import type { T } from "@/lib/lang";
import { browserDb } from "@/lib/supabase/client";
import { useT } from "./i18n";

// Sign-in talks to Supabase straight from the browser, so attempt limits apply to the
// visitor's own address instead of the web server's.

const callback = (next: string) => `${location.origin}/auth/callback/?sonra=${encodeURIComponent(next)}`;

function explain(e: { code?: string; status?: number; message: string }, t: T) {
  if (e.status === 429 || e.code?.startsWith("over_")) return t("Çok fazla deneme yapıldı. Birkaç dakika bekleyip yeniden dene.", "Too many attempts. Wait a few minutes and try again.");
  if (e.code === "same_password") return t("Yeni şifren eskisinden farklı olmalı.", "Your new password must differ from the old one.");
  if (e.code === "weak_password") return t("Şifre en az 8 karakter olmalı.", "Use at least 8 characters.");
  if (e.code === "email_address_invalid" || e.code === "validation_failed") return t("Geçerli bir e-posta adresi yaz.", "Enter a valid e-mail address.");
  if (e.code === "email_exists") return t("Bu adres kullanılamıyor. Başka bir adres dene.", "This address cannot be used. Try another.");
  return t("İşlem tamamlanamadı. Bağlantını kontrol edip yeniden dene.", "Could not complete this. Check your connection and try again.");
}

export function PasswordField({ name = "password", label, fresh }: { name?: string; label: string; fresh?: boolean }) {
  const [show, setShow] = useState(false);
  const { t } = useT();
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <div className="relative">
        <input id={name} name={name} className="field pr-20" type={show ? "text" : "password"} required minLength={fresh ? 8 : undefined} maxLength={72}
          autoComplete={fresh ? "new-password" : "current-password"} aria-describedby={fresh ? `${name}-hint` : undefined} />
        <button type="button" className="btn-text absolute inset-y-0 right-3" aria-pressed={show} onClick={() => setShow(!show)}>{show ? t("Gizle", "Hide") : t("Göster", "Show")}</button>
      </div>
      {fresh && <p id={`${name}-hint`} className="hint">{t("En az 8 karakter", "At least 8 characters")}</p>}
    </div>
  );
}

export function ProviderButtons({ providers, next }: { providers: ("google" | "github")[]; next: string }) {
  const { t } = useT();
  const [error, setError] = useState("");
  if (!providers.length) return null;
  return (
    <div className="mb-6 space-y-2.5">
      {providers.map((provider) => (
        <button key={provider} type="button" className="btn w-full" onClick={async () => {
          const { error } = await browserDb().auth.signInWithOAuth({ provider, options: { redirectTo: callback(next) } });
          if (error) setError(explain(error, t));
        }}>
          <ProviderIcon provider={provider} />
          {provider === "google" ? t("Google ile devam et", "Continue with Google") : t("GitHub ile devam et", "Continue with GitHub")}
        </button>
      ))}
      {error && <p role="alert" className="text-nar">{error}</p>}
      <p className="flex items-center gap-3 pt-2 text-[0.86rem] text-ink-3 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{t("veya e-posta ile", "or with e-mail")}</p>
    </div>
  );
}

export function ProviderIcon({ provider }: { provider: string }) {
  return provider === "google" ? (
    <svg viewBox="0 0 24 24" className="size-4.5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" /><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.8-3.8h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" /><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.2A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden="true">
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.6.2 2.8.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.3v3.2c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}

const Problem = ({ children }: { children: React.ReactNode }) => (children ? <div role="alert" className="notice bg-nar-wash text-nar">{children}</div> : null);

function useSubmit(run: (fd: FormData, setError: (e: React.ReactNode) => void) => Promise<void>) {
  const [pending, setPending] = useState(false);
  const { t } = useT();
  const [error, setError] = useState<React.ReactNode>("");
  return {
    pending, error,
    onSubmit: async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      setPending(true); setError("");
      try { await run(fd, setError); } catch { setError(t("Bağlantı kurulamadı. Yeniden dene.", "Could not connect. Try again.")); }
      setPending(false);
    },
  };
}

function Resend({ email }: { email: string }) {
  const { t } = useT();
  const [state, setState] = useState("");
  return (
    <p>
      <button type="button" className="link" onClick={async () => {
        const { error } = await browserDb().auth.resend({ type: "signup", email, options: { emailRedirectTo: callback("/") } });
        setState(error ? explain(error, t) : t("Yeni bağlantı gönderildi.", "A new link was sent."));
      }}>{t("Doğrulama bağlantısını yeniden gönder", "Send the confirmation link again")}</button>
      <span role="status" className="block text-ink-2">{state}</span>
    </p>
  );
}

export function SignIn({ next, providers, notice }: { next: string; providers: ("google" | "github")[]; notice?: string }) {
  const { t } = useT();
  const router = useRouter();
  const [unconfirmed, setUnconfirmed] = useState("");
  const { pending, error, onSubmit } = useSubmit(async (fd, setError) => {
    const email = String(fd.get("email")).trim();
    setUnconfirmed("");
    const { error } = await browserDb().auth.signInWithPassword({ email, password: String(fd.get("password")) });
    if (!error) { router.push(safePath(next)); router.refresh(); return; }
    if (error.code === "email_not_confirmed") return setUnconfirmed(email);
    setError(error.code === "invalid_credentials" || error.code === "validation_failed" ? t("E-posta veya şifre yanlış", "Wrong e-mail or password") : explain(error, t));
  });
  return (
    <>
      <h1>{t("Giriş yap", "Sign in")}</h1>
      <p className="mt-1.5 mb-6 text-ink-2">{t("Hesabın yok mu?", "No account yet?")} <Link className="link" href={`/kayit/?sonra=${encodeURIComponent(next)}`}>{t("Hesap aç", "Sign up")}</Link></p>
      {notice && <p role="status" className="notice mb-5 bg-warn-wash text-warn">{notice}</p>}
      <ProviderButtons providers={providers} next={next} />
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        <div><label className="label" htmlFor="email">{t("E-posta", "E-mail")}</label><input id="email" name="email" type="email" className="field" required autoComplete="email" /></div>
        <PasswordField label={t("Şifre", "Password")} />
        <Problem>{error}</Problem>
        {unconfirmed && (
          <div role="alert" className="notice space-y-1 bg-warn-wash">
            <p>{t("Önce e-posta adresini doğrula. Gelen kutuna gönderdiğimiz bağlantıya tıkla.", "Confirm your e-mail address first. Follow the link we sent to your inbox.")}</p>
            <Resend email={unconfirmed} />
          </div>
        )}
        <button className="btn btn-primary w-full" disabled={pending}>{t("Giriş yap", "Sign in")}</button>
        <p><Link className="link" href="/sifre-sifirla/">{t("Şifremi unuttum", "I forgot my password")}</Link></p>
      </form>
    </>
  );
}

export function SignUp({ next, providers }: { next: string; providers: ("google" | "github")[] }) {
  const { t, lang } = useT();
  const [sent, setSent] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (sent) head.current?.focus(); }, [sent]);
  const { pending, error, onSubmit } = useSubmit(async (fd, setError) => {
    const email = String(fd.get("email")).trim();
    const { error } = await browserDb().auth.signUp({
      email, password: String(fd.get("password")),
      options: { emailRedirectTo: callback(next), data: { full_name: String(fd.get("full_name")).trim(), lang } },
    });
    if (error && error.code !== "user_already_exists") return setError(explain(error, t));
    setSent(email);
  });
  if (sent)
    return (
      <div className="space-y-3">
        <h1 ref={head} tabIndex={-1} className="outline-none">{t("E-postanı kontrol et", "Check your e-mail")}</h1>
        <p className="text-ink-2">{t(`${sent} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıklayınca hesabın açılır.`, `We sent a confirmation link to ${sent}. Your account opens when you follow it.`)}</p>
        <p className="text-ink-2">{t("Gelmediyse istenmeyen kutusuna bak. Bu adresle zaten hesabın varsa giriş yapabilirsin.", "If it did not arrive, look in spam. If you already have an account with this address, you can sign in.")}</p>
        <Resend email={sent} />
        <p><Link className="link" href="/giris/">{t("Giriş yap", "Sign in")}</Link></p>
      </div>
    );
  return (
    <>
      <h1>{t("Hesap aç", "Sign up")}</h1>
      <p className="mt-1.5 mb-6 text-ink-2">{t("Zaten hesabın var mı?", "Already have an account?")} <Link className="link" href={`/giris/?sonra=${encodeURIComponent(next)}`}>{t("Giriş yap", "Sign in")}</Link></p>
      <ProviderButtons providers={providers} next={next} />
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        <div><label className="label" htmlFor="full_name">{t("Ad soyad", "Full name")}</label><input id="full_name" name="full_name" className="field" required maxLength={200} autoComplete="name" /></div>
        <div><label className="label" htmlFor="email">{t("E-posta", "E-mail")}</label><input id="email" name="email" type="email" className="field" required autoComplete="email" /></div>
        <PasswordField label={t("Şifre", "Password")} fresh />
        <Problem>{error}</Problem>
        <button className="btn btn-primary w-full" disabled={pending}>{t("Hesap aç", "Sign up")}</button>
        <p className="hint">{t("Hesap açarak", "By signing up you accept the")} <Link className="link" href="/gizlilik/">{t("gizlilik politikasını", "privacy policy")}</Link>{t(" kabul edersin.", ".")}</p>
      </form>
    </>
  );
}

export function ForgotPassword() {
  const { t } = useT();
  const [sent, setSent] = useState(false);
  const { pending, error, onSubmit } = useSubmit(async (fd, setError) => {
    const { error } = await browserDb().auth.resetPasswordForEmail(String(fd.get("email")).trim(), { redirectTo: callback("/sifre-sifirla/yeni/") });
    if (error && error.status === 429) return setError(explain(error, t));
    setSent(true);
  });
  return (
    <>
      <h1>{t("Şifreni sıfırla", "Reset your password")}</h1>
      {sent ? (
        <p role="status" className="mt-3 text-ink-2">{t("Bu adres kayıtlıysa bir sıfırlama bağlantısı gönderdik. Bağlantı bir saat geçerlidir ve bir kez kullanılır.", "If this address is registered, we sent a reset link. It is valid for one hour and works once.")}</p>
      ) : (
        <form method="post" onSubmit={onSubmit} className="mt-5 space-y-4">
          <div><label className="label" htmlFor="email">{t("E-posta", "E-mail")}</label><input id="email" name="email" type="email" className="field" required autoComplete="email" /></div>
          <Problem>{error}</Problem>
          <button className="btn btn-primary w-full" disabled={pending}>{t("Bağlantı gönder", "Send the link")}</button>
        </form>
      )}
    </>
  );
}

/** Checks the member's current password. Returns what is wrong with it, or nothing. */
async function wrongPassword(password: string, t: T) {
  const { data, error } = await browserDb().rpc("verify_password", { p_password: password });
  if (error) return explain(error, t);
  if (data === "rate_limit") return t("Çok fazla deneme yaptın. Bir saat sonra yeniden dene.", "Too many attempts. Try again in an hour.");
  return data === "ok" ? "" : t("Şu anki şifren yanlış.", "Your current password is wrong.");
}

/** Changes the password, or adds one to an account that signs in with Google or GitHub. */
export function PasswordChange({ ask, to }: { ask: boolean; to?: string }) {
  const { t } = useT();
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const { pending, error, onSubmit } = useSubmit(async (fd, setError) => {
    setOk(false);
    const supabase = browserDb();
    const wrong = ask && (await wrongPassword(String(fd.get("current")), t));
    if (wrong) return setError(wrong);
    const { error } = await supabase.auth.updateUser({ password: String(fd.get("password")) });
    if (error) return setError(explain(error, t));
    await supabase.auth.signOut({ scope: "others" });
    form.current?.reset();
    setOk(true);
    if (to) router.push(to);
    router.refresh();
  });
  return (
    <form ref={form} method="post" onSubmit={onSubmit} className="space-y-4">
      {ask && <PasswordField name="current" label={t("Şu anki şifre", "Current password")} />}
      <PasswordField label={t("Yeni şifre", "New password")} fresh />
      <Problem>{error}</Problem>
      {ok && <p role="status" className="notice bg-ok-wash text-ok">{t("Şifren kaydedildi. Diğer cihazlardaki oturumlar kapatıldı.", "Your password is saved. Sessions on other devices were closed.")}</p>}
      <button className="btn btn-primary" disabled={pending}>{t("Şifreyi kaydet", "Save password")}</button>
    </form>
  );
}

export function EmailChange({ ask }: { ask: boolean }) {
  const { t } = useT();
  const [sent, setSent] = useState("");
  const { pending, error, onSubmit } = useSubmit(async (fd, setError) => {
    const supabase = browserDb();
    const wrong = ask && (await wrongPassword(String(fd.get("email-password")), t));
    if (wrong) return setError(wrong);
    const email = String(fd.get("new-email")).trim();
    const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: callback("/ayarlar/") });
    if (error) return setError(explain(error, t));
    setSent(email);
  });
  if (sent) return <p role="status" className="notice bg-ok-wash text-ok">{t(`Hem şu anki adresine hem ${sent} adresine bağlantı gönderdik. İkisini de onaylayınca yeni adres geçerli olur.`, `We sent links to your current address and to ${sent}. The new address takes effect once you confirm both.`)}</p>;
  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4">
      <div><label className="label" htmlFor="new-email">{t("Yeni e-posta", "New e-mail")}</label><input id="new-email" name="new-email" type="email" className="field" required autoComplete="email" /></div>
      {ask && <PasswordField name="email-password" label={t("Şifren", "Your password")} />}
      <Problem>{error}</Problem>
      <button className="btn btn-primary" disabled={pending}>{t("Doğrulama bağlantısı gönder", "Send confirmation link")}</button>
    </form>
  );
}

export function LinkProvider({ provider }: { provider: "google" | "github" }) {
  const { t } = useT();
  const [error, setError] = useState("");
  return (
    <>
      <button type="button" className="btn btn-sm" onClick={async () => {
        const { error } = await browserDb().auth.linkIdentity({ provider, options: { redirectTo: callback("/ayarlar/") } });
        if (error) setError(explain(error, t));
      }}>{t("Ekle", "Add")}</button>
      {error && <span role="alert" className="text-nar">{error}</span>}
    </>
  );
}

export function CloseOtherSessions() {
  const { t } = useT();
  const [state, setState] = useState("");
  return (
    <>
      <button type="button" className="btn" onClick={async () => {
        const { error } = await browserDb().auth.signOut({ scope: "others" });
        setState(error ? explain(error, t) : t("Diğer cihazlardaki oturumlar kapatıldı.", "Sessions on other devices were closed."));
      }}>{t("Diğer oturumları kapat", "Close other sessions")}</button>
      <p role="status" className="mt-2 text-ink-2">{state}</p>
    </>
  );
}

/** Links from our e-mail templates land here. They work on any device, not only the one that asked. */
export function ConfirmLink({ token, type, next }: { token: string; type: string; next: string }) {
  const { t } = useT();
  const router = useRouter();
  const [state, setState] = useState<"wait" | "bad" | "half">("wait");
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    browserDb().auth.verifyOtp({ token_hash: token, type: type as "email" }).then(({ data, error }) => {
      if (error) return setState("bad");
      if (!data.session && type === "email_change") return setState("half");
      router.replace(safePath(next)); router.refresh();
    }, () => setState("bad"));
  }, [token, type, next, router]);
  if (state === "wait") return <p role="status" className="text-ink-2">{t("Bağlantı doğrulanıyor…", "Checking the link…")}</p>;
  if (state === "half") return <><h1>{t("Bu adres onaylandı", "This address is confirmed")}</h1><p className="mt-2 text-ink-2">{t("Değişikliği tamamlamak için diğer adresine gelen bağlantıya da tıkla.", "To finish, also follow the link sent to your other address.")}</p></>;
  return (
    <>
      <h1>{t("Bağlantı geçersiz", "This link is no longer valid")}</h1>
      <p className="mt-2 text-ink-2">{t("Bağlantı kullanılmış veya süresi dolmuş olabilir.", "It may have been used already or have expired.")}</p>
      <p className="mt-4 flex gap-5"><Link className="link" href="/giris/">{t("Giriş yap", "Sign in")}</Link><Link className="link" href="/sifre-sifirla/">{t("Yeni sıfırlama bağlantısı iste", "Ask for a new reset link")}</Link></p>
    </>
  );
}
