const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { bundleFixture } = require('./browser-fixture.cjs');
const shortcuts = `
    import { setupKeyboardShortcutsHandler } from './src/features/shortcuts.js';
    setupKeyboardShortcutsHandler();
`;
const keyboard = bundleFixture(shortcuts);
const testModule = bundleFixture(`
import { generateBaseCSS } from './src/features/glass-theme.js';
import { markTrainingTaskSurfaces } from './src/site/training.js';
${shortcuts}
window.refreshTrainingStyles = () => {
    markTrainingTaskSurfaces();
    let style = document.getElementById('test-glass-style');
    if (!style) { style = document.createElement('style'); style.id = 'test-glass-style'; document.head.append(style); }
    style.textContent = generateBaseCSS();
};
window.refreshTrainingStyles();
`);

async function verifyTrainingInteractions(browser) {
    const page = await browser.newPage();
    try {
        await page.setContent(`<style>
            .MuiDialog-root { position:fixed; inset:0; background:rgba(0,0,0,.5); }
            .MuiDialog-paper { background:white; margin:30px; width:min(600px,80vw); padding:20px; }
            .modal-x { float:right; margin-top:-12px; }
            .ItuNqoKx0AHwZ4oyhli0G, ._1OqlLiE-C2ze43rNGNzdNy { background:white; padding:20px; }
        </style><div id="root"><div id="weaknessDisplayContainer">突破口</div>
            <button class="_3PKnc6pEGu7N8s8HYfTF2G">开始训练</button>
            <div class="_1OqlLiE-C2ze43rNGNzdNy"><div class="ItuNqoKx0AHwZ4oyhli0G">
                <div class="_3UKrdsn_MVrVP3ikIA3KeJ">试着把你对知识点的理解归纳在笔记里</div>
            </div><button id="next">继续</button></div>
            <section><section><div id="unrelated" style="background:rgb(255,255,255)">其他卡片</div></section></section>
        </div>`);
        await page.evaluate(() => {
            window.clicks = { start:0, next:0, close:0, leaked:0, footer:0 };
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
                const svg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"></path></svg>';
                const hasX = ['review', 'badge', 'generic', 'info', 'notes', 'renamedFooter',
                    'decision', 'disabledDecision', 'multipleFooter', 'submitFooter', 'alert', 'twoIcons'].includes(kind);
                const icon = '<button type="button" class="modal-x" data-dismiss-probe ' +
                    (kind === 'badge' ? 'id="badgePageCloseIcon" ' : '') + (disabled ? 'disabled' : '') + '>' + svg + '</button>';
                const footer = {
                    review:'<button id="closeBasicKnowledgeModal" data-dismiss-probe>关闭</button>',
                    labeled:'<button aria-label="关闭对话框" data-dismiss-probe></button>',
                    info:'<button id="close">知道了</button>',
                    decision:'<button id="close">确认</button>',
                    disabledDecision:'<button type="button" disabled>确认并继续</button>',
                    unknown:'<button>其他操作</button>',
                    notes:'<div><button type="button" data-footer-probe>好的</button></div>',
                    renamedFooter:'<button type="button" data-footer-probe>下次再看</button>',
                    multipleFooter:'<button type="button">好的</button><button type="button">再看看</button>',
                    submitFooter:'<button type="submit">好的</button>',
                    ambiguous:'<button data-dismiss-probe>关闭</button><button aria-label="关闭" data-dismiss-probe>×</button>'
                }[kind] || '';
                overlay.innerHTML = `<div class="MuiDialog-paper" role="${kind === 'alert' ? 'alertdialog' : 'dialog'}" tabindex="-1">
                    <div class="MuiDialogTitle-root">
                        ${hasX ? icon : ''}${kind === 'twoIcons' ? icon : ''}
                        <h2>${kind === 'review' ? '改了标题的复习页' : kind === 'notes' ? '「学长建议：如何作笔记」' : '任意标题'}</h2></div>
                    <div class="MuiDialogContent-root">${kind === 'badge' ? '成功攻克突破口' :
                        kind === 'notes' ? '<ul><li><button class="MuiLink-button">变量可分离的微分方程</button></li></ul>' : '正文'}</div>
                    <div class="MuiDialogActions-root">${footer}</div>
                </div>`;
                overlay.querySelectorAll('[data-dismiss-probe]').forEach(button => {
                    button.onclick = () => {
                        clicks.close++;
                        window.closedWith = button.id;
                        overlay.remove();
                        if (window.focusNextOnClose) document.querySelector('#next').focus();
                    };
                });
                overlay.querySelector('[data-footer-probe]')?.addEventListener('click', () => clicks.footer++);
                document.body.append(overlay); refreshTrainingStyles();
                overlay.firstElementChild.focus();
            };
        });
        for (const kind of ['review', 'badge', 'generic', 'labeled', 'info', 'notes', 'renamedFooter']) {
            if (kind === 'generic') await page.setViewportSize({width:390,height:720});
            await page.evaluate(kind => showDialog(kind), kind);
            const before = await page.evaluate(() => ({...clicks}));
            await page.keyboard.down('Enter');
            const after = await page.evaluate(() => ({...clicks}));
            assert.equal(after.close, before.close + 1);
            if (kind === 'review') assert.equal(await page.evaluate(() => closedWith), 'closeBasicKnowledgeModal');
            assert.equal(after.next, before.next, 'closing dialog must not click underlying continue');
            assert.equal(after.footer, before.footer, 'empty-focus Enter uses the title close and never a plain footer action');
            assert.equal(after.leaked, before.leaked, 'handled Enter must not reach host handlers');
            await page.keyboard.down('Enter');
            assert.equal(await page.evaluate(() => clicks.next), before.next, 'held Enter cannot advance after closing');
            assert.equal(await page.evaluate(() => clicks.leaked), before.leaked, 'held Enter must not leak to host handlers');
            await page.keyboard.up('Enter');
            await page.keyboard.press('Enter');
            assert.equal(await page.evaluate(() => clicks.next), before.next + 1, 'next physical Enter continues');
            if (kind === 'generic') await page.setViewportSize({width:1280,height:900});
        }
        for (const kind of ['unknown', 'badge', 'decision', 'disabledDecision', 'multipleFooter', 'submitFooter',
            'alert', 'ambiguous', 'twoIcons']) {
            await page.evaluate(kind => showDialog(kind, kind === 'badge'), kind);
            const before = await page.evaluate(() => ({...clicks}));
            await page.keyboard.press('Enter');
            assert.equal(await page.evaluate(() => clicks.close), before.close, 'ambiguous/disabled/decision dialog keeps native behavior');
            assert.equal(await page.evaluate(() => clicks.next), before.next, 'unknown/disabled modal isolates background');
            await page.evaluate(() => document.querySelector('.MuiDialog-root').remove());
        }
        await page.evaluate(() => {
            showDialog('decision');
            const button = document.querySelector('#close');
            button.setAttribute('aria-label','关闭');
            document.querySelector('.MuiDialogContent-root').append(button);
        });
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('.MuiDialog-root').count(),1,'visible confirmation wins over misleading close metadata');
        await page.locator('.MuiDialog-root').evaluate(dialog => dialog.remove());
        for (const where of ['left', 'body', 'nested-header']) {
            await page.evaluate(where => {
                showDialog('generic');
                const icon = document.querySelector('[data-dismiss-probe]');
                if (where === 'left') icon.style.cssFloat = 'left';
                else {
                    const content = document.querySelector('.MuiDialogContent-root');
                    if (where === 'body') content.append(icon);
                    else {
                        const header = document.createElement('header');
                        header.style.marginTop='160px';
                        header.append(icon);
                        content.append(header);
                    }
                }
            }, where);
            await page.keyboard.press('Enter');
            assert.equal(await page.locator('.MuiDialog-root').count(),1,'icon alone outside the title corner is insufficient');
            await page.locator('.MuiDialog-root').evaluate(dialog => dialog.remove());
        }
        await page.evaluate(() => {
            showDialog('generic');
            const other = document.createElement('button');
            other.textContent = '展开详情';
            other.onclick = () => window.detailsOpened = true;
            document.querySelector('.MuiDialogContent-root').append(other);
            other.focus();
        });
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(() => detailsOpened),true, 'a focused button keeps native Enter');
        assert.equal(await page.locator('.MuiDialog-root').count(),1);
        await page.evaluate(() => document.querySelector('.MuiDialog-root').remove());
        for (const focusedClose of [false, true]) {
            await page.evaluate(focusedClose => {
                window.focusNextOnClose = true;
                showDialog('generic');
                if (focusedClose) document.querySelector('[data-dismiss-probe]').focus();
            }, focusedClose);
            const before = await page.evaluate(() => clicks.next);
            await page.keyboard.down('Enter');
            assert.equal(await page.locator('.MuiDialog-root').count(),0);
            assert.equal(await page.evaluate(() => document.activeElement.id),'next');
            await page.keyboard.down('Enter');
            assert.equal(await page.evaluate(() => clicks.next),before,'focused continue stays idle during held Enter');
            await page.keyboard.up('Enter');
            await page.keyboard.press('Enter');
            assert.equal(await page.evaluate(() => clicks.next),before+1);
            await page.locator('#next').evaluate(button => button.blur());
        }
        await page.evaluate(() => {
            window.focusNextOnClose = false;
            showDialog('generic');
            showDialog('labeled');
        });
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('.MuiDialog-root').count(),2,'two independent foreground candidates are ambiguous');
        await page.locator('.MuiDialog-root').evaluateAll(dialogs => dialogs.forEach(dialog => dialog.remove()));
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
        assert.equal(await page.locator('.MuiDialog-root').count(),1,'dialog containing an editable field stays open even after blur');
        await page.locator('[role="dialog"] textarea').evaluate(input => input.remove());
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('.MuiDialog-root').count(),0);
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
        await page.evaluate(() => {
            window.reviewStarts = 0;
            document.querySelector('#review-shell button').onclick = () => reviewStarts++;
        });
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(() => reviewStarts),1,'Enter starts the recognized comprehensive test');
        await page.locator('#review-shell button').evaluate(button => { button.textContent='其他操作'; refreshTrainingStyles(); });
        assert.equal(await page.locator('[data-znx-review-test-shell], [data-znx-review-test-card], [data-znx-review-test-actions]').count(),0);
        await verifyQuestionEnter(page);
        await verifySolutionEnterHandoff(page);
        await verifyEnterFlowAndHints(browser);
        await verifyHomeEnter(browser);
        console.log('Dialog close → next → submit, inline Enter/home entry, glass option hints/mobile hide, repeat/focus OK');
    } finally { await page.close(); }
}

