/** Prețul scenei, în euro. Schimbă doar această valoare. */
export const PRICE_EUR = 15;

/** Numărul public KipZone, același ca la overlay studio. Nu este un secret. */
export const WHATSAPP_NUMBER = '491794487220';

export function priceLabel(amount = PRICE_EUR) {
  const value = Number(amount);
  const safe = Number.isFinite(value) ? value : PRICE_EUR;
  return `${new Intl.NumberFormat('ro-RO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safe)} €`;
}

export const PRICE_LABEL = priceLabel(PRICE_EUR);
