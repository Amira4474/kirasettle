/**
 * Captures the README screenshots from the running dev stack with Playwright.
 *
 * Prerequisites: `docker compose up -d`, a demo shop (`php artisan kirasettle:demo`)
 * and a platform admin. Run from the project root (credentials via env vars):
 *
 *   docker run --rm --network kirasettle_default -v "$PWD:/repo" -w /tmp \
 *     -u "$(id -u):$(id -g)" -e HOME=/tmp \
 *     -e OWNER_EMAIL=owner@demo.test -e OWNER_PASSWORD=... \
 *     -e PLATFORM_EMAIL=... -e PLATFORM_PASSWORD=... \
 *     mcr.microsoft.com/playwright:v1.65.2-noble \
 *     sh -c "npm i --silent playwright@1.65.2 && cp /repo/docs/screenshots/capture.mjs . && node capture.mjs /repo/docs/screenshots"
 *
 * (The script is copied next to the installed package: Node resolves imports
 * relative to the script's own folder, not the working directory.)
 *
 * Chromium always resolves *.localhost to its own loopback, which inside this
 * container has no server, so --host-resolver-rules points those names at the
 * nginx container. The Host header (demo.localhost…) stays the same.
 */
import { chromium } from 'playwright'

const outDir = process.argv[2] ?? '.'
const env = (name) => {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

const browser = await chromium.launch({
  args: ['--host-resolver-rules=MAP *.localhost kirasettle-nginx, MAP localhost kirasettle-nginx'],
})

async function newPage(viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, locale: 'en-MY', timezoneId: 'Asia/Kuala_Lumpur' })
  return context.newPage()
}

async function shot(page, name) {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(500) // let charts and transitions settle
  await page.screenshot({ path: `${outDir}/${name}.png` })
  console.log(`saved ${name}.png`)
}

async function signIn(page, url, email, password, readyText) {
  await page.goto(url)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByText(readyText).first().waitFor()
}

// --- Shop (demo.localhost), signed in as the owner -------------------------
const shop = await newPage()
await shop.goto('http://localhost/')
await shot(shop, '01-landing')

await shop.goto('http://demo.localhost/login')
await shop.getByRole('heading', { name: /Sign in to/ }).waitFor()
await shot(shop, '02-login')

await signIn(shop, 'http://demo.localhost/login', env('OWNER_EMAIL'), env('OWNER_PASSWORD'), 'Sales today')
await shot(shop, '03-dashboard')

await shop.goto('http://demo.localhost/pos')
for (const name of ['Teh Tarik 250ml', 'Teh Tarik 250ml', 'Kaya Bun', 'Curry Puff', 'Kerepek Pisang 150g']) {
  await shop.getByRole('button', { name: `Add ${name}` }).click()
}
await shot(shop, '04-pos')

await shop.getByRole('button', { name: /^Pay / }).click()
const payment = shop.getByRole('dialog', { name: 'Payment' })
await payment.getByRole('button', { name: /20\.00$/ }).click()
await shot(shop, '05-payment')

await payment.getByRole('button', { name: /^Charge/ }).click()
await shop.getByRole('dialog', { name: 'Sale complete' }).waitFor()
await shot(shop, '06-receipt')
await shop.getByRole('button', { name: 'New sale' }).click()

await shop.goto('http://demo.localhost/products')
await shop.getByRole('table', { name: 'Products' }).waitFor()
await shot(shop, '07-products')

await shop.goto('http://demo.localhost/inventory/movements')
await shop.getByRole('table', { name: 'Stock movements' }).waitFor()
await shot(shop, '08-stock-ledger')

await shop.goto('http://demo.localhost/reports?group=product')
await shop.getByRole('list', { name: 'Revenue per product' }).waitFor()
await shot(shop, '09-reports')

// --- Platform console (admin.localhost) ------------------------------------
const platform = await newPage()
await signIn(platform, 'http://admin.localhost/login', env('PLATFORM_EMAIL'), env('PLATFORM_PASSWORD'), 'Platform overview')
await platform.goto('http://admin.localhost/tenants')
await platform.getByRole('table', { name: 'Tenants' }).waitFor()
await shot(platform, '10-platform-tenants')

// --- Phone-sized POS -------------------------------------------------------
const phone = await newPage({ width: 390, height: 844 })
await signIn(phone, 'http://demo.localhost/login', env('OWNER_EMAIL'), env('OWNER_PASSWORD'), 'Sales today')
await phone.goto('http://demo.localhost/pos')
await phone.getByRole('button', { name: 'Add Teh Tarik 250ml' }).click()
await phone.getByRole('button', { name: 'Add Curry Puff' }).click()
await shot(phone, '11-mobile-pos')

await browser.close()
