export const eur = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2
  });
  
  export const pct = new Intl.NumberFormat("en-IE", {
    style: "percent",
    maximumFractionDigits: 2
  });
  
  export function toNumberSafe(v: string): number {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }