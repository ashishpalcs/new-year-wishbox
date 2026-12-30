/** Resolves the public site origin from deployment environment variables. */
export function siteOrigin(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!raw) return undefined;
  return (raw.startsWith("http") ? raw : `https://${raw}`).replace(/\/+$/, "");
}
