/** Prețul pachetului de 3 scene, în euro. Schimbă doar această valoare. */
export const PRICE_EUR = 5;

/** Numărul public KipZone, același ca la overlay studio. Nu este un secret. */
export const WHATSAPP_NUMBER = '491794487220';

export function priceLabel(amount = PRICE_EUR) {
  const value = Number(amount);
  const safe = Number.isFinite(value) ? value : PRICE_EUR;
  const euros = Number.isInteger(safe)
    ? String(safe)
    : new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safe);
  return `Pachet 3 scene (Start, Pauză, Ending) · ${euros} €`;
}

export const PRICE_LABEL = priceLabel(PRICE_EUR);
