import { describe, expect, it } from "vitest";
import { bookingCreateSchema, bookingStatusEnum, registerSchema } from "@/lib/validation";

describe("Validation Schemas", () => {
  it("supports all 8 required booking statuses", () => {
    const expected = [
      "pending",
      "awaiting_payment",
      "confirmed",
      "assigned",
      "in_progress",
      "completed",
      "cancelled",
      "refunded",
    ];
    for (const s of expected) {
      expect(bookingStatusEnum.safeParse(s).success).toBe(true);
    }
    expect(bookingStatusEnum.safeParse("invalid_status").success).toBe(false);
  });

  it("accepts booking when birth_time_unknown is true", () => {
    const res = bookingCreateSchema.safeParse({
      service_id: "srv-horathainu",
      full_name: "Somchai",
      email: "somchai@example.com",
      birth_date: "1990-01-15",
      birth_time_unknown: true,
      appointment_date: "2027-01-10",
      appointment_time: "10:00",
      consent: true,
    });
    expect(res.success).toBe(true);
  });

  it("rejects registration with short password or missing consent", () => {
    expect(
      registerSchema.safeParse({ full_name: "A", email: "a@b.com", password: "123", consent: true }).success
    ).toBe(false);
    expect(
      registerSchema.safeParse({ full_name: "Alice", email: "a@b.com", password: "password123", consent: false }).success
    ).toBe(false);
  });
});
