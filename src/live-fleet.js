
// The response owns the inventory snapshot. Never replace visible inventory after paint.
export const publicPageState = typeof document !== 'undefined'
  ? JSON.parse(document.getElementById('public-page-state')?.textContent || 'null') : null;
export const isPublicRendered = Boolean(publicPageState);
export const fleet = publicPageState?.fleet ?? (await import('./fleet-data.js')).fleet;
export function formatPrice(price) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(price);
}

export function formatCategory(category) {
  const label = category.split(" ")[0];
  return label === "suv" ? "SUV" : label;
}
export function getVehicle(slug) { return fleet.find(car => car.slug === slug); }
