import { centsToInput, formatCents, parseBRLToCents } from '../money';

// Intl uses a non-breaking space between "R$" and the number.
const norm = (s: string) => s.replace(/\s/g, ' ');

describe('formatCents', () => {
  it('formats integer cents as BRL', () => {
    expect(norm(formatCents(19990))).toBe('R$ 199,90');
    expect(norm(formatCents(0))).toBe('R$ 0,00');
    expect(norm(formatCents(5))).toBe('R$ 0,05');
    expect(norm(formatCents(123456789))).toBe('R$ 1.234.567,89');
  });
});

describe('centsToInput', () => {
  it('renders cents as an editable pt-BR value', () => {
    expect(centsToInput(19990)).toBe('199,90');
    expect(centsToInput(5)).toBe('0,05');
    expect(centsToInput(100000)).toBe('1000,00');
  });

  it('round-trips through parseBRLToCents', () => {
    for (const cents of [1, 99, 100, 19990, 123456789]) {
      expect(parseBRLToCents(centsToInput(cents))).toBe(cents);
    }
  });
});

describe('parseBRLToCents', () => {
  it.each([
    ['199,90', 19990],
    ['199,9', 19990],
    ['199', 19900],
    ['1.234,56', 123456],
    ['R$ 1.234,56', 123456],
    ['10.5', 1050],
    ['10.50', 1050],
    ['1.000', 100000],
    ['0,01', 1],
    [',5', 50],
  ])('parses %p as %p cents', (input, cents) => {
    expect(parseBRLToCents(input)).toBe(cents);
  });

  it('avoids floating point errors', () => {
    // 0.1 + 0.2 style bugs: 19.99 * 100 === 1998.9999999999998 in JS
    expect(parseBRLToCents('19,99')).toBe(1999);
    expect(parseBRLToCents('1.005,07')).toBe(100507);
  });

  it.each(['', 'abc', '1,2,3', '10,999', '1,234.56', '12a'])('rejects %p', (input) => {
    expect(parseBRLToCents(input)).toBeNull();
  });
});
