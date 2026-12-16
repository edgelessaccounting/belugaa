/**
 * Scrapes the live CBUAE EUR, USD and GBP -> AED rates with a stealth headless
 * browser (to clear Cloudflare) and writes public/rate.json.
 *
 * If anything is missing, the last good rate.json is left untouched and the
 * job exits with an error, so Zoho never reads a broken file.
 *
 * Run locally:  npm install && npx playwright install chromium && npm run scrape
 * In CI:        handled by .github/workflows/fetch-rate.yml
 */
import { chromium } from 'playwright-extra';
import stealth from 'puppeteer-extra-plugin-stealth';
import fs from 'fs';
import { parseRates, CURRENCIES } from './parse.js';

chromium.use(stealth());

const SOURCE_URL = 'https://www.centralbank.ae/en/forex-eibor/exchange-rates/';
const OUT_FILE = 'public/rate.json';
const HISTORY_FILE = 'public/history.json';   // { "2026-11-20": { "EUR": ..., "USD": ..., "GBP": ... }, ... }

async function readBodyText(page) {
  // Returns '' if the page is mid-navigation (Cloudflare reload).
  try {
    return await page.evaluate(() => (document.body ? document.body.innerText : ''));
  } catch (e) {
    return '';
  }
}

async function run() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-blink-features=AutomationControlled']
  });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
               '(KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    locale: 'en-US'
  });
  const page = await context.newPage();

  try {
    await page.goto(SOURCE_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  } catch (e) {
    // ignore initial navigation hiccups; the poll loop handles readiness
  }

  let result = null;
  let lastSeen = '';

  for (let i = 0; i < 36; i++) {            // up to ~3 minutes
    await page.waitForTimeout(5000);
    const text = await readBodyText(page);
    if (!text) continue;
    lastSeen = text.substring(0, 300).replace(/\s+/g, ' ');
    const parsed = parseRates(text);
    if (parsed.missing.length === 0 && parsed.rateDate) { result = parsed; break; }
    if (/just a moment|verifying|checking your browser/i.test(text)) continue;
  }

  await browser.close();

  if (!result) {
    console.error(JSON.stringify({
      ok: false,
      error: 'rates_not_found',
      wanted: Object.keys(CURRENCIES),
      hint: lastSeen,
      source: SOURCE_URL,
      fetchedAt: new Date().toISOString()
    }));
    process.exit(1);                        // keeps the last good rate.json
  }

  const out = {
    ok: true,
    base: 'AED',
    quote: 'AED per 1 unit of currency',
    rateDate: result.rateDate,              // the date CBUAE published these rates
    lastUpdated: result.lastUpdated,        // CBUAE's own "Last updated" text
    rates: result.rates,                    // full CBUAE precision
    source: SOURCE_URL,
    fetchedAt: new Date().toISOString()
  };

  fs.mkdirSync('public', { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + '\n');

  // Keep every published day so backdated invoices get the right rate.
  let history = {};
  try { history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')); } catch (e) { history = {}; }
  history[out.rateDate] = out.rates;
  const sorted = Object.fromEntries(Object.entries(history).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(sorted, null, 2) + '\n');

  console.log(JSON.stringify(out));
}

run().catch(err => { console.error(err); process.exit(1); });
