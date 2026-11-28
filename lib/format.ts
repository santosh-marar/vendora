const priceFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** "रु. 1,500" / "रु. 1,499.5" — Nepali rupee with lakh-style grouping. */
export function formatPrice(amount: number | null | undefined) {
  return `रु. ${priceFormatter.format(amount ?? 0)}`;
}

/** Stagger delay for list entrances: short steps, capped so long lists don't wait. */
export function staggerDelay(index: number, step = 40, max = 400) {
  return { animationDelay: `${Math.min(index * step, max)}ms` };
}
