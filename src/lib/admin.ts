export const SUPERADMIN_EMAIL = 'yanuarganipratamax@gmail.com';

export function isSuperadminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === SUPERADMIN_EMAIL);
}
