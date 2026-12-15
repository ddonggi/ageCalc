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

        const bottom = await banner.boundingBox();
        assert.ok(viewport.height - bottom.y - bottom.height <= 24, label + ': banner must sit at the bottom');
        assert.ok(viewport.width - bottom.x - bottom.width <= 24, label + ': banner must align right');
        if (viewport.width < 600) {
            assert.equal(bottom.x, 12, label + ': mobile left inset');
            assert.equal(viewport.width - bottom.x - bottom.width, 12, label + ': mobile right inset');
        } else {
            assert.ok(bottom.width >= 400 && bottom.width <= 440, label + ': desktop card width');
        }
        const accept = await banner.locator('#accept-cookies').boundingBox();
        const reject = await banner.locator('#reject-cookies').boundingBox();
        assert.ok(Math.abs(accept.y - reject.y) < 1 && Math.abs(accept.width - reject.width) < 1 &&
            Math.min(accept.height, reject.height) >= 44, label + ': equally accessible choices');
        await page.evaluate(() => window.scrollTo({ top: 360, behavior: 'instant' }));
        assert.ok(await page.evaluate(() => scrollY > 0), label + ': page scrolled');
        assert.deepEqual(await banner.boundingBox(), bottom, label + ': banner moved with page');
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

        if (path === '/') {
            // A late, synthetic bottom ad may expand or disappear without a viewport resize.
            await page.evaluate(() => {
                const ad = document.createElement('ins');
                ad.className = 'adsbygoogle';
                ad.id = 'test-anchor';
                ad.style.cssText = 'position:fixed;bottom:0;left:0;right:0;height:64px';
                document.body.append(ad);
            });
            for (const height of [64, 90]) {
                await page.locator('#test-anchor').evaluate((ad, px) => ad.style.height = px + 'px', height);
                await page.waitForFunction(() => document.querySelector('#cookie-banner').getBoundingClientRect().bottom
                    <= document.querySelector('#test-anchor').getBoundingClientRect().top);
            }
            await page.locator('#test-anchor').evaluate(ad => ad.remove());
            await page.waitForFunction(y => document.getElementById('cookie-banner').getBoundingClientRect().y === y, bottom.y);
        }

        if (path === '/college-entry-year-calculator') {
            const submit = page.locator('form[data-calculator-form] button[type=submit]');
            await submit.evaluate(btn => btn.scrollIntoView({ block: 'end', behavior: 'instant' }));
            const box = await submit.boundingBox();
            assert.ok(box.y >= 0 && box.y + box.height <= bottom.y, label + ': submit obscured by consent');
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        }

        // Dismissing at the end of the page must not pull the footer down.
        await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
        const end = await page.evaluate(() => window.scrollY);
        await banner.locator('#reject-cookies').click();
        assert.ok(Math.abs(await page.evaluate(() => window.scrollY) - end) < 1, label + ': footer jumped');
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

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
            const headingTop = (await title.boundingBox()).y;
            const accepted = choice === 'accept';
            await banner.locator('#' + choice + '-cookies').click();
            assert.equal(await banner.isVisible(), false, label);
            assert.ok(Math.abs((await title.boundingBox()).y - headingTop) < 1, label + ': dismissal moved content');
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
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
            for (const path of ['/', '/college-entry-year-calculator', '/age', '/en/age-calculator']) {
                await checkConsent(browser, viewport, path);
                console.log('Consent OK', viewport.width, path);
            }
        }
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