async function verifyQuestionEnter(page) {
    await page.goto('about:blank');
    await page.setContent(`<div id="root">
        <button id="checkAnswerButton" data-hit="outside">题卡外操作</button>
        <section id="lesson"><div class="jumbotron" id="question">
            <div name="ProblemItemElement">题目</div><input id="answer">
            <button id="checkAnswerButton" data-hit="submit">提交答案</button>
        </div>
        <div class="_3jLKNSk4Ul7LVR29Wq-u_0 _3o6JR3i2OgvQiLQ1EHnFmQ" id="footer">
            <button id="continueButton" data-hit="next">继续</button>
        </div></section>
    </div>`);
    await page.evaluate(() => {
        window.hits = [];
        document.addEventListener('click', event => {
            if (event.target.dataset.hit) hits.push(event.target.dataset.hit);
        });
    });
    await page.addScriptTag({content:keyboard});
    const hits = () => page.evaluate(() => [...window.hits]);
    await page.keyboard.press('Enter');
    assert.deepEqual(await hits(),['submit'],'owned submit outranks outside ID and stale sibling footer');
    await page.locator('#answer').focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await hits(),['submit','submit'],'site answer input without form can still submit');
    await page.locator('#question button').focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.deepEqual(await hits(),['submit','submit','submit'],'focused submit activates once per physical key');
    await page.locator('#question button').evaluate(button => { button.disabled=true; button.blur(); });
    await page.keyboard.press('Enter');
    assert.deepEqual(await hits(),['submit','submit','submit'],'disabled owned submit does not fall through to a stale next');
    await page.locator('#question button').evaluate(button => button.remove());
    await page.keyboard.press('Enter');
    assert.deepEqual(await hits(),['submit','submit','submit'],'removed submit must not unlock the previously mounted next');
    await page.locator('#footer button').evaluate(button => button.replaceWith(button.cloneNode(true)));
    await page.keyboard.press('Enter');
    assert.equal((await hits()).at(-1),'next','new result action in the mobile sibling footer can advance');
    await page.locator('#question').evaluate(panel => panel.insertAdjacentHTML('beforeend',
        '<button id="continueButton" data-hit="owned-next">继续</button>'));
    await page.locator('#footer').evaluate(footer => footer.insertAdjacentHTML('beforeend',
        '<button id="checkAnswerButton" data-hit="stale-submit">提交答案</button>'));
    await page.keyboard.press('Enter');
    assert.equal((await hits()).at(-1),'owned-next','an owned action outranks a stale submit in the sibling footer');
    await page.locator('[data-hit="owned-next"], [data-hit="stale-submit"]').evaluateAll(buttons => buttons.forEach(button => button.remove()));
    await page.locator('#footer').evaluate(footer => footer.insertAdjacentHTML('afterend',
        '<div class="_255o8TXkq5lm9O2fXXei4W"><button id="tryAgainButton" data-hit="retry">再试一次</button></div>'));
    const beforeAmbiguity = await hits();
    await page.keyboard.press('Enter');
    assert.deepEqual(await hits(),beforeAmbiguity,'two visible sibling footers are ambiguous');
    await page.locator('#footer + div').evaluate(footer => footer.remove());
    await page.locator('#lesson').evaluate(lesson => lesson.insertAdjacentHTML('afterend',
        '<section><div class="jumbotron"><div name="ProblemItemElement">另一题</div><button id="continueButton" data-hit="other">继续</button></div></section>'));
    await page.keyboard.press('Enter');
    assert.deepEqual(await hits(),beforeAmbiguity,'two visible question panels have no default action');
    await page.locator('#answer').focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await hits(),[...beforeAmbiguity,'next'],'focus inside one question determines the matching sibling footer');
    await page.locator('#answer').evaluate(answer => {
        answer.outerHTML = '<form><input id="answer"><button type="submit" data-hit="native">提交答案</button></form>';
        document.querySelector('form').onsubmit = event => { event.preventDefault(); hits.push('form'); };
    });
    await page.locator('#answer').focus();
    await page.keyboard.press('Enter');
    assert.deepEqual((await hits()).slice(-2),['native','form'],'focused standard form uses native implicit submit once');
}

