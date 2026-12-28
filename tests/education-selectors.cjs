// Run with AGECALC_TEST_BASE pointing at a local Flask test instance.
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.env.AGECALC_TEST_BASE || 'http://127.0.0.1:8123');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname));
const school = '/grade-birth-year-table';
const college = '/college-entry-year-calculator';

async function check(browser, viewport) {
    const mobile = viewport.width < 600;
    const context = await browser.newContext({
        baseURL: base.origin, viewport, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
    });
    const errors = [];
    await context.route('**/*', route => {
        const request = route.request();
        return request.method() === 'GET' && new URL(request.url()).origin === base.origin
            ? route.continue() : route.abort();
    });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        page.on('pageerror', e => errors.push(e.name));
        const press = element => mobile ? element.tap() : element.click();
        const stage = page.locator('select[name=stage]');
        const grade = page.locator('select[name=grade]');
        const notice = page.locator('#grade-notice');
        const submit = page.locator('form.age-form button[type=submit]');
        const options = () => grade.locator('option').evaluateAll(nodes => nodes.map(o => o.value));
        const fits = async () => assert.ok(await page.evaluate(() =>
            document.documentElement.scrollWidth <= innerWidth));
        await page.goto(school);
        await press(page.locator('#reject-cookies'));
        await grade.selectOption('6');
        await stage.selectOption('middle');
        assert.deepEqual(await options(), ['', '1', '2', '3']);
        assert.equal(await grade.inputValue(), '');
        assert.match(await notice.innerText(), /다시 선택/);
        await press(submit);
        assert.equal(page.url(), base.origin + school);
        await grade.selectOption('2');
        assert.equal(await notice.innerText(), '');
        await stage.selectOption('high');
        assert.equal(await grade.inputValue(), '2');
        if (mobile) {
            await press(submit);
        } else {
            await grade.focus();
            // On macOS, WebKit's full keyboard navigation uses Option+Tab.
            const macWebKit = process.platform === 'darwin' && browser.browserType().name() === 'webkit';
            await page.keyboard.press(macWebKit ? 'Alt+Tab' : 'Tab');
            assert.ok(await submit.evaluate(button => button === document.activeElement));
            await page.keyboard.press('Enter');
        }
        await page.waitForURL('**/grade-birth-year-table?stage=high&grade=2');
        assert.match(await page.locator('h1').innerText(), /^고2 /);
        await stage.selectOption('elementary');
        assert.deepEqual(await options(), ['', '1', '2', '3', '4', '5', '6']);
        assert.equal(await grade.inputValue(), '2');
        await grade.selectOption('6');
        await press(submit);
        await page.waitForURL('**/grade-birth-year-table?stage=elementary&grade=6');
        assert.match(await page.locator('h1').innerText(), /^초6 /);
        await page.goBack();
        const restored = await stage.inputValue();
        assert.equal((await options()).length, restored === 'elementary' ? 7 : 4);
        await page.goto(school);
        await press(page.getByRole('link', { name: '학년별 나이 보기', exact: true }));
        await page.waitForURL(base.origin + school + '#reference-table-title');
        await page.goto(school);
        await press(page.locator('.education-shortcuts').getByText('중1', { exact: true }));
        await page.waitForURL('**/grade-birth-year-table?stage=middle&grade=1');
        assert.match(await page.locator('h1').innerText(), /^중1 /);
        await fits();

        await page.goto(college);
        await fits();
        const quick = page.locator('.education-shortcuts a');
        const shortcutRows = await quick.evaluateAll(links => links.map(link => link.offsetTop));
        assert.equal(new Set(shortcutRows).size, 1, 'shortcuts must fit on one line');
        assert.deepEqual(await quick.allTextContents(), ['04학번', '05학번', '06학번', '07학번']);
        await press(quick.first());
        await page.waitForURL('**/college-entry-year-calculator?year=2004');
        assert.match(await page.locator('.birth-year-summary').innerText(), /1985년생/);
        await fits();
        for (const year of [2005, 2006, 2007, 2022]) {
            await page.selectOption('select[name=year]', String(year));
            await press(submit);
            await page.waitForURL('**/college-entry-year-calculator?year=' + year);
            assert.ok((await page.locator('h1').innerText()).startsWith(String(year).slice(2) + '학번'));
            assert.ok((await page.locator('.birth-year-summary').innerText()).includes((year - 19) + '년생'));
        }
        await press(page.getByRole('link', { name: '선택 해제' }));
        await page.waitForURL(base.origin + college);
        assert.equal(await page.inputValue('select[name=year]'), '');
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

(async () => {
    const browser = process.env.AGECALC_TEST_BROWSER === 'webkit'
        ? await webkit.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        for (const [width, height] of [[320, 640], [360, 640], [390, 844], [430, 932], [1440, 900]]) {
            await check(browser, { width, height });
            console.log(browser.browserType().name(), width, height, 'OK');
        }
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
