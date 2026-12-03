import { createJwtService } from "@baseware/security";
import type { AccessPayload, TokenType } from "@baseware/security";
import { env } from "@/env";

const service = createJwtService({
  secret: env.JWT_SECRET,
  issuer: env.JWT_ISSUER,
  audience: env.JWT_AUDIENCE,
  accessTtl: env.ACCESS_TOKEN_TTL,
  refreshTtl: env.REFRESH_TOKEN_TTL,
});

export type { AccessPayload, TokenType };
export { ttlToMs } from "@baseware/security";

export function accessCookieMaxAge(): number {
  return service.accessCookieMaxAge();
}

export function refreshCookieMaxAge(): number {
  return service.refreshCookieMaxAge();
}

export function signAccessToken(userId: string, jti: string): string {
  return service.signAccessToken(userId, jti);
}

export function signRefreshToken(userId: string, jti: string): string {
  return service.signRefreshToken(userId, jti);
}

/** Verify a token and enforce its type. Refresh tokens never validate as access tokens. */
export function verifyToken(token: string, expectedType: TokenType): AccessPayload {
  return service.verifyToken(token, expectedType);
}

export function signVerifyToken(userId: string, email: string): string {
  return service.signVerifyToken(userId, email);
}

export function verifyVerifyToken(token: string): { sub: string; email: string } {
  return service.verifyVerifyToken(token);
}
