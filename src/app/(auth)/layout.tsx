import { Icon3D, wallStyle } from "@/components/art/art";
import { Tilt } from "@/components/art/tilt";
import { getT } from "@/lib/i18n";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <section className="-mb-28 grid min-h-[calc(100svh-4.25rem)] lg:grid-cols-[1fr_1.1fr]">
      <div className="mx-auto w-full max-w-[27rem] self-center px-4 py-14">{children}</div>
      <div className="wall on-dark hidden items-center justify-center text-white [background-size:100rem]! lg:flex" style={wallStyle("cobalt", "giris")}>
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#1628a4b3,#1628a433)]" />
        <Tilt className="relative w-[min(68%,30rem)]"><Icon3D name="mark" eager className="h-auto w-full" /></Tilt>
        <p className="display absolute bottom-10 left-10 max-w-[14ch] text-[2.4rem] leading-[1]">{t("Ya olursa?", "What if?")}</p>
      </div>
    </section>
  );
}
