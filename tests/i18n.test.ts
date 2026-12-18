import { describe, expect, it } from "vitest";
import { getDictionary, localePath, resolveLocale, swapLocalePath } from "@/lib/i18n";

describe("Bilingual i18n Helpers & Parity", () => {
  it("defaults to Thai for unknown locales and builds localized paths", () => {
    expect(resolveLocale("th")).toBe("th");
    expect(resolveLocale("en")).toBe("en");
    expect(resolveLocale("fr")).toBe("th");
    expect(localePath("en", "/services")).toBe("/en/services");
    expect(localePath("th", "/")).toBe("/th");
    expect(swapLocalePath("/th/services/natal-chart", "en")).toBe("/en/services/natal-chart");
    expect(swapLocalePath("/en", "th")).toBe("/th");
  });

  it("keeps identical top-level dictionary sections in TH and EN", () => {
    const th = getDictionary("th");
    const en = getDictionary("en");
    expect(Object.keys(th).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(th.status).sort()).toEqual(Object.keys(en.status).sort());
    expect(Object.keys(th.nav).sort()).toEqual(Object.keys(en.nav).sort());
  });
});