async function verifySolutionEnterHandoff(page) {
    await page.goto('about:blank');
    await page.setContent(`<div id="root"><div class="jumbotron">
        <div name="ProblemItemElement">题目</div>
        <button id="solutionButton" type="button">查看题解</button>
        <button id="continueButton" type="button">继续</button>
    </div></div>`);
    await page.evaluate(() => {
        const root = document.getElementById('root');
        const opener = document.getElementById('solutionButton');
        window.solutionActions = [];
        window.solutionCloseTrusted = [];
        document.getElementById('continueButton').onclick = () => solutionActions.push('continue');
        opener.onclick = () => {
            solutionActions.push('open');
            const dialog = document.createElement('section');
            dialog.setAttribute('role', 'dialog');
            dialog.style.cssText = 'position:fixed;inset:25px;background:white';
            dialog.innerHTML = `
                <h2 tabindex="-1">题目解析</h2>
                <div id="solution">解析</div>
                <input aria-label="备注" hidden>
                <footer>
                    <button type="button" id="closeSolutionModalButton">我是猜对的</button>
                    <button type="button">复制题目和解析</button>
                    <button type="button" id="closeSolutionModalButton">关闭</button>
                </footer>`;
            dialog.querySelector('footer button:first-child').onclick = () => solutionActions.push('guess');
            dialog.querySelector('footer button:last-child').onclick = event => {
                solutionActions.push('close');
                solutionCloseTrusted.push(event.isTrusted);
                dialog.remove();
                root.removeAttribute('aria-hidden');
                opener.focus();
            };
            root.setAttribute('aria-hidden', 'true');
            document.body.append(dialog);
            dialog.querySelector('h2').focus();
        };
    });
    await page.addScriptTag({content:keyboard});
    const actions = () => page.evaluate(() => [...solutionActions]);
    const opener = page.locator('#solutionButton');
    const dialog = page.getByRole('dialog');
    const close = dialog.getByRole('button', {name:'关闭', exact:true});
    const closeHint = close.and(page.locator('[data-znx-enter-hint]'));
    const noHint = () => dialog.locator('[data-znx-enter-hint]').waitFor({state:'detached', timeout:2500});
    const hasCloseHint = async () => {
        await closeHint.waitFor({timeout:2500});
        assert.match(await close.evaluate(button => getComputedStyle(button, '::after').content), /\(Enter\)/);
        assert.equal(await close.innerText(), '关闭', 'the visual hint must not change the native button label');
    };
    await opener.click();
    await hasCloseHint();
    await close.focus();
    await hasCloseHint();
    for (const name of ['我是猜对的', '复制题目和解析']) {
        await dialog.getByRole('button', {name, exact:true}).focus();
        await noHint();
        await close.focus();
        await hasCloseHint();
    }
    const input = dialog.locator('input');
    await input.evaluate(element => { element.hidden = false; element.focus(); });
    await noHint();
    await input.evaluate(element => { element.hidden = true; });
    await dialog.getByRole('heading').focus();
    await hasCloseHint();
    await close.evaluate(button => { button.disabled = true; });
    await noHint();
    await close.evaluate(button => { button.disabled = false; });
    await hasCloseHint();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.deepEqual(await actions(), ['open','close'], 'one physical Enter closes only the explicit solution action');
    assert.equal(await opener.evaluate(button => button === document.activeElement), true);
    await page.locator('#continueButton[data-znx-enter-hint]').waitFor();
    await page.keyboard.press('Enter');
    assert.deepEqual(await actions(), ['open','close','continue'], 'the next Enter advances instead of reopening the solution');

    await opener.click();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await opener.evaluate(button => button === document.activeElement), true);
    await page.keyboard.press('Enter');
    assert.deepEqual((await actions()).slice(-3), ['open','close','open'], 'intentional Tab focus restores the native opener');

    await page.keyboard.press('Enter');
    await page.locator('#continueButton').evaluate(button => { button.disabled = true; });
    await page.locator('#continueButton[data-znx-enter-hint]').waitFor({state:'detached'});
    await page.keyboard.press('Enter');
    assert.equal((await actions()).filter(action => action === 'continue').length, 1,
        'handoff must not activate a disabled continuation');
    await close.focus();
    await hasCloseHint();
    await page.keyboard.press('Enter');
    await dialog.waitFor({state:'detached'});
    assert.equal(await page.evaluate(() => solutionCloseTrusted.at(-1)), true,
        'focused Close must still be activated by the browser, not a synthetic click');
}

