// Run against local Flask using AGECALC_TEST_BASE. No third-party requests leave the browser.
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const base = new URL(process.env.AGECALC_TEST_BASE || 'http://127.0.0.1:8123');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname));

async function checkConsent(browser, viewport, path) {
    const context = await browser.newContext({
        viewport, isMobile: viewport.width < 600, serviceWorkers: 'block',
    });
    const label = path + ' at ' + viewport.width + 'px';
    let loads = 0;
    const errors = [];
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
        page.setDefaultTimeout(8000);
        page.on('pageerror', error => errors.push(error.name));
        await page.addInitScript(() => {
            window.initialShift = 0;
            if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
            new PerformanceObserver(list => {
                for (const entry of list.getEntries()) {
                    if (!entry.hadRecentInput) window.initialShift += entry.value;
                }
            }).observe({ type: 'layout-shift', buffered: true });
        });
        const banner = page.locator('#cookie-banner');
        async function checkTracking(accepted, expectedLoads) {
            if (accepted) {
                await page.waitForFunction(() => window.dataLayer.some(row => row[0] === 'config'));
            }
            const state = await page.evaluate(() => {
                const id = JSON.parse(document.getElementById('tracking-config').textContent).ga_measurement_id;
                const commands = window.dataLayer;
                return {
                    storage: commands.filter(row => row[0] === 'consent').at(-1)[2],
                    configs: commands.filter(row => row[0] === 'config').map(row => row[1] === id),
                };
            });
            assert.deepEqual(state, {
                storage: Object.fromEntries(['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization']
                    .map(key => [key, accepted ? 'granted' : 'denied'])),
                configs: accepted ? [true] : [],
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
        // WebKit's fonts.ready can wait for the very deferred script we are holding.
        await page.waitForFunction(() => [...document.fonts].every(font => font.status !== 'loading'));
        const painted = () => page.evaluate(() =>
            new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await painted();
        const beforeShift = await page.evaluate(() => window.initialShift);
        const reserved = await banner.evaluate(el => el.getBoundingClientRect().height);
        const top = (await title.boundingBox()).y;
        const form = page.locator('form[data-calculator-form], #age-form, #global-calculator').first();
        const formTop = await form.isVisible() ? (await form.boundingBox()).y : null;
        const list = page.locator('#tool-finder nav');
        const listTop = path === '/' ? (await list.boundingBox()).y : null;
        release();
        await page.waitForLoadState('load');
        assert.ok(Math.abs((await title.boundingBox()).y - top) < 1, label + ': consent moved the title');
        if (formTop !== null) {
            assert.ok(Math.abs((await form.boundingBox()).y - formTop) < 1, label + ': consent moved the form');
        }
        if (listTop !== null) {
            assert.ok(Math.abs((await list.boundingBox()).y - listTop) < 1, label + ': tool list moved');
            assert.ok(await page.locator('[data-tool-controls]').isVisible());
        }
        await checkTracking(false, 0);

        const box = await banner.boundingBox();
        assert.ok(box && Math.abs(box.height - reserved) < 1, label + ': changed reserved height');
        assert.ok(box && box.y >= 0 && box.y + box.height <= viewport.height - 90,
            label + ': first view must leave the bottom anchor slot free');
        assert.ok(box.x >= 0 && box.x + box.width <= viewport.width, label + ': horizontal overflow');
        const accept = await banner.locator('#accept-cookies').boundingBox();
        const reject = await banner.locator('#reject-cookies').boundingBox();
        assert.ok(Math.abs(accept.y - reject.y) < 1 && Math.abs(accept.width - reject.width) < 1 &&
            Math.min(accept.height, reject.height) >= 44, label + ': equally accessible choices');
        await painted();
        const shift = await page.evaluate(() => window.initialShift);
        assert.equal(shift, beforeShift, label + ': consent handler caused a layout shift');

        // The consent card must stay in the document even when an anchor appears late.
        for (const kind of ['direct', 'wrapped', 'slide']) {
            await page.evaluate(kind => {
                const ad = document.createElement('ins');
                ad.className = 'adsbygoogle';
                const slot = kind === 'wrapped' ? document.createElement('div') : ad;
                if (slot !== ad) slot.append(ad);
                slot.id = 'test-anchor';
                slot.style.cssText = 'position:fixed;bottom:0;left:0;right:0;height:90px;z-index:10000';
                document.body.append(slot);
                if (kind === 'slide') {
                    return slot.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }],
                        { duration: 100 }).finished.then(() => {});
                }
            }, kind);
            const slot = page.locator('#test-anchor');
            for (const height of [64, 90]) {
                await slot.evaluate((node, px) => node.style.height = px + 'px', height);
                const adBox = await slot.boundingBox();
                assert.deepEqual(await banner.boundingBox(), box, label + ': ' + kind + ' moved consent');
                assert.ok(box.y + box.height <= adBox.y, label + ': ' + kind + ' obscured consent');
            }
            await slot.evaluate(el => el.remove());
        }
        await page.evaluate(() => window.scrollTo({ top: 360, behavior: 'instant' }));
        const offset = await page.evaluate(() => window.scrollY);
        assert.ok(offset > 0 && Math.abs((await banner.boundingBox()).y + offset - box.y) < 1,
            label + ': banner must scroll with the page');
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
            const accepted = choice === 'accept';
            await banner.locator('#' + choice + '-cookies').click();
            assert.equal(await banner.isVisible(), false, label);
            assert.equal((await context.cookies(base.href)).find(item => item.name === 'cookieConsent')?.value,
                accepted ? 'accepted' : 'rejected', label);
            await page.evaluate(() => document.fonts.ready);
            const afterDismiss = (await title.boundingBox()).y;
            await checkTracking(accepted, accepted ? 1 : 0);
            await page.reload();
            await page.evaluate(() => document.fonts.ready);
            assert.equal(await banner.isVisible(), false, label);
            await checkTracking(accepted, accepted ? 2 : 0);
            assert.ok(Math.abs((await title.boundingBox()).y - afterDismiss) < 1,
                label + ': empty consent space on return');
        }
        assert.deepEqual(errors, [], label + ': page errors');
    } finally {
        await context.close();
    }
}

(async () => {
    const browser = process.env.AGECALC_TEST_BROWSER === 'webkit'
        ? await webkit.launch()
        : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        for (const viewport of [{ width: 360, height: 640 }, { width: 390, height: 844 }, { width: 430, height: 932 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
            for (const path of ['/', '/college-entry-year-calculator', '/age', '/en/age-calculator']) {
                await checkConsent(browser, viewport, path);
                console.log('Consent OK', viewport.width, path);
            }
        }
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
