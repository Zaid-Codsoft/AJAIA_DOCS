import { describe, it, expect } from "vitest";
import {
  isValidEmail,
  normalizeEmail,
  passwordIssue,
  nameIssue,
  MIN_PASSWORD_LENGTH,
} from "@/lib/validation";

describe("isValidEmail", () => {
  it("accepts well-formed addresses", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    expect(isValidEmail("jane.doe@example.com")).toBe(true);
    expect(isValidEmail("  spaced@example.com  ")).toBe(true);
  });
  it("rejects malformed addresses", () => {
    expect(isValidEmail("no-at")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a b@c.com")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
});

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Jane@Example.COM ")).toBe("jane@example.com");
  });
});

describe("passwordIssue", () => {
  it("returns null for a valid password", () => {
    expect(passwordIssue("supersecret")).toBeNull();
  });
  it("flags missing or short passwords", () => {
    expect(passwordIssue("")).toMatch(/required/i);
    expect(passwordIssue(undefined)).toMatch(/required/i);
    expect(passwordIssue("a".repeat(MIN_PASSWORD_LENGTH - 1))).toMatch(
      /at least/i
    );
  });
});

describe("nameIssue", () => {
  it("returns null for a valid name", () => {
    expect(nameIssue("Jane Doe")).toBeNull();
  });
  it("flags empty or overly long names", () => {
    expect(nameIssue("   ")).toMatch(/required/i);
    expect(nameIssue("x".repeat(200))).toMatch(/fewer/i);
  });
});
