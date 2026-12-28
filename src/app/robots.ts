import { siteUrl } from "@/lib/format";
export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/yonetim/", "/ayarlar/", "/calisma-alani/", "/bildirimler/", "/auth/", "/ekip/basvuru/"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
