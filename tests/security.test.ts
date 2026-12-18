import { describe, expect, it } from "vitest";
import { createSessionToken, hasAnyRole, verifySessionToken } from "@/lib/auth";
import { checkRateLimit, resetRateLimitsForTest } from "@/lib/rate-limit";

describe("Security, Sessions & Rate Limiting", () => {
  it("signs and verifies valid session tokens and rejects tampered tokens", () => {
    const token = createSessionToken({
      id: "usr-1",
      email: "user@example.com",
      name: "Test",
      roles: ["customer"],
      provider: "local",
    });
    const decoded = verifySessionToken(token);
    expect(decoded?.id).toBe("usr-1");
    expect(decoded?.roles).toEqual(["customer"]);

    const tampered = `${token.slice(0, -4)}XXXX`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("rejects expired session tokens", () => {
    const expired = createSessionToken(
      { id: "usr-2", email: "a@b.com", name: "A", roles: ["admin"], provider: "local" },
      -10
    );
    expect(verifySessionToken(expired)).toBeNull();
  });

  it("enforces RBAC role checks", () => {
    const customer = { id: "1", email: "c@x.com", name: "C", roles: ["customer" as const], provider: "local" as const };
    const astro = { id: "2", email: "a@x.com", name: "A", roles: ["astrologer" as const], provider: "local" as const };
    expect(hasAnyRole(customer, ["admin", "astrologer"])).toBe(false);
    expect(hasAnyRole(astro, ["admin", "astrologer"])).toBe(true);
    expect(hasAnyRole(null, ["customer"])).toBe(false);
  });

  it("enforces sliding-window rate limits", () => {
    resetRateLimitsForTest();
    expect(checkRateLimit("k1", { limit: 2, windowMs: 10_000 }).allowed).toBe(true);
    expect(checkRateLimit("k1", { limit: 2, windowMs: 10_000 }).allowed).toBe(true);
    expect(checkRateLimit("k1", { limit: 2, windowMs: 10_000 }).allowed).toBe(false);
  });
});
