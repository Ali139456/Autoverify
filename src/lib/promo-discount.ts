/** Pure price helper — safe to import from client components (contains no codes). */
export function applyPercentDiscount(
  priceCents: number,
  percentOff: number,
): number {
  return Math.max(0, Math.round((priceCents * (100 - percentOff)) / 100));
}
