import { Icon3D, wallStyle } from "@/components/art/art";
import { Tilt } from "@/components/art/tilt";
import { getT } from "@/lib/i18n";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <section className="-mb-28 grid content-start lg:min-h-[calc(100svh-4.25rem)] lg:grid-cols-[1fr_1.1fr] lg:content-stretch">
      <div className="wall on-dark flex h-44 items-center justify-between gap-6 px-4 text-white [background-size:60rem]! sm:px-8 lg:order-last lg:h-auto lg:justify-center lg:[background-size:100rem]!" style={wallStyle("cobalt", "giris")}>
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,#1628a4,#1628a433)] lg:bg-[radial-gradient(circle_at_50%_40%,#1628a4b3,#1628a433)]" />
        <p className="display relative text-[2rem] leading-[1] lg:absolute lg:bottom-10 lg:left-10 lg:text-[2.4rem]">{t("Ya tutarsa?", "What if it works?")}</p>
        <Tilt className="relative w-40 lg:w-[min(68%,30rem)]"><Icon3D name="mark" eager className="h-auto w-full" /></Tilt>
      </div>
      <div className="mx-auto w-full max-w-[27rem] px-4 pt-10 pb-24 lg:self-center lg:py-14">{children}</div>
    </section>
  );
}
