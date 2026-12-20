// app/sitemap.js
export default function sitemap() {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.potomanager.com";
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/privacy-policy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
