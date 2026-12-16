// Checks parse.js against a snippet in the same shape as the live CBUAE page.
import assert from 'assert';
import { parseRates } from './parse.js';

const sample = [
  'Exchange Rates',
  'Last updated: Friday 20 November 2026 06:05:21 PM',
  'US Dollar\t3.6725',
  'Australian Dollar\t2.44964',
  'Canadian Dollar\t2.566566',
  'Egypt Pound\t0.068249',
  'Euro\t4.037045',
  'GB Pound\t4.817771',
  'Lebanon Pound\t0.0000410000'
].join('\n');

const r = parseRates(sample);
assert.deepStrictEqual(r.missing, []);
assert.strictEqual(r.rates.USD, 3.6725);
assert.strictEqual(r.rates.EUR, 4.037045);
assert.strictEqual(r.rates.GBP, 4.817771);
assert.strictEqual(r.rateDate, '2026-11-20');

const broken = parseRates('Just a moment...');
assert.deepStrictEqual(broken.missing, ['EUR', 'USD', 'GBP']);
assert.strictEqual(broken.rateDate, null);

console.log('parse tests passed');