async function verifyEnterFlowAndHints(browser) {
    const page = await browser.newPage({viewport:{width:1180,height:947}});
    const softKeys = '#znx-key-hints kbd:not([hidden])';
    try {
        await page.setContent(`<style>
            #root { padding:35px; max-width:600px; }
            .MuiDialog-root { position:fixed; inset:0; background:#e2e8f0; padding:65px 60px; }
            .MuiDialog-paper { background:white; width:520px; padding:32px; }
            .MuiDialogActions-root { margin-top:22px; }
            #options { display:flex; flex-direction:column; gap:15px; width:320px; margin:22px 0; }
            #options label { display:block; padding:9px 15px; border:1px solid; }
        </style><div id="root" aria-hidden="true">
            <div class="jumbotron"><div name="ProblemItemElement">已判题的题干</div>
                <button id="checkAnswerButton" data-hit="old-submit" style="display:none">提交答案</button>
            </div>
            <div class="_3o6JR3i2OgvQiLQ1EHnFmQ"><button id="solutionButton" data-hit="view">查看题解</button>
                <button id="continueButton" data-hit="next">继续</button>
            </div>
        </div><div class="MuiDialog-root"><div class="MuiDialog-paper" role="dialog" tabindex="-1">
            <div class="MuiDialogTitle-root"><h2>题目解析</h2></div>
            <div id="solution">解析内容</div>
            <div class="MuiDialogActions-root">
                <button type="button" data-znx-copy-solution data-hit="copy">复制题目及解析</button>
                <button type="button" id="closeSolutionModalButton" data-hit="guess">我是猜对的</button>
                <button type="button" id="closeSolutionModalButton" data-hit="close">关闭</button>
            </div>
        </div></div>`);
        await page.evaluate(() => {
            window.hits = [];
            const root = document.getElementById('root');
            document.querySelector('[role="dialog"]').focus();
            document.addEventListener('click', event => {
                const action = event.target.dataset.hit;
                if (!action) return;
                hits.push(action);
                if (action === 'close') {
                    document.querySelector('.MuiDialog-root').remove();
                    root.removeAttribute('aria-hidden');
                }
                if (action === 'next') {
                    root.innerHTML = `<div class="jumbotron"><div name="ProblemItemElement">新题</div>
                        <div id="options">
                            <label id="choiceButtonB" style="order:2"><input type="radio" name="choice">乙</label>
                            <label id="choiceButtonA" style="order:1"><input type="radio" name="choice">甲</label>
                        </div><button id="checkAnswerButton" data-hit="submit" style="width:110px;font-size:20px" disabled>提交答案</button></div>`;
                    root.addEventListener('change', () => root.querySelector('#checkAnswerButton').disabled = false);
                }
            });
        });
        const close = page.getByRole('button',{name:'关闭',exact:true});
        const originalCloseWidth = await close.evaluate(button => button.getBoundingClientRect().width);
        await page.addScriptTag({content:keyboard});
        function hintAt(key, selector) {
            return page.waitForFunction(({ key, selector, softKeys }) => {
                const target = document.querySelector(selector);
                if (key === 'Enter') return target?.hasAttribute('data-znx-enter-hint') &&
                    getComputedStyle(target,'::after').content.includes('(Enter)');
                const badge = Array.from(document.querySelectorAll(softKeys)).find(node => node.textContent === key);
                if (!target || !badge) return false;
                const a = target.getBoundingClientRect(), b = badge.getBoundingClientRect();
                return Math.abs(a.right + 8 - b.left) < 2 &&
                    Math.abs((a.top+a.bottom)/2 - (b.top+b.bottom)/2) < 2;
            }, {key,selector,softKeys});
        }
        const hits = () => page.evaluate(() => [...window.hits]);
        await hintAt('Enter','[data-hit="close"]');
        assert.equal(await page.locator('[data-hit="close"]').innerText(),'关闭');
        assert.ok(await close.evaluate(button => button.getBoundingClientRect().width) > originalCloseWidth + 20,
            'Enter suffix expands the ordinary action button');
        assert.equal(await page.locator('#znx-key-hints kbd').filter({hasText:'Enter'}).count(),0,'no detached Enter badge');
        assert.equal(await page.locator('#znx-key-hints').evaluate(layer => getComputedStyle(layer).pointerEvents),'none');
        await page.locator('[data-hit="copy"]').focus();
        await page.waitForFunction(() => !document.querySelector('[data-znx-enter-hint]'));
        await page.waitForFunction(selector => !document.querySelector(selector),softKeys);
        await page.locator('[role="dialog"]').focus();
        await hintAt('Enter','[data-hit="close"]');
        await page.keyboard.down('Enter');
        await page.keyboard.down('Enter');
        await page.keyboard.up('Enter');
        assert.deepEqual(await hits(),['close'],'one physical Enter closes without copying, guessing, or advancing');
        await hintAt('Enter','#continueButton');
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['close','next']);
        await hintAt('1','#choiceButtonA');
        await hintAt('2','#choiceButtonB');
        assert.equal(await page.locator('#choiceButtonA').innerText(),'甲','numeric hints stay outside the option label');
        assert.deepEqual(await page.locator(softKeys).allTextContents(),['1','2']);
        const paint = () => page.locator(softKeys).first().evaluate(badge => {
            const style = getComputedStyle(badge);
            return [style.backgroundColor,style.backdropFilter,style.color];
        });
        assert.deepEqual(await paint(),['rgba(255, 255, 255, 0.5)','blur(10px)','rgb(68, 68, 68)']);
        await page.evaluate(() => {
            document.documentElement.style.setProperty('--znx-glass-rgb','14, 14, 14');
            document.documentElement.style.setProperty('--znx-tab-text','#eee');
        });
        assert.deepEqual(await paint(),['rgba(14, 14, 14, 0.5)','blur(10px)','rgb(238, 238, 238)']);
        await page.locator('#options').evaluate(options => options.style.width='100vw');
        await page.waitForFunction(selector => !document.querySelector(selector),softKeys);
        await page.locator('#options').evaluate(options => options.style.removeProperty('width'));
        await hintAt('2','#choiceButtonB');
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['close','next'],'disabled submit waits for an answer');
        await page.keyboard.press('2');
        assert.equal(await page.locator('#choiceButtonB input').isChecked(),true);
        await hintAt('Enter','#checkAnswerButton');
        const submitFits = await page.locator('#checkAnswerButton').evaluate(button =>
            button.getBoundingClientRect().width > 110 && button.scrollWidth <= button.clientWidth + 1);
        assert.equal(submitFits,true,'fixed-width buttons expand enough to contain their Enter suffix');
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['close','next','submit']);
        await page.evaluate(() => {
            const panel = document.querySelector('.jumbotron');
            panel.insertAdjacentHTML('beforeend','<button id="continueButton" data-hit="result" disabled>继续</button>');
            panel.querySelector('#checkAnswerButton').click();
            panel.querySelector('#checkAnswerButton').remove();
            panel.querySelector('#continueButton').disabled = false;
        });
        await hintAt('Enter','#continueButton');
        await page.keyboard.press('Enter');
        assert.deepEqual((await hits()).slice(-2),['submit','result'],'a result button enabled in place can advance');

        for (const count of [4, 5, 6, 9, 10, 4]) {
            await page.locator('#options').evaluate((options, count) => {
                options.style.gap = '0';
                options.replaceChildren();
                for (let index = count; index >= 1; index--) {
                    const label = document.createElement('label');
                    label.id = 'choiceButton' + index;
                    label.style.order = index;
                    label.innerHTML = '<input type="radio" name="choice">' +
                        (index === 5 ? '我没有思路' : '选项 ' + index);
                    options.append(label);
                }
            }, count);
            const last = '#choiceButton' + count;
            await page.waitForFunction(({softKeys, count}) => document.querySelectorAll(softKeys).length === count,
                {softKeys, count});
            await hintAt(String(count), last);
            assert.equal(await page.locator(softKeys).count(), count);
            for (const key of count > 9 ? ['0','1','0','Enter'] : [String(count)]) {
                await page.keyboard.press(key);
            }
            assert.equal(await page.locator(last + ' input').isChecked(), true);
        }
    } finally {
        await page.close();
    }

    const mobile = await browser.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true});
    try {
        await mobile.setContent('<meta name="viewport" content="width=device-width"><div id="root"><div class="jumbotron">' +
            '<div name="ProblemItemElement">题目</div><input id="answer"><button id="checkAnswerButton">提交答案</button></div></div>');
        await mobile.addScriptTag({content:keyboard});
        assert.equal(await mobile.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches),false);
        assert.equal(await mobile.locator('#znx-key-hints').count(),0,'touch-only mobile does not show shortcut hints');
        assert.equal(await mobile.locator('[data-znx-enter-hint]').count(),0);
    } finally {
        await mobile.close();
    }
}

