const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const origin = 'https://app.bestzixue.com';
const questionMarkup = readFileSync(join(__dirname, 'fixtures/training-figures.html'), 'utf8');
const activeStem = '[name="ProblemItemElement"] ._2oaHGiIP00g_4hrsNR2dgf';
const transparentImage = Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', 'base64');

async function getColorCounts(canvas) {
    return canvas.evaluate(async element => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const { data } = element.getContext('2d').getImageData(0, 0, element.width, element.height);
        const colors = { black: 0, blue: 0 };
        for (let offset = 0; offset < data.length; offset += 4) {
            if (data[offset + 3] < 128) continue;
            const red = data[offset];
            const green = data[offset + 1];
            const blue = data[offset + 2];
            if (Math.max(red, green, blue) < 90) colors.black++;
            if (blue > red + 60 && blue > green + 60) colors.blue++;
        }
        return colors;
    });
}

async function drawStroke(cdp, canvas, pointerType, offsetX) {
    const box = await canvas.boundingBox();
    assert.ok(box && box.width > 130 && box.height > 50, 'paper must have room to write');
    const x = Math.round(box.x + offsetX);
    const y = Math.round(box.y + 24);
    const points = [{ x, y }, { x: x + 15, y: y + 12 }, { x: x + 34, y: y + 4 }];
    if (pointerType === 'touch') {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [points[0]] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [points[2]] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        return;
    }
    await cdp.send('Input.dispatchMouseEvent', {
        type: 'mousePressed', pointerType, button: 'left', buttons: 1, clickCount: 1, force: 0.25, ...points[0]
    });
    for (const [index, point] of points.slice(1).entries()) {
        await cdp.send('Input.dispatchMouseEvent', {
            type: 'mouseMoved', pointerType, buttons: 1, force: 0.55 + index * 0.2, ...point
        });
    }
    await cdp.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased', pointerType, button: 'left', buttons: 0, clickCount: 1, ...points[2]
    });
}

async function verifyToolbar(page) {
    const buttons = page.locator('#znx-copy-problem-btn, #znx-doing-countdown-btn, #znx-scratchpad-btn');
    assert.equal(await buttons.count(), 3);
    const rectangles = await buttons.evaluateAll(elements => elements.map(element => {
        const { y, right, height } = element.getBoundingClientRect();
        return { y, right, height };
    }));
    const first = rectangles[0];
    for (const rect of rectangles) {
        assert.ok(Math.abs(rect.y - first.y) <= 1, 'all three question tools must stay on one row');
        assert.ok(Math.abs(rect.height - first.height) <= 1, 'all three question tools must have equal heights');
        assert.ok(rect.right <= 390, 'the narrow toolbar must fit the viewport');
    }
    await page.locator('#znx-doing-countdown-btn').click();
    await page.waitForFunction(() => {
        const capsule = document.querySelector('#znx-doing-countdown-btn');
        const rect = capsule.getBoundingClientRect();
        return rect.height > 170 && rect.left >= 0 && rect.right <= innerWidth + 1 &&
            capsule.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 6));
    }, null, { timeout: 2500 });
    await page.locator('#znx-close-capsule-btn').click();
}

async function setMode(page, mode) {
    await page.waitForFunction(mode => {
        const panel = document.querySelector('#znx-scratchpad');
        if (mode === 'closed') {
            return !panel || (panel.dataset.mode === mode && panel.getBoundingClientRect().top >= innerHeight - 2);
        }
        if (panel?.dataset.mode !== mode) return false;
        const { top, bottom } = panel.getBoundingClientRect();
        return Math.abs(bottom - innerHeight) <= 2 &&
            (mode === 'half' ? top >= innerHeight * 0.4 && top <= innerHeight * 0.6 : top <= 2);
    }, mode);
}

