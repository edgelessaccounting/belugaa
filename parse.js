/**
 * Pulls the CBUAE rates we need out of the exchange-rates page text.
 * Kept separate from scrape.js so it can be tested without a browser.
 */

// Page label -> ISO code. Labels must match the start of a table row exactly
// ("US Dollar" must not match "Australian Dollar").
export const CURRENCIES = {
  EUR: 'Euro',
  USD: 'US Dollar',
  GBP: 'GB Pound'
};

const MONTHS = {
  january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
  july: '07', august: '08', september: '09', october: '10', november: '11', december: '12'
};

export function parseRates(text) {
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  const rates = {};
  const missing = [];

  for (const [code, label] of Object.entries(CURRENCIES)) {
    const re = new RegExp('^' + label.replace(/ /g, '\\s+') + '\\s*[\\t:]?\\s*(\\d+\\.\\d{3,10})\\s*$', 'i');
    const hit = lines.map(l => l.match(re)).find(Boolean);
    if (hit) rates[code] = parseFloat(hit[1]);
    else missing.push(code);
  }

  // "Last updated: Friday 20 November 2026 06:05:21 PM"
  let rateDate = null;
  let lastUpdated = null;
  const upd = lines.find(l => /^Last updated:\s/i.test(l));
  if (upd) {
    lastUpdated = upd.replace(/^Last updated:\s*/i, '');
    const m = lastUpdated.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m && MONTHS[m[2].toLowerCase()]) {
      rateDate = `${m[3]}-${MONTHS[m[2].toLowerCase()]}-${m[1].padStart(2, '0')}`;
    }
  }

  return { rates, missing, rateDate, lastUpdated };
}
