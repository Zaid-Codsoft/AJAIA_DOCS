import { describe, it, expect } from "vitest";
import {
  getAccessLevel,
  canView,
  canEdit,
  canManage,
  isValidPermission,
  type ShareLike,
} from "@/lib/access";

const doc = { ownerId: "owner-1" };

const shares: ShareLike[] = [
  { userId: "editor-1", permission: "EDIT" },
  { userId: "viewer-1", permission: "VIEW" },
];

describe("getAccessLevel", () => {
  it("returns OWNER for the document owner (ownership beats shares)", () => {
    expect(getAccessLevel("owner-1", doc, shares)).toBe("OWNER");
  });

  it("returns EDIT for a user shared with EDIT permission", () => {
    expect(getAccessLevel("editor-1", doc, shares)).toBe("EDIT");
  });

  it("returns VIEW for a user shared with VIEW permission", () => {
    expect(getAccessLevel("viewer-1", doc, shares)).toBe("VIEW");
  });

  it("returns NONE for a user with no share entry", () => {
    expect(getAccessLevel("stranger", doc, shares)).toBe("NONE");
  });

  it("returns NONE for an unauthenticated (null) user", () => {
    expect(getAccessLevel(null, doc, shares)).toBe("NONE");
  });

  it("treats an unknown permission string as VIEW (fail-safe)", () => {
    const weird: ShareLike[] = [{ userId: "u", permission: "SUPERADMIN" }];
    expect(getAccessLevel("u", doc, weird)).toBe("VIEW");
  });
});

describe("canView / canEdit / canManage", () => {
  it("owner can view, edit, and manage", () => {
    expect(canView("owner-1", doc, shares)).toBe(true);
    expect(canEdit("owner-1", doc, shares)).toBe(true);
    expect(canManage("owner-1", doc)).toBe(true);
  });

  it("EDIT collaborator can view and edit but not manage", () => {
    expect(canView("editor-1", doc, shares)).toBe(true);
    expect(canEdit("editor-1", doc, shares)).toBe(true);
    expect(canManage("editor-1", doc)).toBe(false);
  });

  it("VIEW collaborator can view but not edit or manage", () => {
    expect(canView("viewer-1", doc, shares)).toBe(true);
    expect(canEdit("viewer-1", doc, shares)).toBe(false);
    expect(canManage("viewer-1", doc)).toBe(false);
  });

  it("stranger can do nothing", () => {
    expect(canView("stranger", doc, shares)).toBe(false);
    expect(canEdit("stranger", doc, shares)).toBe(false);
    expect(canManage("stranger", doc)).toBe(false);
  });
});

describe("isValidPermission", () => {
  it("accepts VIEW and EDIT", () => {
    expect(isValidPermission("VIEW")).toBe(true);
    expect(isValidPermission("EDIT")).toBe(true);
  });
  it("rejects anything else", () => {
    expect(isValidPermission("edit")).toBe(false);
    expect(isValidPermission("ADMIN")).toBe(false);
    expect(isValidPermission(null)).toBe(false);
    expect(isValidPermission(undefined)).toBe(false);
  });
});