async function verifyHomeEnter(browser) {
    const page = await browser.newPage({viewport:{width:1023,height:850}});
    try {
        const base = 'https://replay.invalid';
        const html = `<div id="root" style="padding:30px"><div role="tablist">
            <button id="modulePageTabs训练" type="button" role="tab" aria-selected="true">训练</button></div>
            <div id="bottomButton" style="margin-top:28px"><div class="MuiButtonGroup-root" style="display:inline-flex">
                <button id="home-action" type="button" data-hit="entry" style="text-transform:uppercase">进入测试</button>
                <button id="home-dropdown" type="button" data-hit="dropdown"><svg width="12" height="12"><path d="M0,2 L6,8 L12,2"></path></svg></button>
            </div></div></div>`;
        await page.route(base + '/**', route => route.fulfill({contentType:'text/html;charset=utf-8',body:html}));
        await page.goto(base + '/module');
        await page.evaluate(() => {
            window.hits=[];
            document.addEventListener('click', e => {
                const name=e.target.closest('button')?.dataset.hit;
                if(name) hits.push(name);
            });
        });
        const main = page.locator('#home-action');
        const showHint = () => page.waitForFunction(() => !!document.querySelector('#home-action[data-znx-enter-hint]'));
        const noHint = () => page.waitForFunction(() => !document.querySelector('[data-znx-enter-hint]'));
        const hits = () => page.evaluate(() => [...window.hits]);
        await page.addScriptTag({content:keyboard});
        await showHint();
        assert.equal(await main.innerText(),'进入测试');
        assert.equal(await main.evaluate(button => getComputedStyle(button,'::after').textTransform),'none');
        await page.keyboard.down('Enter');
        await page.keyboard.down('Enter');
        await page.keyboard.up('Enter');
        assert.deepEqual(await hits(),['entry']);
        await main.evaluate(button => button.textContent='下一个突破口');
        await showHint();
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['entry','entry']);

        await page.locator('#home-dropdown').focus();
        await noHint();
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['entry','entry','dropdown'],'focused dropdown keeps its native action');
        await page.locator('#home-dropdown').evaluate(button => button.blur());
        await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
            '<div id="dashboard" style="position:fixed;inset:0;z-index:9999;background:white">大屏</div>'));
        await noHint();
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['entry','entry','dropdown'],'home action behind overlay is unavailable');
        await page.locator('#dashboard').evaluate(node => node.remove());
        await showHint();
        await page.locator('#modulePageTabs训练').evaluate(tab => tab.setAttribute('aria-selected','false'));
        await noHint();
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['entry','entry','dropdown'],'only the training tab may start training');
        await page.locator('#modulePageTabs训练').evaluate(tab => tab.setAttribute('aria-selected','true'));
        await showHint();
        await main.evaluate(button => button.disabled=true);
        await noHint();
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['entry','entry','dropdown']);
        await main.evaluate(button => {
            button.disabled=false;
            button.insertAdjacentHTML('afterend','<button id="duplicate" type="button" data-hit="duplicate">进入测试</button>');
        });
        await noHint();
        await page.keyboard.press('Enter');
        assert.deepEqual(await hits(),['entry','entry','dropdown'],'ambiguous training starters are not selected');
        await page.locator('#duplicate').evaluate(button => button.remove());
        await showHint();

        await page.goto(base + '/exam');
        await page.addScriptTag({content:keyboard});
        await page.waitForFunction(() => !!document.getElementById('znx-key-hints-style'));
        await noHint();
    } finally {
        await page.close();
    }
}
module.exports = { verifyTrainingInteractions };
if (require.main === module) (async () => {
    const browser = await chromium.launch({ channel:process.env.CHROME_CHANNEL || 'chrome', headless:true });
    try { await verifyTrainingInteractions(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
