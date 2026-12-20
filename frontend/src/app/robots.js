// app/robots.js
export default function robots() {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://potomanager.com";
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${base}/sitemap.xml`,
  };
}
