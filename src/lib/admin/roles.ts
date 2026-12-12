/** Rules for granting and revoking the admin role (pure, tested). */

export type Role = "customer" | "admin";

export type RoleProblem = "self" | "last_admin" | "unchanged" | "anonymized" | "unconfirmed";

/**
 * Why a role change must be refused, or null when it is allowed.
 * - an admin cannot change their own role (no accidental self-lockout; another admin must do it),
 * - the last admin can never be removed,
 * - only accounts with a confirmed e-mail can become admins.
 */
export function roleChangeProblem(input: {
  actorId: string;
  targetId: string;
  currentRole: Role;
  newRole: Role;
  adminCount: number;
  anonymized?: boolean;
  emailConfirmed?: boolean;
}): RoleProblem | null {
  if (input.actorId === input.targetId) return "self";
  if (input.currentRole === input.newRole) return "unchanged";
  if (input.newRole === "admin") {
    if (input.anonymized) return "anonymized";
    if (input.emailConfirmed === false) return "unconfirmed";
    return null;
  }
  if (input.adminCount <= 1) return "last_admin";
  return null;
}
