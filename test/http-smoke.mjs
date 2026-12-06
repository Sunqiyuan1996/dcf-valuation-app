const base = (process.env.APP_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const response = await fetch(base);
if (!response.ok) throw new Error(`Home page returned HTTP ${response.status}`);
const html = await response.text();
for (const expected of ['VALUATION DESK', 'Ticker symbol', 'Value it', 'Daily opportunity screen']) {
  if (!html.includes(expected)) throw new Error(`Rendered page is missing: ${expected}`);
}
console.log(`pass UI HTTP smoke test (${base})`);

const invalid = await fetch(`${base}/api/valuation`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ticker: 'AAPL', financialOverrides: { sharePrice: 0 } }),
});
if (invalid.status !== 400 || !(await invalid.json()).error?.includes('greater than zero')) {
  throw new Error('Invalid manual share price was not rejected before valuation');
}
console.log('pass manual input API validation');
