// Run against a local test server. The assertions also accept an offline page fixture.
'use strict';
const assert = require('node:assert/strict');

// A closed native select does not always move to the last option on End.
async function nativeEndValue(page, role) {
    const control = await role.evaluateHandle(select => document.body.appendChild(select.cloneNode(true)));
    try {
        await control.focus();
        await page.keyboard.press('End');
        return await control.evaluate(select => select.value);
    } finally {
        await control.evaluate(select => select.remove());
    }
}

async function chooseSon(page, role, endValue) {
    const state = select => [select.value, select === document.activeElement];
    assert.deepEqual(await role.evaluate(state), ['', true]);
    await page.keyboard.press('End');
    assert.deepEqual(await role.evaluate(state), [endValue, true], 'End must match the native select');

    if (endValue === '') {
        if (page.context().browser().browserType().name() === 'chromium') {
            // Non-ASCII keyboard.type uses insertText, which skips native select type-ahead.
            const session = await page.context().newCDPSession(page);
            try {
                await session.send('Input.dispatchKeyEvent', {type: 'keyDown', key: '아', text: '아'});
                await session.send('Input.dispatchKeyEvent', {type: 'keyUp', key: '아'});
            } finally {
                await session.detach();
            }
        } else {
            for (const key of ['Space', 'ArrowDown', 'ArrowDown', 'Enter']) await page.keyboard.press(key);
        }
    }
    assert.deepEqual(await role.evaluate(state), ['son', true]);
}

