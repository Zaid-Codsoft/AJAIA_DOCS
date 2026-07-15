// Pure input-validation helpers, kept side-effect free for easy unit testing.

// Pragmatic email check — good enough for form validation without a huge regex.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 80;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Returns an error message if the password is invalid, or null if it's OK. */
export function passwordIssue(password: unknown): string | null {
  if (typeof password !== "string" || password.length === 0) {
    return "Password is required.";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

/** Returns an error message if the name is invalid, or null if it's OK. */
export function nameIssue(name: unknown): string | null {
  if (typeof name !== "string" || name.trim().length === 0) {
    return "Name is required.";
  }
  if (name.trim().length > MAX_NAME_LENGTH) {
    return `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }
  return null;
}
