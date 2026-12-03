import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";

export type TokenType = "access" | "refresh";
export type AccessPayload = { sub: string; jti: string; iat?: number; type?: TokenType };

export type JwtConfig = {
  secret: string;
  issuer: string;
  audience: string;
  /** Defaults to 15m. */
  accessTtl?: string;
  /** Defaults to 7d. */
  refreshTtl?: string;
  /** Defaults to 24h. */
  verifyTtl?: string;
};

const TTL_RE = /^(\d+)\s*([smhd])$/i;
const TTL_MULT: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

/** Parse "15m" / "7d" / "30s" / "2h" into milliseconds. Falls back when invalid. */
export function ttlToMs(ttl: string, fallbackMs: number): number {
  const match = ttl.trim().match(TTL_RE);
  if (!match) return fallbackMs;
  return Number(match[1]) * (TTL_MULT[match[2].toLowerCase()] ?? 0) || fallbackMs;
}

/**
 * Create a JWT service bound to one issuer/audience/secret.
 *
 * Access and refresh tokens are type-tagged and must never be interchangeable:
 * a refresh token replayed as an access token would bypass rotation/revocation
 * for its whole lifetime.
 */
export function createJwtService(config: JwtConfig) {
  const accessTtl = config.accessTtl ?? "15m";
  const refreshTtl = config.refreshTtl ?? "7d";
  const verifyTtl = config.verifyTtl ?? "24h";

  const sign = (payload: Record<string, unknown>, expiresIn: string): string =>
    jwt.sign(payload, config.secret, {
      algorithm: "HS256",
      expiresIn: expiresIn as SignOptions["expiresIn"],
      issuer: config.issuer,
      audience: config.audience,
    });

  const verify = (token: string): Record<string, unknown> =>
    jwt.verify(token, config.secret, {
      algorithms: ["HS256"],
      issuer: config.issuer,
      audience: config.audience,
    }) as Record<string, unknown>;

  return {
    accessCookieMaxAge: (): number => ttlToMs(accessTtl, 15 * 60 * 1000),
    refreshCookieMaxAge: (): number => ttlToMs(refreshTtl, 7 * 24 * 3600 * 1000),

    signAccessToken(userId: string, jti: string): string {
      return sign({ sub: userId, jti, type: "access" }, accessTtl);
    },

    signRefreshToken(userId: string, jti: string): string {
      return sign({ sub: userId, jti, type: "refresh" }, refreshTtl);
    },

    verifyToken(token: string, expectedType: TokenType): AccessPayload {
      const payload = verify(token) as AccessPayload;
      if (payload.type !== expectedType) throw new Error("Invalid token type.");
      return payload;
    },

    signVerifyToken(userId: string, email: string): string {
      return sign({ sub: userId, email, type: "email-verify" }, verifyTtl);
    },

    verifyVerifyToken(token: string): { sub: string; email: string } {
      const payload = verify(token) as { sub?: string; email?: string; type?: string };
      if (payload.type !== "email-verify" || !payload.sub || !payload.email) {
        throw new Error("Invalid verification token.");
      }
      return { sub: payload.sub, email: payload.email };
    },
  };
}

export type JwtService = ReturnType<typeof createJwtService>;
