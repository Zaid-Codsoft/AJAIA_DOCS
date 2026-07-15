// Pure, framework-free access-control logic.
// Kept side-effect free so it can be unit tested in isolation (see src/test/access.test.ts).

export type Permission = "VIEW" | "EDIT";
export type AccessLevel = "OWNER" | "EDIT" | "VIEW" | "NONE";

export interface DocumentLike {
  ownerId: string;
}

export interface ShareLike {
  userId: string;
  permission: string; // "VIEW" | "EDIT"
}

export const PERMISSIONS: Permission[] = ["VIEW", "EDIT"];

export function isValidPermission(value: unknown): value is Permission {
  return value === "VIEW" || value === "EDIT";
}

/**
 * Resolve the effective access level a user has to a document.
 * Ownership always wins over any share entry.
 */
export function getAccessLevel(
  userId: string | null | undefined,
  doc: DocumentLike,
  shares: ShareLike[]
): AccessLevel {
  if (!userId) return "NONE";
  if (doc.ownerId === userId) return "OWNER";

  const share = shares.find((s) => s.userId === userId);
  if (!share) return "NONE";
  return share.permission === "EDIT" ? "EDIT" : "VIEW";
}

export function canView(
  userId: string | null | undefined,
  doc: DocumentLike,
  shares: ShareLike[]
): boolean {
  return getAccessLevel(userId, doc, shares) !== "NONE";
}

export function canEdit(
  userId: string | null | undefined,
  doc: DocumentLike,
  shares: ShareLike[]
): boolean {
  const level = getAccessLevel(userId, doc, shares);
  return level === "OWNER" || level === "EDIT";
}

/** Only the owner may share, rename permissions, or delete a document. */
export function canManage(
  userId: string | null | undefined,
  doc: DocumentLike
): boolean {
  return !!userId && doc.ownerId === userId;
}
