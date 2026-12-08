import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/lib/validators/auth.validator";

describe("auth validators", () => {
  it("rejects invalid email or short password on login", () => {
    const res = loginSchema.safeParse({
      email: "not-an-email",
      password: "123",
    });
    expect(res.success).toBe(false);
  });

  it("normalizes email casing and whitespace on login", () => {
    const res = loginSchema.safeParse({
      email: "  Player@Pickleball.ph ",
      password: "StrongPassword123",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.email).toBe("player@pickleball.ph");
    }
  });

  it("requires fullName on registration", () => {
    const missingName = registerSchema.safeParse({
      fullName: "A",
      email: "player@pickleball.ph",
      password: "StrongPassword123",
    });
    expect(missingName.success).toBe(false);

    const valid = registerSchema.safeParse({
      fullName: "Juan Dela Cruz",
      email: "player@pickleball.ph",
      password: "StrongPassword123",
    });
    expect(valid.success).toBe(true);
  });
});
