// Run against a loopback Flask test instance. Never load external scripts or submit analytics.
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.env.AGECALC_TEST_BASE || 'http://127.0.0.1:8123');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname));

async function check(browser, width) {
    const mobile = width < 600;
    const context = await browser.newContext({
        baseURL: base.origin, viewport: { width, height: mobile ? 844 : 900 },
        isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
    });
    try {
        let requests = 0;
        await context.route('**/*', route => {
            const request = route.request();
            if (request.method() !== 'GET' || new URL(request.url()).origin !== base.origin) {
                return route.abort();
            }
            requests++;
            return route.continue();
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.name));
        page.setDefaultTimeout(5500);
        const press = selector => mobile ? page.tap(selector) : page.click(selector);
        const fits = async () => assert.ok(await page.evaluate(() =>
            document.documentElement.scrollWidth <= innerWidth), page.url());
        const table = '/birth-year-age-table';
        const school = '/school-grade-calculator';
        const toggle = '[data-year-lookup] button';
        const submit = '.birth-year-form button[type=submit]';
        await page.goto(table);
        await press('#reject-cookies');
        await press('.age-lookup summary');
        const year = Number(await page.getAttribute('.age-lookup', 'data-reference-year'));
        await page.fill('#lookup-age', '101');
        assert.equal(await page.locator('#lookup-age').evaluate(el => el.validity.valid), false);
        const before = requests;
        await page.fill('#lookup-age', String(year - 2000));
        await press('.age-lookup button');
        const text = await page.innerText('.age-lookup [role=status]');
        assert.match(text, /2000년생.*생일 전 · 1999년생.*생일 당일과 이후 · 2000년생/s);
        assert.equal(requests, before);
        assert.equal(page.url(), base.origin + table);
        await fits();
        await press(toggle);
        await page.fill('#lookup-year', '1899');
        await press(submit);
        assert.equal(page.url(), base.origin + table);
        await page.fill('#lookup-year', '2000');
        await press(toggle);
        assert.equal(await page.inputValue('select[name=year]'), '2000');
        await press(toggle);
        await fits();
        await press(submit);
        await page.waitForURL('**/birth-year-age-table?year=2000');
        await fits();
        assert.equal(await page.locator('meta[name=robots]').getAttribute('content'), 'noindex,follow');
        await press('.birth-year-milestones a[href$="year=2019"]');
        await page.waitForURL('**/college-entry-year-calculator?year=2019');
        assert.match(await page.innerText('h1'), /19/);
        await page.goto(school);
        await press(toggle);
        await page.fill('#lookup-year', '2020');
        await press(submit);
        await page.waitForURL('**/school-grade-calculator?year=2020');
        assert.match(await page.innerText('.summary-grid'), /학년도 예상/);
        await fits();
        await page.goto('/birth-year-zodiac-table');
        await press(toggle);
        await page.fill('#lookup-year', '2000');
        await press(submit);
        await page.waitForURL('**/birth-year-zodiac-table?year=2000#birth-year-zodiac-result');
        await fits();
        await press('a[href="#zodiac-boundary"]');
        assert.ok(page.url().endsWith('#zodiac-boundary'));
        await press('#birth-year-zodiac-result a[href$="year=2000"]');
        await page.waitForURL('**/birth-year-age-table?year=2000');
        await page.goto('/');
        for (const [input, endpoint] of [['몇 년생', 'birth_year_age_table'], ['중1', 'grade_birth_year_table']]) {
            await page.fill('#tool-finder-input', input);
            await page.locator('[data-tool-endpoint="' + endpoint + '"]:not([hidden])').waitFor();
        }
        await fits();
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

(async () => {
    for (const engine of [chromium, webkit]) {
        const browser = await engine.launch(engine === chromium ? { executablePath: process.env.CHROMIUM_PATH } : {});
        try {
            for (const width of [320, 390, 1440]) {
                await check(browser, width);
                console.log(engine.name(), width, 'OK');
            }
        } finally {
            await browser.close();
        }
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
