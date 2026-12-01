const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 19990 -> "R$ 199,90". The API always speaks integer cents. */
export function formatCents(cents: number, currency = 'BRL'): string {
  if (currency === 'BRL') return brl.format(cents / 100);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(cents / 100);
}

/** 19990 -> "199,90" — value suitable for a text input. */
export function centsToInput(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(cents));
  const reais = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}${reais},${rest}`;
}

/**
 * Parses a user-typed BRL amount into integer cents without floating point
 * arithmetic. Accepts "199,90", "1.234,56", "R$ 10" and "10.5"; US-style "1,234.56" is
 * rejected (pt-BR input). Returns null when the input is not a number.
 *
 * Rules:
 * - if there is a comma, it is the decimal separator and dots are thousands;
 * - otherwise a single dot followed by 1–2 digits is a decimal separator;
 * - any other dot is treated as a thousands separator.
 */
export function parseBRLToCents(input: string): number | null {
  const cleaned = input.replace(/R\$/gi, '').replace(/\s/g, '');
  if (!/^-?[\d.,]+$/.test(cleaned)) return null;

  const negative = cleaned.startsWith('-');
  const body = negative ? cleaned.slice(1) : cleaned;

  let intPart: string;
  let decPart = '';
  if (body.includes(',')) {
    const parts = body.split(',');
    if (parts.length !== 2) return null;
    intPart = parts[0]!.replace(/\./g, '');
    decPart = parts[1]!;
  } else {
    const lastDot = body.lastIndexOf('.');
    const tail = lastDot >= 0 ? body.slice(lastDot + 1) : '';
    if (lastDot >= 0 && body.indexOf('.') === lastDot && tail.length >= 1 && tail.length <= 2) {
      intPart = body.slice(0, lastDot);
      decPart = tail;
    } else {
      intPart = body.replace(/\./g, '');
    }
  }

  if (decPart.length > 2 || !/^\d*$/.test(intPart) || !/^\d*$/.test(decPart)) return null;
  if (intPart === '' && decPart === '') return null;

  const cents = Number(intPart || '0') * 100 + Number(decPart.padEnd(2, '0') || '0');
  if (!Number.isSafeInteger(cents)) return null;
  return negative ? -cents : cents;
}
