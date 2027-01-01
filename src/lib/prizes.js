/** "₹40,000", "₹10,000 cash", "10k" or "1.5 lakh" as a number. Anything that is not rupees counts as 0. */
export function amountOf(text = '') {
  const [, digits, scale = ''] = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(k\b|lakhs?\b|lacs?\b)?/i) ?? [];
  if (!digits || !(scale || /₹|\brs\b|\binr\b/i.test(text) || /^[\d,.\s]+$/.test(text))) return 0;
  return Math.round(Number(digits.replace(/,/g, '')) * (/^k/i.test(scale) ? 1000 : scale ? 100000 : 1));
}

export const money = (amount) => `₹${amount.toLocaleString('en-IN')}`;

/** What one line of the prize list costs in all. */
export const costOf = (prize) => amountOf(prize.amount) * (prize.winners || 1);

export const sumOf = (prizes) => prizes.reduce((sum, prize) => sum + costOf(prize), 0);

/**
 * How the money is shared out: a part of the whole (0 to 1) for each prize. The total typed by the
 * admin may hold more than this list, such as prizes for tracks. That becomes `rest`.
 */
export function sharesOf({ items, total }) {
  const listed = sumOf(items);
  if (!listed) return null;
  const whole = Math.max(listed, amountOf(total));
  return { parts: items.map((prize) => costOf(prize) / whole), rest: (whole - listed) / whole };
}
