const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const source = fs.readFileSync(path.join(__dirname, 'zhinengx_unified.user.js'), 'utf8');
const keyboard = source.slice(source.indexOf('        function isVisibleElement('), source.indexOf('        // 9. 做题模式感应器'));
const css = source.slice(source.indexOf('        function generateBaseCSS('), source.indexOf('        function initCSS('));
const markers = source.slice(source.indexOf('        function markTrainingTaskSurfaces('), source.indexOf('        function markFinishTestDialog('));
const testModule = `const isDarkModeActive = () => document.documentElement.hasAttribute('data-darkreader-scheme');
${css}
${markers}
${keyboard}
function refreshTrainingStyles() {
    markTrainingTaskSurfaces();
    let style = document.getElementById('test-glass-style');
    if (!style) { style = document.createElement('style'); style.id = 'test-glass-style'; document.head.append(style); }
    style.textContent = generateBaseCSS();
}
refreshTrainingStyles(); KeyboardManager.init();`;

async function verifyTrainingInteractions(browser) {
    const page = await browser.newPage();
    try {
        await page.setContent(`<style>
            .MuiDialog-root { position:fixed; inset:0; background:rgba(0,0,0,.5); }
            .MuiDialog-paper { background:white; margin:30px; width:600px; padding:20px; }
            .ItuNqoKx0AHwZ4oyhli0G, ._1OqlLiE-C2ze43rNGNzdNy { background:white; padding:20px; }
        </style><div id="root"><div id="weaknessDisplayContainer">突破口</div>
            <button class="_3PKnc6pEGu7N8s8HYfTF2G">开始训练</button>
            <div class="_1OqlLiE-C2ze43rNGNzdNy"><div class="ItuNqoKx0AHwZ4oyhli0G">
                <div class="_3UKrdsn_MVrVP3ikIA3KeJ">试着把你对知识点的理解归纳在笔记里</div>
            </div><button id="next">继续</button></div>
            <section><section><div id="unrelated" style="background:rgb(255,255,255)">其他卡片</div></section></section>
        </div>`);
        await page.evaluate(() => {
            window.clicks = { start:0, next:0, close:0, leaked:0 };
            document.querySelector('button').onclick = () => clicks.start++;
            document.getElementById('next').onclick = () => clicks.next++;
        });
        await page.addScriptTag({ content:testModule });
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(() => clicks.start), 1, 'start works without a question context');
        await page.evaluate(() => document.querySelector('button').disabled = true);
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(() => clicks.next), 1, 'continue works on transition page without question inputs');
        await page.evaluate(() => {
            document.body.addEventListener('keydown', () => clicks.leaked++);
            window.showDialog = (kind, disabled = false) => {
                const overlay = document.createElement('div'); overlay.className = 'MuiDialog-root';
                overlay.innerHTML = `<div class="MuiDialog-paper" role="dialog">
                    <div class="MuiDialogTitle-root">${kind === 'review' ? '复习提要' : kind === 'notes' ? '「学长建议：如何作笔记」' : ''}</div>
                    <div class="MuiDialogContent-root">${kind === 'badge' ? '成功攻克突破口' : '正文'}</div>
                    <div class="MuiDialogActions-root"><button ${disabled ? 'disabled' : ''} id="${kind === 'review' ? 'closeBasicKnowledgeModal' : kind === 'badge' ? 'badgePageCloseIcon' : 'otherClose'}">关闭</button></div>
                </div>`;
                overlay.querySelector('button').onclick = () => { clicks.close++; overlay.remove(); };
                document.body.append(overlay); refreshTrainingStyles();
            };
        });
        for (const kind of ['review', 'badge']) {
            await page.evaluate(kind => showDialog(kind), kind);
            const before = await page.evaluate(() => ({...clicks}));
            await page.keyboard.press('Enter');
            const after = await page.evaluate(() => ({...clicks}));
            assert.equal(after.close, before.close + 1);
            assert.equal(after.next, before.next, 'closing dialog must not click underlying continue');
            assert.equal(after.leaked, before.leaked, 'handled Enter must not reach host handlers');
            await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', repeat:true, bubbles:true, cancelable:true })));
            assert.equal(await page.evaluate(() => clicks.next), before.next, 'held Enter cannot advance after closing');
            assert.equal(await page.evaluate(() => clicks.leaked), before.leaked, 'held Enter must not leak to host handlers');
            await page.keyboard.press('Enter');
            assert.equal(await page.evaluate(() => clicks.next), before.next + 1, 'next physical Enter continues');
        }
        for (const kind of ['unknown', 'notes', 'badge']) {
            await page.evaluate(kind => showDialog(kind, kind === 'badge'), kind);
            const before = await page.evaluate(() => ({...clicks}));
            await page.keyboard.press('Enter');
            assert.equal(await page.evaluate(() => clicks.next), before.next, 'unknown/disabled modal isolates background');
            await page.evaluate(() => document.querySelector('.MuiDialog-root').remove());
        }
        await page.evaluate(() => showDialog('badge'));
        for (const key of ['Control+Enter', 'Alt+Enter', 'Meta+Enter', 'Shift+Enter']) await page.keyboard.press(key);
        assert.equal(await page.locator('.MuiDialog-root').count(), 1, 'modified Enter must not close modal');
        await page.evaluate(() => {
            const input = document.createElement('textarea'); document.querySelector('[role="dialog"]').append(input); input.focus();
        });
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('.MuiDialog-root').count(), 1, 'textarea retains native Enter');
        assert.equal(await page.evaluate(() => {
            const event = new KeyboardEvent('keydown', { key:'Enter', repeat:true, bubbles:true, cancelable:true });
            document.activeElement.dispatchEvent(event); return event.defaultPrevented;
        }), false, 'textarea repeated Enter retains native behavior');
        await page.evaluate(() => {
            document.activeElement.blur();
            window.dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', isComposing:true, bubbles:true }));
        });
        assert.equal(await page.locator('.MuiDialog-root').count(), 1, 'IME confirmation must not close modal');
        await page.keyboard.press('Enter');
        await page.evaluate(() => {
            const hidden = document.createElement('div'); hidden.className='MuiDialog-root'; hidden.setAttribute('aria-hidden','true');
            hidden.innerHTML='<div role="dialog" style="visibility:visible">隐藏旧弹窗</div>'; document.body.append(hidden);
        });
        const before = await page.evaluate(() => clicks.next);
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(() => clicks.next), before + 1, 'hidden modal descendants must not block continue');
        await page.evaluate(() => document.querySelector('.MuiDialog-root').remove());
        for (const dark of [false, true]) {
            await page.evaluate(dark => { document.documentElement.toggleAttribute('data-darkreader-scheme', dark); refreshTrainingStyles(); }, dark);
            const card = await page.locator('[data-znx-training-recap-card]').evaluate(el => ({bg:getComputedStyle(el).backgroundColor, blur:getComputedStyle(el).backdropFilter}));
            assert.equal(card.bg, dark ? 'rgba(14, 14, 14, 0.5)' : 'rgba(255, 255, 255, 0.5)');
            assert.equal(card.blur, 'blur(10px)');
            assert.equal(await page.locator('[data-znx-training-recap-shell]').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
            assert.equal(await page.locator('#unrelated').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)');
            for (const kind of ['badge', 'notes']) {
                await page.evaluate(kind => showDialog(kind), kind);
                const style = await page.locator('[data-znx-training-task-dialog]').evaluate(el => ({bg:getComputedStyle(el).backgroundColor, blur:getComputedStyle(el).backdropFilter}));
                assert.equal(style.bg, dark ? 'rgba(14, 14, 14, 0.65)' : 'rgba(255, 255, 255, 0.65)');
                assert.equal(style.blur, 'blur(20px)');
                await page.evaluate(() => document.querySelector('.MuiDialog-root').remove());
            }
        }
        await page.evaluate(() => { document.querySelector('._3UKrdsn_MVrVP3ikIA3KeJ').textContent='无关内容'; refreshTrainingStyles(); });
        assert.equal(await page.locator('[data-znx-training-recap-card], [data-znx-training-recap-shell]').count(), 0, 'SPA content reuse removes scoped markers');
        await page.evaluate(() => {
            document.querySelector('._3UKrdsn_MVrVP3ikIA3KeJ').textContent='试着把你对知识点的理解归纳在笔记里';
            refreshTrainingStyles(); document.querySelector('.ItuNqoKx0AHwZ4oyhli0G').remove(); refreshTrainingStyles();
        });
        assert.equal(await page.locator('[data-znx-training-recap-shell]').count(), 0, 'removing SPA card cleans the reused shell');
        await page.locator('#root').evaluate(root => root.insertAdjacentHTML('beforeend', `
            <style>
                ._1OqlLiE-C2ze43rNGNzdNy { background:#fff!important; transform:translateZ(0); }
                .ItuNqoKx0AHwZ4oyhli0G { background-color:#fff!important; display:table-row!important; }
                ._1GH8uYjRPopnGvvZ8xKt-g { background-color:#dadada!important; position:fixed!important; }
            </style>
            <div class="_1OqlLiE-C2ze43rNGNzdNy" id="review-shell">
                <div class="ItuNqoKx0AHwZ4oyhli0G"><div class="_3UKrdsn_MVrVP3ikIA3KeJ">再不复习就忘了！<br>综合测试（约5题）</div></div>
                <div class="_1GH8uYjRPopnGvvZ8xKt-g"><button>元气满满</button></div>
            </div>`));
        for (const dark of [false,true]) {
            await page.evaluate(dark => { document.documentElement.toggleAttribute('data-darkreader-scheme', dark); refreshTrainingStyles(); }, dark);
            for (const surface of ['card','actions']) {
                const actual = await page.locator('[data-znx-review-test-' + surface + ']').evaluate(el =>
                    [getComputedStyle(el).backgroundColor, getComputedStyle(el).backdropFilter]);
                assert.deepEqual(actual, [dark ? 'rgba(14, 14, 14, 0.5)' : 'rgba(255, 255, 255, 0.5)', 'blur(10px)']);
            }
            const shell = await page.locator('[data-znx-review-test-shell]').evaluate(el =>
                [getComputedStyle(el).backgroundColor, getComputedStyle(el).transform]);
            assert.deepEqual(shell, ['rgba(0, 0, 0, 0)', 'none']);
        }
        await page.locator('#review-shell button').evaluate(button => { button.textContent='其他操作'; refreshTrainingStyles(); });
        assert.equal(await page.locator('[data-znx-review-test-shell], [data-znx-review-test-card], [data-znx-review-test-actions]').count(),0);
        console.log('Training start/review/badge priority, repeat/IME/input isolation, scoped light/dark glass OK');
    } finally { await page.close(); }
}
module.exports = { verifyTrainingInteractions };
if (require.main === module) (async () => {
    const browser = await chromium.launch({ channel:process.env.CHROME_CHANNEL || 'chrome', headless:true });
    try { await verifyTrainingInteractions(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
