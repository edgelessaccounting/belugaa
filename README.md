# cbuae-rate

Daily official Central Bank of the UAE (CBUAE) exchange rates (EUR, USD, GBP to AED) for Zoho Books.

- **GitHub Action** (`.github/workflows/fetch-rate.yml`), Monday to Friday at 18:30 Dubai time with a retry at 20:30: scrapes the CBUAE exchange-rates page in a headless browser (the site blocks plain server requests, including Zoho's) and commits `public/rate.json` (latest rates and CBUAE's publication date) and `public/history.json` (one entry per day).
- **Zoho Books scheduled function** (`zoho/syncCbuaeRates.dg`), daily at 22:00 Dubai time: reads `rate.json` and saves the rate in Books with the CBUAE publication date as the effective date.

Weekends and public holidays: CBUAE publishes nothing, the date in `rate.json` stays the same, the function sees it is already saved and writes nothing. Books uses the latest rate on or before an invoice's date, so weekend and holiday invoices get the last published CBUAE rate.

Failures: a failed scrape keeps the last good `rate.json` and opens a `rate-alert` issue in this repo (Watch > Custom > Issues to get emails). The Books function emails the alert address if Books rejects a rate, the rate file is unreadable, or the rate is more than 4 days old.

More organizations: paste the same function into each org's Schedules, with that org's `books_conn` connection and alert email. Turn off Exchange Rate Feeds in each org.

Source: https://www.centralbank.ae/en/forex-eibor/exchange-rates/
