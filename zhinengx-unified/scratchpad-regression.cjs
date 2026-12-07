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
    const widthSlider = panel.locator('#znx-scratchpad-width');
    const scroller = panel.locator('#znx-scratchpad-paper-scroll');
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
        await panel.evaluate(element => Promise.allSettled(element.getAnimations().map(animation => animation.finished)));
        assert.match(await stemPreview.innerText(), /中文题干/);
        assert.equal(await stemPreview.locator('.katex math').count(), 1);
        assert.equal(await stemPreview.locator('.MathJax_SVG math').count(), 1);
        assert.match(await stemPreview.locator('.MathJax_SVG').last().innerText(), /积分渲染层/);
        assert.equal(await stemPreview.locator('img[alt="正文图"]').count(), 1);
        assert.equal(await stemPreview.locator('img[alt="题干图"]').count(), 1);
        assert.equal(await stemPreview.locator('img[alt="收藏"], img[alt="工具图"], input, button').count(), 0);
        assert.equal(await page.locator(activeStem + ' math').count(), 1, 'the live formula must remain attached');
        assert.ok((await getColorCounts(canvas)).black > initial.black + 15, 'full-screen expansion must preserve ink');
        assert.equal(await widthSlider.inputValue(), '2', 'the default brush should be finer');
        const beforeErase = await getColorCounts(canvas);
        await action('橡皮').click();
        const inkBox = await canvas.boundingBox();
        await page.mouse.click(inkBox.x + 43, inkBox.y + 35);
        const partlyErased = await getColorCounts(canvas);
        assert.ok(partlyErased.black > 0 && partlyErased.black < beforeErase.black - 10,
            'eraser must remove only the part it touches');
        await action('撤销').click();
        const restoredInk = await getColorCounts(canvas);
        // Repeated readback can change the browser's 2D rasterization backend.
        assert.ok(Math.abs(restoredInk.black - beforeErase.black) <= 5, 'undo must restore erased ink');
        await action('橡皮').click();
        await drawStroke(cdp, canvas, 'pen', 120);
        const thin = (await getColorCounts(canvas)).black - restoredInk.black;
        await action('撤销').click();
        await widthSlider.evaluate(element => {
            element.value = '5';
            element.dispatchEvent(new Event('input', { bubbles: true }));
        });
        assert.deepEqual(await getColorCounts(canvas), restoredInk, 'resizing the brush must only affect new strokes');
        await drawStroke(cdp, canvas, 'pen', 120);
        assert.ok((await getColorCounts(canvas)).black - restoredInk.black > thin,
            'a larger width must produce visibly thicker ink');
        await action('撤销').click();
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

        const scrollBox = await scroller.boundingBox();
        const stripX = Math.round(scrollBox.x + scrollBox.width - 17);
        const stripY = Math.round(scrollBox.y + scrollBox.height * 0.8);
        await scroller.evaluate(element => {
            element.addEventListener('scrollend', () => { element.dataset.testScrollEnded = 'true'; }, { once: true });
        });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: stripX, y: stripY }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: stripX, y: stripY - 90 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForFunction(() => {
            const element = document.querySelector('#znx-scratchpad-paper-scroll');
            return element.dataset.testScrollEnded === 'true' && element.scrollTop > 30;
        });
        const oldHeight = await scroller.evaluate(element => element.scrollHeight);
        await scroller.evaluate(element => { element.scrollTop = element.scrollHeight; });
        await page.waitForFunction(height => document.querySelector('#znx-scratchpad-paper-scroll').scrollHeight > height, oldHeight);
        const lowerTop = await scroller.evaluate(element => element.scrollTop);
        assert.deepEqual(await getColorCounts(canvas), initial, 'offscreen ink must not be painted at the new position');
        await drawStroke(cdp, canvas, 'pen', 64);
        const lowerInk = await getColorCounts(canvas);
        assert.ok(lowerInk.blue > 15, 'extended paper must accept new strokes ' + JSON.stringify({
            lowerInk, lowerTop, scrolledTo: await scroller.evaluate(element => element.scrollTop),
            canvas: await canvas.boundingBox(), scroller: await scroller.boundingBox()
        }));
        await action('折叠题目').click();
        assert.equal(await stemPreview.isVisible(), false);
        assert.equal(await scroller.evaluate(element => element.scrollTop), lowerTop);
        await action('查看题目').click();
        assert.match(await stemPreview.innerText(), /中文题干/);
        assert.equal(await scroller.evaluate(element => element.scrollTop), lowerTop);
        assert.deepEqual(await getColorCounts(canvas), lowerInk, 'opening the question must keep the lower draft in place');
        await action('收起').click();
        await setMode(page, 'closed');
        await trigger.click();
        await setMode(page, 'half');
        assert.equal(await scroller.evaluate(element => element.scrollTop), lowerTop,
            'returning to the same question must keep the paper position');
        assert.deepEqual(await getColorCounts(canvas), lowerInk);
        await action('全屏').click();
        await setMode(page, 'full');
        await scroller.evaluate(element => { element.scrollTop = 0; });
        const topInk = await getColorCounts(canvas);
        assert.ok(Math.abs(topInk.black - restoredInk.black) <= 5 && topInk.blue === restoredInk.blue,
            'returning to the first screen must restore its ink');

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
        assert.equal(await widthSlider.inputValue(), '5', 'preferred pen width must survive a reload');
        console.log('Scratchpad toolbar, input, pressure width, erasing/undo, long paper, pinned question, resize, colors and SPA isolation OK');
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