async function verify(page, base) {
    const open = async path => {
        await page.goto(base + path);
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.locator('main').count(), 1, path);
    };
    const field = name => page.locator('[name="' + name + '"]');
    const result = key => page.locator('[data-pay-output="' + key + '"]').first();
    const submit = () => page.locator('[data-photo-pay] button[type=submit]').click();
    const viewport = width => page.setViewportSize({width, height: 800});
    const fits = async selector => {
        const widths = await page.locator(selector).evaluate(e => [e.scrollWidth, e.clientWidth]);
        assert.ok(widths[0] <= widths[1] + 1, selector + ' ' + widths);
    };

    await viewport(360);
    await page.context().clearCookies({ name: 'cookieConsent' });
    await open('/parent-child');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.skip-content:focus').count());
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('main :focus').count());
    const calculate = page.locator('#parent-child-form button[type=submit]');
    await calculate.evaluate(e => e.scrollIntoView({block: 'center', behavior: 'instant'}));
    await page.locator('#scroll-top.visible').waitFor();
    assert.equal(await page.locator('#scroll-top').evaluate(e => getComputedStyle(e).position), 'static');
    await calculate.click({ trial: true });
    await page.locator('#reject-cookies').click();
    await calculate.click({ trial: true });

    const checkLabels = async () => {
        const labels = page.locator('.person-line .field-label');
        for (const label of await labels.all()) {
            await label.click();
            assert.ok(await label.evaluate(e => e.control === e.closest('.person-line').querySelector('input')
                && e.control === document.activeElement));
        }
    };
    await checkLabels();
    const children = page.locator('#child-lines select');
    const endValue = await nativeEndValue(page, children.first());
    await children.first().focus();
    await chooseSon(page, children.first(), endValue);
    assert.equal(await page.locator('#child-lines .field-label').innerText(), '아들 생년월일 8자리');
    await page.locator('#add-child-line').click();
    await chooseSon(page, children.last(), endValue);
    assert.deepEqual(await page.locator('#child-lines label').allTextContents(),
        ['자녀 1 (아들) 생년월일 8자리', '자녀 2 (아들) 생년월일 8자리']);
    await page.locator('#add-parent-line').click();
    await checkLabels();
    await page.locator('#child-lines .line-remove').first().click();
    assert.ok(await children.first().evaluate(e => e.value === 'son' && e === document.activeElement));
    assert.equal(await page.locator('#child-lines label').innerText(), '아들 생년월일 8자리');
    await page.locator('#parent-lines .line-remove').last().click();
    await checkLabels();
    assert.equal(await page.locator('.person-line').count(), 2);

    await open('/age');
    await page.locator('footer .support summary').click();
    await page.locator('footer .support img').waitFor();
    assert.equal((await page.locator('footer .support img').boundingBox()).width, 96);
    assert.ok(await page.locator('.result-top time').evaluate(e => parseFloat(getComputedStyle(e).fontSize) >= 14));

    for (const locale of ['ja', 'zh-cn', 'pt-br', 'en', 'es']) {
        await viewport(320);
        await open('/' + locale + '/time-duration-calculator');
        await fits('html');
        await fits('footer nav:last-of-type');
    }
    for (const path of ['/', '/bmi-calculator', '/qr-code-image-generator']) {
        await open(path);
        for (const width of [320, 360, 768, 1366]) {
            await viewport(width);
            const qr = await page.locator('.support-qr img').boundingBox();
            assert.ok(qr.width >= 72 && qr.width <= 112 && qr.width === qr.height, path);
        }
    }
    await page.locator('#catalog-calculation button[type=submit]').click();
    assert.ok(await page.locator('[data-catalog-graphic] canvas').isVisible());
    assert.ok((await page.locator('a[download="qr-code.png"]').getAttribute('href')).startsWith('data:image/png'));

    for (const path of ['/four-insurance-calculator', '/salary-calculator']) {
        await open(path);
        const button = page.locator('[data-photo-pay] button[type=submit]');
        await button.hover();
        assert.ok(await button.evaluate(e => {
            const luminance = rgb => rgb.match(/\d+/g).slice(0, 3).map(n => n / 255)
                .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
                .reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
            const css = getComputedStyle(e);
            const [low, high] = [css.color, css.backgroundColor].map(luminance).sort((a, b) => a - b);
            return (high + .05) / (low + .05) >= 4.5;
        }), path + ' button contrast');
        if (path === '/salary-calculator') await field('mode').selectOption('monthly');
        for (const width of [320, 360, 768, 1366]) {
            await viewport(width);
            for (const month of ['2027-01', '2026-12']) {
                await field('month').selectOption(month);
                for (const amount of ['3000000', '150000000', '1000000000']) {
                    await field('amount').fill(amount);
                    await submit();
                    assert.ok(await page.isVisible('#photo-pay-result'));
                    await fits('#photo-pay-result .planner-scroll');
                    const jan = month === '2027-01';
                    if (amount === '3000000') {
                        assert.equal(await result('care').innerText(), jan ? '14,990원' : '14,170원');
                        assert.equal(await result('workerTotal').innerText(), jan ? '302,840원' : '291,520원');
                        if (path === '/salary-calculator') {
                            assert.equal(await result('afterInsurance').innerText(), jan ? '2,697,160원' : '2,708,480원');
                            assert.equal(await result('takeHome').innerText(), '—');
                        } else {
                            assert.equal(await result('accident').innerText(), '—');
                            assert.equal(await result('employerTotal').innerText(), '—');
                        }
                    } else if (jan && amount === '150000000') {
                        const sides = path === '/salary-calculator' ? 1 : 2;
                        for (const [key, value] of [['health', '4,715,790원'], ['care', '655,490원']]) {
                            const cells = page.locator('[data-pay-output="' + key + '"]');
                            assert.deepEqual(await cells.allInnerTexts(), Array(sides).fill(value));
                        }
                    }
                }
            }
        }
        for (const [width, percent] of [[320, 125], [360, 150], [640, 200]]) {
            await viewport(width);
            await page.evaluate(size => { document.documentElement.style.fontSize = size + '%'; }, percent);
            await fits('#photo-pay-result .planner-scroll');
            await fits('html');
        }
        await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
        if (path === '/four-insurance-calculator') {
            await field('month').selectOption('2027-01');
            assert.ok(await field('training').isVisible());
            assert.ok(await field('industry').isVisible());
            assert.equal(await field('industry').locator('option:not([value=""])').count(), 28);
            await field('industry').selectOption('8');
            await field('amount').fill('3000000');
            await submit();
            assert.equal(await result('employerEmployment').innerText(), '37,500원');
            assert.equal(await result('accident').innerText(), '25,800원');
            assert.equal(await result('employerTotal').innerText(), '336,140원');
        }
    }
    await field('amount').fill('3000000');
    await submit();
    assert.equal(await result('incomeTax').innerText(), '미입력');
    await page.locator('.pay-options summary').click();
    await field('incomeTax').fill('0');
    await field('localTax').fill('0');
    await submit();
    assert.equal(await result('takeHome').innerText(), '2,708,480원');
    await field('month').selectOption('2027-01');
    await submit();
    assert.equal(await result('takeHome').innerText(), '2,697,160원');
}

module.exports = verify;
if (require.main === module) {
    const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    const base = process.env.AGECALC_TEST_BASE || 'http://127.0.0.1:8123';
    assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
    (async () => {
        const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE});
        try {
            const page = await browser.newPage();
            await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
            await verify(page, base);
        } finally {
            await browser.close();
        }
    })().catch(error => { console.error(error); process.exitCode = 1; });
}
