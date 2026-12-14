// Run against local Flask using AGECALC_TEST_BASE. No third-party requests leave the browser.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const base = new URL(process.env.AGECALC_TEST_BASE || 'http://127.0.0.1:8123');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname));

async function checkConsent(browser, viewport, path) {
    const context = await browser.newContext({
        viewport, isMobile: viewport.width < 600, serviceWorkers: 'block',
    });
    const label = path + ' at ' + viewport.width + 'px';
    let loads = 0;
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === base.origin) return route.continue();
        if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js') {
            loads++;
            return route.fulfill({ contentType: 'text/javascript', body: '/* local loader */' });
        }
        return route.abort();
    });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        const banner = page.locator('#cookie-banner');
        async function checkTracking(accepted, expectedLoads) {
            if (accepted) {
                await page.waitForFunction(() => window.dataLayer.some(row => row[0] === 'config'));
            }
            const state = await page.evaluate(() => {
                const id = JSON.parse(document.getElementById('tracking-config').textContent).ga_measurement_id;
                const commands = window.dataLayer;
                return {
                    storage: commands.filter(row => row[0] === 'consent').at(-1)[2].analytics_storage,
                    configs: commands.filter(row => row[0] === 'config').map(row => row[1] === id),
                };
            });
            assert.deepEqual(state, {
                storage: accepted ? 'granted' : 'denied', configs: accepted ? [true] : [],
            }, label);
            assert.equal(loads, expectedLoads, label);
        }

        // Hold the deferred handler past the first paint. Its arrival must not push down the form.
        let release;
        const held = new Promise(resolve => { release = resolve; });
        await page.route('**/static/js/cookie-consent.js*', async route => {
            await held;
            await route.continue();
        }, { times: 1 });
        await page.goto(new URL(path, base).href, { waitUntil: 'commit' });
        const title = page.locator('h1').first();
        await title.waitFor({ state: 'visible' });
        await page.evaluate(() => document.fonts.ready);
        const top = (await title.boundingBox()).y;
        const list = page.locator('#tool-finder nav');
        const listTop = path === '/' ? (await list.boundingBox()).y : null;
        release();
        await page.waitForLoadState('load');
        assert.ok(Math.abs((await title.boundingBox()).y - top) < 1, label + ': consent moved the title');
        if (listTop !== null) {
            assert.ok(Math.abs((await list.boundingBox()).y - listTop) < 1, label + ': tool list moved');
            assert.ok(await page.locator('[data-tool-controls]').isVisible());
        }
        await checkTracking(false, 0);

        for (const choice of ['reject', 'accept']) {
            await context.clearCookies();
            await page.goto(new URL(path, base).href);
            await checkTracking(false, 0);
            // Check before Playwright can auto-scroll an offscreen control into view.
            for (const id of ['accept', 'reject']) {
                const reachable = await banner.locator('#' + id + '-cookies').evaluate(button => {
                    const r = button.getBoundingClientRect();
                    return scrollY === 0 && r.top >= 0 && r.bottom <= innerHeight &&
                        r.left >= 0 && r.right <= innerWidth &&
                        button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
                });
                assert.ok(reachable, label + ': ' + id + ' must be reachable without scrolling');
            }
            const accepted = choice === 'accept';
            await banner.locator('#' + choice + '-cookies').click();
            assert.equal(await banner.isVisible(), false, label);
            await checkTracking(accepted, accepted ? 1 : 0);
            await page.reload();
            assert.equal(await banner.isVisible(), false, label);
            await checkTracking(accepted, accepted ? 2 : 0);
        }
    } finally {
        await context.close();
    }
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
            for (const path of ['/', '/college-entry-year-calculator', '/age', '/en/age-calculator']) {
                await checkConsent(browser, viewport, path);
                console.log('Consent OK', viewport.width, path);
            }
        }
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
