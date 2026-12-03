import { env } from "@/env";
export { codeChallenge, newCodeVerifier, newOAuthState, safeEqual } from "@baseware/security";

/** App-specific callback URL binding; the PKCE/state primitives live in @baseware/security. */
export function oauthRedirectUri(provider: string): string {
  return `${env.API_PUBLIC_URL.replace(/\/$/, "")}/auth/oauth/${provider}/callback`;
}
