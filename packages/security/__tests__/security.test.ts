import {
  canAccessPage,
  codeChallenge,
  createJwtService,
  generateTotp,
  newBackupCodes,
  newCodeVerifier,
  newMfaSecret,
  newOAuthState,
  otpauthUrl,
  randomToken,
  safeEqual,
  sha256,
  slugify,
  ttlToMs,
  verifyTotp,
} from "../src";

const JWT_CONFIG = {
  secret: "0123456789abcdef0123456789abcdef",
  issuer: "baseware-test",
  audience: "baseware-test-web",
  accessTtl: "15m",
  refreshTtl: "7d",
};

describe("hashing and identifiers", () => {
  it("hashes with sha256", () => {
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("creates random hex tokens with the requested size", () => {
    const token = randomToken(16);
    expect(token).toMatch(/^[a-f0-9]{32}$/);
    expect(randomToken(16)).not.toBe(token);
  });

  it("slugifies without accents and caps at 60 chars", () => {
    expect(slugify("  Ação & Co.  ")).toBe("acao-co");
    expect(slugify("x".repeat(100))).toHaveLength(60);
  });
});

describe("TOTP", () => {
  it("generates a base32 secret and a 6-digit code", () => {
    const secret = newMfaSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(generateTotp(secret, 1_700_000_000_000)).toMatch(/^\d{6}$/);
  });

  it("accepts the current code and the adjacent step", () => {
    const secret = newMfaSecret();
    const now = 1_700_000_000_000;
    expect(verifyTotp(secret, generateTotp(secret, now), 1, now)).toBe(true);
    expect(verifyTotp(secret, generateTotp(secret, now + 30_000), 1, now)).toBe(true);
  });

  it("rejects codes outside the window and malformed input", () => {
    const secret = newMfaSecret();
    const now = 1_700_000_000_000;
    expect(verifyTotp(secret, generateTotp(secret, now + 3 * 30_000), 1, now)).toBe(false);
    expect(verifyTotp(secret, "12345", 1, now)).toBe(false);
    expect(verifyTotp(secret, "abcdef", 1, now)).toBe(false);
  });

  it("builds an otpauth URL and backup codes", () => {
    expect(otpauthUrl("JBSWY3DPEHPK3PXP", "a@b.co")).toContain("otpauth://totp/Baseware:a%40b.co");
    const codes = newBackupCodes(8);
    expect(codes).toHaveLength(8);
    expect(new Set(codes).size).toBe(8);
    expect(codes[0]).toMatch(/^[a-f0-9]{12}$/);
  });
});

describe("OAuth PKCE and state", () => {
  it("matches the RFC 7636 S256 test vector", () => {
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    expect(codeChallenge(verifier)).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("creates a verifier and a state with enough entropy", () => {
    expect(newCodeVerifier()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newOAuthState()).toMatch(/^[a-f0-9]{64}$/);
  });

  it("compares strings in constant time without length leaks", () => {
    expect(safeEqual("same", "same")).toBe(true);
    expect(safeEqual("same", "diff")).toBe(false);
    expect(safeEqual("short", "longer")).toBe(false);
  });
});

describe("RBAC page policy", () => {
  const base = { isAdmin: false, allowedPages: [] as string[], configured: true };

  it("lets admins bypass", () => {
    expect(canAccessPage({ ...base, isAdmin: true, configured: false }, ["audit"])).toBe(true);
  });

  it("blocks when configured is false", () => {
    expect(canAccessPage({ ...base, configured: false }, ["audit"])).toBe(false);
  });

  it("allows all pages when the allowlist is empty (legacy mode)", () => {
    expect(canAccessPage(base, ["audit"])).toBe(true);
  });

  it("requires a key match when the allowlist is non-empty", () => {
    expect(canAccessPage({ ...base, allowedPages: ["audit"] }, ["billing", "audit"])).toBe(true);
    expect(canAccessPage({ ...base, allowedPages: ["audit"] }, ["billing"])).toBe(false);
  });
});

describe("JWT service", () => {
  const service = createJwtService(JWT_CONFIG);

  it("accepts the matching token type and exposes sub/jti", () => {
    const access = service.signAccessToken("u1", "access-jti");
    expect(service.verifyToken(access, "access")).toMatchObject({ sub: "u1", jti: "access-jti", type: "access" });
  });

  it("rejects a refresh token replayed as an access token", () => {
    const refresh = service.signRefreshToken("u1", "refresh-jti");
    expect(() => service.verifyToken(refresh, "access")).toThrow("Invalid token type.");
  });

  it("rejects an access token used as a refresh token", () => {
    const access = service.signAccessToken("u1", "access-jti");
    expect(() => service.verifyToken(access, "refresh")).toThrow("Invalid token type.");
  });

  it("round-trips the email-verification token", () => {
    const token = service.signVerifyToken("u1", "a@b.co");
    expect(service.verifyVerifyToken(token)).toEqual({ sub: "u1", email: "a@b.co" });
  });

  it("rejects malformed tokens", () => {
    expect(() => service.verifyToken("not-a-jwt", "access")).toThrow();
  });

  it("parses TTLs and exposes cookie max ages", () => {
    expect(ttlToMs("15m", 1)).toBe(900_000);
    expect(ttlToMs("7d", 1)).toBe(604_800_000);
    expect(ttlToMs("nope", 42)).toBe(42);
    expect(service.accessCookieMaxAge()).toBe(900_000);
    expect(service.refreshCookieMaxAge()).toBe(604_800_000);
  });
});
