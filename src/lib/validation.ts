/**
 * Shared validation helpers aligned with shoply-api, shoply, and shoply-rider.
 */

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidNigerianPhone(value: string): boolean {
  const cleaned = value.replace(/[\s\-()]/g, '');
  return /^(\+?234|0)(70|80|81|90|91)\d{8}$/.test(cleaned);
}

export function isValidEmailOrNigerianPhone(value: string): boolean {
  const trimmed = value.trim();
  return isValidEmail(trimmed) || isValidNigerianPhone(trimmed);
}