async function verifyScratchpad(browser, script) {
    const page = await browser.newPage({ viewport: { width: 390, height: 740 }, hasTouch: true });
    const cdp = await page.context().newCDPSession(page);
    const trigger = page.locator('#znx-scratchpad-btn');
    const panel = page.locator('#znx-scratchpad');
    const canvas = page.locator('#znx-scratchpad-canvas');
    const stemPreview = page.locator('#znx-scratchpad-stem');
    const action = name => panel.getByRole('button', { name });
    const bluePreset = panel.locator('[data-znx-scratchpad-color-slot="2"]');
    const colorInput = panel.locator('#znx-scratchpad-color');
    try {
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) return route.abort();
            if (url.pathname.endsWith('.png')) return route.fulfill({ contentType: 'image/gif', body: transparentImage });
            if (url.pathname !== '/') return route.abort();
            return route.fulfill({ contentType: 'text/html; charset=utf-8', body:
                '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">' +
                '<style>body{margin:0} #root{padding:0 12px} #lead-in{height:480px} ' +
                '#checkAnswerButton{margin-top:290px}</style><div id="root">' +
                '<div id="lead-in"></div>' + questionMarkup.replace('src="/stem-figure.png"', '') + '</div>' });
        });
        await page.addInitScript({ content: script });
        await page.goto(origin);
        await trigger.waitFor();
        await verifyToolbar(page);
        await trigger.click();
        await setMode(page, 'half');
        const originalStem = await page.locator(activeStem).boundingBox();
        assert.ok(originalStem.y < 740 / 2, 'half view must scroll the original problem above the paper');
        await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
        await page.waitForFunction(() => {
            const submit = document.querySelector('#checkAnswerButton').getBoundingClientRect();
            return submit.bottom <= document.querySelector('#znx-scratchpad').getBoundingClientRect().top;
        }, null, { timeout: 2500 });

        const initial = await getColorCounts(canvas);
        await drawStroke(cdp, canvas, 'touch', 22);
        assert.deepEqual(await getColorCounts(canvas), initial, 'touch contact must not become ink');
        await drawStroke(cdp, canvas, 'pen', 28);
        await action(/撤销/).waitFor();
        const penned = await getColorCounts(canvas);
        assert.ok(penned.black > initial.black + 15, 'pen pressure input must render a black stroke');
        await page.locator('[name="ProblemItemElement"] img[alt="题干图"]').evaluate(element => {
            element.setAttribute('src', '/stem-figure.png');
        });
        await setMode(page, 'half');
        assert.ok((await getColorCounts(canvas)).black > initial.black + 15, 'late-loading figures must preserve ink');

        await action(/全屏/).click();
        await setMode(page, 'full');
        assert.match(await stemPreview.innerText(), /中文题干/);
        assert.equal(await stemPreview.locator('.katex math').count(), 1);
        assert.equal(await stemPreview.locator('.MathJax_SVG math').count(), 1);
        assert.match(await stemPreview.locator('.MathJax_SVG').last().innerText(), /积分渲染层/);
        assert.equal(await stemPreview.locator('img[alt="正文图"]').count(), 1);
        assert.equal(await stemPreview.locator('img[alt="题干图"]').count(), 1);
        assert.equal(await stemPreview.locator('img[alt="收藏"], img[alt="工具图"], input, button').count(), 0);
        assert.equal(await page.locator(activeStem + ' math').count(), 1, 'the live formula must remain attached');
        assert.ok((await getColorCounts(canvas)).black > initial.black + 15, 'full-screen expansion must preserve ink');
        await page.keyboard.press('1');
        assert.equal(await page.locator('input[name="choice"]:checked').count(), 0,
            'typing while the full sheet is active must not select a background choice');

        await bluePreset.click();
        await colorInput.evaluate(element => {
            element.value = '#1744fd';
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await drawStroke(cdp, canvas, 'mouse', 78);
        assert.ok((await getColorCounts(canvas)).blue > initial.blue + 15, 'selecting the blue preset must color new ink');
        await action(/撤销/).click();
        assert.equal((await getColorCounts(canvas)).blue, initial.blue, 'undo must only remove the latest stroke');
        assert.ok((await getColorCounts(canvas)).black > initial.black + 15, 'undo must preserve the earlier stroke');

        await action(/半屏/).click();
        await setMode(page, 'half');
        await action(/收起/).click();
        await setMode(page, 'closed');
        await page.keyboard.press('1');
        assert.equal(await page.locator('input[name="choice"]:checked').count(), 1,
            'closing the sheet must return normal choice shortcuts to the page');
        await trigger.click();
        await setMode(page, 'half');
        assert.ok((await getColorCounts(canvas)).black > initial.black + 15, 'same-question reopening must restore its ink');

        await page.setViewportSize({ width: 740, height: 390 });
        await setMode(page, 'half');
        assert.ok((await getColorCounts(canvas)).black > initial.black + 15, 'rotation must preserve prior ink');
        await page.locator(activeStem).evaluate(element => { element.firstChild.textContent = '另一道题：复用题卡'; });
        await setMode(page, 'closed');
        await trigger.click();
        await setMode(page, 'half');
        assert.deepEqual(await getColorCounts(canvas), initial, 'reused question DOM must not inherit the previous draft');
        await drawStroke(cdp, canvas, 'pen', 32);
        assert.notDeepEqual(await getColorCounts(canvas), initial);
        await action(/清空/).click();
        assert.deepEqual(await getColorCounts(canvas), initial, 'clear must remove all ink for the current question');

        await page.locator('[name="ProblemItemElement"]').evaluate(element => element.remove());
        await trigger.waitFor({ state: 'detached' });
        await setMode(page, 'closed');
        assert.equal(await page.locator('#znx-scratchpad[data-mode="half"], #znx-scratchpad[data-mode="full"]').count(), 0);
        await page.reload();
        await trigger.click();
        await setMode(page, 'half');
        await bluePreset.click();
        assert.equal(await colorInput.inputValue(), '#1744fd', 'edited preset must survive a reload');
        console.log('Scratchpad narrow toolbar, live scrolling, pen/mouse/touch, formula and figures, resize, undo/clear, custom colors and SPA isolation OK');
    } finally {
        await page.close();
    }
}

module.exports = { verifyScratchpad };
if (require.main === module) (async () => {
    const { chromium } = require('playwright-core');
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });
    try {
        await verifyScratchpad(browser, readFileSync(join(__dirname, 'dist/ZhiNengX.user.js'), 'utf8'));
    } finally {
        await browser.close();
    }
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
