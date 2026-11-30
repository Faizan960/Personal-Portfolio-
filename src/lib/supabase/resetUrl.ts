/**
 * Builds the canonical password-reset callback URL for the current origin
 * (or NEXT_PUBLIC_SITE_URL when configured).
 * Always includes the trailing slash required by Next.js (`trailingSlash: true`).
 */
export function buildPasswordResetRedirectUrl(origin?: string): string {
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const resolvedOrigin =
    origin ??
    (envSiteUrl && envSiteUrl.length > 0
      ? envSiteUrl
      : typeof window !== "undefined"
      ? window.location.origin
      : "");
  const cleanOrigin = resolvedOrigin.replace(/\/+$/, "");
  return cleanOrigin
    ? `${cleanOrigin}/admin/reset-password/`
    : "/admin/reset-password/";
}
