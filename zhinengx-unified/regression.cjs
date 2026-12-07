const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { bundleFixture } = require('./browser-fixture.cjs');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const baseline = file => execFileSync('git', ['show', 'ab81e2b:' + file], { cwd: root, encoding: 'utf8' });
const beauty = baseline('zhinengx-beautifier/zhinengx_beautifier.user.js');
const exporter = baseline('zhinengx-exporter/zhinengx_exporter.user.js');
const unified = read('zhinengx-unified/dist/ZhiNengX.user.js');
const copyModule = bundleFixture(`
    import { setupQuestionTools } from './src/site/question-tools.js';
    import { createProblemCopy } from './src/features/problem-copy.js';
    setupQuestionTools(createProblemCopy());
`);
const devBuild = require('./dev-build.json');
const fixtureText = name => read('zhinengx-unified/fixtures/' + name);
const profile = JSON.parse(fixtureText('profile.json'));
const fixture = read('dev_resources/copy-solution-test.html');
const origin = 'https://replay.invalid';
const html = '<div id="root"><div class="MuiTabs-flexContainer"><button id="modulePageTabs历史">历史</button></div></div>';
const outputs = {};

async function verifySiblingFigures(browser) {
    const page = await browser.newPage();
    await page.route('**/*', route => {
        const url = route.request().url();
        if (url === origin + '/') return route.fulfill({contentType:'text/html;charset=utf-8', body:fixture});
        if (url === origin + '/copy-module.js') return route.fulfill({contentType:'text/javascript', body:copyModule});
        return route.abort();
    });
    const liveContent = () => page.locator('[name="ProblemItemElement"]').evaluate(element => {
        const clone = element.cloneNode(true);
        clone.querySelector('#znx-problem-tools-bar')?.remove();
        return clone.innerHTML;
    });
    try {
        for (const dark of [false, true]) {
            await page.goto(origin);
            if (dark) await page.locator('#theme').click();
            await page.locator('.jumbotron').evaluate((element, markup) => {
                fixtures.replaceChildren();
                element.outerHTML = markup;
            }, fixtureText('training-figures.html'));
            await page.locator('#znx-copy-problem-btn').waitFor();
            const before = await liveContent();
            let expected;
            for (const mode of ['api', 'exec', 'manual']) {
                await page.evaluate(mode => { testState.mode = mode; testState.clipboard = ''; }, mode);
                await page.locator('#znx-copy-problem-btn').click();
                const result = mode === 'manual' ? await page.locator('#znx-copy-modal textarea').inputValue() :
                    await page.evaluate(() => testState.clipboard);
                assert.match(result, /中文题干：比较/);
                assert.ok(result.includes('$x+1$') && result.includes('$\\sqrt{y}$') && result.includes('$$\n\\int_0^1 x\\,dx\n$$'), result);
                assert.doesNotMatch(result, /不应重复|sqrt\(y\)|收藏|显示有问题|bookmark-control|tool-control/);
                for (const image of ['inline-figure.png', 'stem-figure.png', 'choice-inline.png', 'choice-a.png', 'choice-b.png']) {
                    assert.equal(result.split(image).length - 1, 1, image + ' must be copied exactly once');
                }
                assert.match(result, /A\. !\[纯图选项\][\s\S]+B\. 图文选项[\s\S]+C\. 无图选项 \$\\frac\{1\}\{2\}\$/);
                if (expected) assert.equal(result, expected, 'clipboard fallbacks must retain identical Chinese, formulas and images');
                expected = result;
                if (mode === 'manual') await page.locator('#znx-modal-close-btn').click();
                assert.equal(await liveContent(), before, 'copy must not change the live question, figure or option DOM');
            }
            await page.evaluate(() => { testState.mode = 'api'; });
            for (const emptySource of [null, '', '   ']) {
                await page.locator('#choiceButtonC > img').evaluate((image, value) => {
                    if (value === null) image.removeAttribute('src'); else image.setAttribute('src', value);
                }, emptySource);
                await page.locator('#znx-copy-problem-btn').click();
                assert.equal(await page.evaluate(() => testState.clipboard), expected, 'empty sibling figure placeholders must not alter content');
            }
            await page.locator('#choiceButtonA > img').evaluate(image => image.setAttribute('src', 'javascript:alert(1)'));
            await page.evaluate(() => { testState.clipboard = 'unchanged'; });
            await page.locator('#znx-copy-problem-btn').click();
            assert.equal(await page.evaluate(() => testState.clipboard), 'unchanged', 'unsupported sibling image URL must fail clearly');
            await page.evaluate(() => {
                document.querySelector('#choiceButtonB ._1k3mGSmTcEeUJoNkx42TGU').textContent = '普通选项';
                document.querySelector('[name="ProblemItemElement"]').querySelectorAll('img').forEach(image => image.remove());
            });
            await page.locator('#znx-copy-problem-btn').click();
            assert.doesNotMatch(await page.evaluate(() => testState.clipboard), /!\[/, 'questions without figures remain valid');
            for (const figureClass of ['_3LMsr70yfivIOpoSftZdZM', '_1XNy9q34kL_KYN7_z2MPmp']) {
                await page.evaluate(figureClass => {
                    fixtures.replaceChildren();
                    const dialog = makeDialog('<div><div>弹窗原题<img src="/modal-question.png" alt="原题图"></div><br>' +
                        '<div>A. 文字选项 <math><mfrac><mn>1</mn><mn>2</mn></mfrac></math></div><div>B. 无图选项</div></div>',
                        '<p>解析 <math><mi>x</mi></math></p>');
                    const solution = dialog.querySelector('#solution');
                    solution.insertAdjacentHTML('afterend', '<img class="' + figureClass + '" src="/solution-figure.png" alt="解析图"><img class="' + figureClass + '"><button><img src="/modal-control.png">收藏</button>');
                }, figureClass);
                await page.locator('[data-znx-copy-solution]').click();
                const result = await page.evaluate(() => testState.clipboard);
                assert.ok(result.includes('![原题图](' + origin + '/modal-question.png)'));
                assert.match(result, /A\. 文字选项 \$\\frac\{1\}\{2\}\$[\s\S]+B\. 无图选项/);
                assert.ok(result.includes('## 解析\n\n解析 $x$') && result.includes('![解析图](' + origin + '/solution-figure.png)'));
                assert.doesNotMatch(result, /modal-control|收藏/);
                assert.equal(await page.locator('#solution math').count(), 1, 'solution formula DOM must remain intact');
            }
        }
        console.log('Sibling stem/option/solution figures, image-only choices, empty placeholders, visual order, mixed formulas, Chinese and three copy tiers OK');
    } finally {
        await page.close();
    }
}

async function verifyVersionBadge(browser) {
    const { buildUserscript } = await import('./build.mjs');
    const { outputFiles: [release] } = await buildUserscript({ channel: 'beta', version: '10.0.1-beta.1' });
    const { outputFiles: [development] } = await buildUserscript();
    const cases = [
        { source: development.text, script: undefined },
        { source: development.text, script: { name: '知能行考研数学-增强插件', version: '10.0.0-beta.2' } },
        { source: release.text, script: { name: '[DEV] 知能行本地调试', version: '10.0.0-dev.1.1' } },
        {
            source: development.text,
            script: { name: '[DEV] 知能行合体助手（本地调试）', version: '8.4.1-dev.1.5' },
            badge: [devBuild.version, devBuild.modifiedAt]
        }
    ];

    const page = await browser.newPage();
    await page.route('**/*', route => route.request().url() === origin + '/' ?
        route.fulfill({ contentType: 'text/html;charset=utf-8', body: html }) : route.abort());
    try {
        for (const { source, script, badge } of cases) {
            await page.goto(origin);
            await page.evaluate(script => {
                if (script) window.GM_info = { script };
                localStorage.setItem('znx_beautifier_settings', '{"showWaifu":false,"showWallpaper":false}');
            }, script);
            await page.addScriptTag({ content: source });
            await page.locator('#modulePageTabs美化').waitFor({ timeout: 6000 });
            const actual = await page.locator('#znx-dev-watermark').allTextContents();
            if (badge) {
                assert.equal(actual.length, 1);
                assert.ok(badge.every(value => actual[0].includes(value)), 'DEV footer must use the source version and timestamp');
            } else {
                assert.deepEqual(actual, [], 'public or unmarked installation must never show the DEV footer');
            }
        }
        console.log('DEV footer appears only with the DEV build and local debug header');
    } finally {
        await page.close();
    }
}

async function run(browser, variant) {
    const combined = variant === 'unified';
    const context = await browser.newContext({ hasTouch: true });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    let documentHtml = html;
    let requests = 0;
    await context.route('**/*', async route => {
        const url = route.request().url();
        if (url === origin + '/') return route.fulfill({ contentType: 'text/html;charset=utf-8', body: documentHtml });
        if (url === origin + '/getUserProfileDiagramLast') {
            requests++;
            return route.fulfill({ json: profile });
        }
        return route.abort();
    });
    await page.addInitScript(() => {
        localStorage.setItem('znx_beautifier_settings', JSON.stringify({ showWaifu:false, showWallpaper:false }));
        if (!localStorage.getItem('znx_countdown_card_pos'))
            localStorage.setItem('znx_countdown_card_pos', '{"top":110,"left":100}');
        Date.now = () => new Date(2026,10,20,12).getTime();
        window.copyResult = '';
        window.GM_setClipboard = value => { window.copyResult = value; };
        Object.defineProperty(navigator,'clipboard',{ configurable:true,value:{writeText:async value => { window.copyResult = value; }} });
        window.soundStarts = 0;
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function(...args) { window.soundStarts++; return start.apply(this,args); };
    });
    await page.addInitScript({content: combined ? unified : exporter + '\n' + beauty});
    documentHtml = '<head><script>fetch("/getUserProfileDiagramLast")</script></head>' + html;
    await page.goto(origin);
    await page.waitForFunction(() => !!sessionStorage.getItem('znx-exporter-session'));
    // The legacy exporter checks the initial tab on a DOM mutation.
    await page.evaluate(() => document.body.append(document.createElement('span')));
    await page.locator('#modulePageTabs导出').click();
    await page.waitForFunction(() => window.copyResult.startsWith('# 知能行'));
    assert.equal(requests, 1, 'export must use the initial page response');
    outputs[variant] = await page.evaluate(() => window.copyResult);
    assert.match(outputs[variant], /12月20日/);
    console.log(variant, 'first response, Markdown report, date column OK');

    if (combined) {
        await page.evaluate(()=>{
            navigator.clipboard.writeText=async()=>{throw Error('simulated clipboard rejection')};
            document.execCommand=()=>false;
        });
        await page.locator('#modulePageTabs导出').click();
        const manual=page.locator('#znx-copy-modal');
        assert.match(await manual.locator('h4').innerText(),/诊断报告/);
        assert.equal(await manual.locator('textarea').inputValue(),outputs[variant]);
        await manual.locator('#znx-modal-close-btn').click();
        await page.evaluate(()=>{
            document.execCommand=command=>{
                if(command!=='copy') return false;
                window.compatValue=document.activeElement.value;
                return true;
            };
        });
        await page.locator('#modulePageTabs导出').click();
        assert.equal(await page.evaluate(()=>window.compatValue),outputs[variant]);
        console.log('Report clipboard compatibility and manual fallback OK');
    }
    await page.locator('#modulePageTabs美化').click();
    const pet=page.locator('#znx-toggle-waifu');
    await pet.check();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('znx_beautifier_settings')).showWaifu),true);
    await page.waitForFunction(()=>!!document.querySelector('#live2d-fa-css, #live2d-widget-script'));
    await pet.uncheck();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('znx_beautifier_settings')).showWaifu),false);
    await page.locator('#znx-settings-close-btn').click();
    await page.locator('#znx-settings-modal').waitFor({state:'detached'});
    console.log(variant,'pet control, resource request and persisted setting OK');
    const card = page.locator('#znx-time-manager');
    const pos = () => page.evaluate(() => JSON.parse(localStorage.getItem('znx_countdown_card_pos')));
    assert.equal(Math.round((await card.boundingBox()).x),100);
    assert.equal(await page.locator('#znx-anime-bg').evaluate(el => el.style.display),'none');
    assert.equal(await page.locator('#waifu').count(),0);
    const point = await card.boundingBox();
    const x=point.x+30, y=point.y+20;
    await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x+50,y+40); await page.mouse.up();
    assert.deepEqual(await pos(),{left:150,top:150});
    const cdp=await context.newCDPSession(page);
    for (const [type,touchPoints] of [['touchStart',[{x:180,y:170}]],['touchMove',[{x:230,y:205}]],['touchEnd',[]]]) {
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    }
    assert.deepEqual(await pos(),{left:200,top:185});
    console.log(variant,'legacy settings, mouse and touch drag OK');

    for (const kind of ['choice', 'blank']) {
        await page.evaluate(source => {
            const tree = new DOMParser().parseFromString(source, 'text/html');
            document.querySelector('#root').replaceWith(document.importNode(tree.querySelector('#root'), true));
            document.activeElement.blur();
        }, fixtureText(kind + '.html'));
        if (kind === 'choice') {
            const second = 'choiceButtonB';
            const visualOrder = await page.locator('label').evaluateAll(labels =>
                labels.sort((a,b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(el => el.id));
            assert.deepEqual(visualOrder, ['choiceButtonA', second]);
            await page.keyboard.press('2');
            assert.equal(await page.locator('input[name=choice]:checked').evaluate(el=>el.closest('label').id),second);
            assert.equal(await page.locator('input[name=choice]:checked').count(),1);
            await page.evaluate(() => {
                const btn=document.querySelector('#checkAnswerButton');
                btn.disabled=false;
                btn.addEventListener('click',()=>window.submitCount=(window.submitCount||0)+1);
            });
            await page.keyboard.press('Enter');
            assert.equal(await page.evaluate(()=>window.submitCount),1);
            const sounds = await page.evaluate(()=>window.soundStarts);
            await page.locator('#checkAnswerButton').click();
            assert.ok(await page.evaluate(()=>window.soundStarts)>sounds);
        } else {
            await page.keyboard.press('7');
            assert.equal(await page.locator('#answer').inputValue(),'7');
            assert.equal(await page.evaluate(()=>document.activeElement.id),'answer');
        }
        console.log(variant, kind,'keyboard OK');
    }
    await context.close();

    // Use the repository's full copy-module fixture in isolation, including its modal/error paths.
    const start = beauty.indexOf('function setupCopyProblemHandler()');
    const end = beauty.indexOf('// ==========================================',start);
    const darkModeStart = beauty.indexOf('function isDarkModeActive');
    const shared = beauty.slice(darkModeStart, beauty.indexOf('// ===', darkModeStart));
    const body = combined ? copyModule : shared + '\n' + beauty.slice(start, end) + '\nsetupCopyProblemHandler();';
    const cp = await browser.newPage();
    await cp.route('**/*',r=>r.fulfill(r.request().url().endsWith('/copy-module.js') ?
        {contentType:'text/javascript',body} :
        {contentType:'text/html;charset=utf-8',body:fixture}));
    for (const dark of [false,true]) {
        await cp.goto(origin);
        if (dark) await cp.locator('#theme').click();
        await cp.locator('#run-tests').click();
        await cp.waitForFunction(()=>document.querySelector('#results').textContent.includes('PASS') || document.querySelector('#results').textContent.includes('FAIL'));
        const results=await cp.locator('#results').innerText();
        assert.doesNotMatch(results,/FAIL/);
        assert.match(results,/重新进入训练页恢复入口/);
        await cp.evaluate(() => { testState.mode='manual'; document.querySelector('[data-znx-copy-solution]').click(); });
        const label=cp.locator('#znx-copy-modal h4');
        await label.waitFor();
        assert.equal(await label.evaluate(el=>getComputedStyle(el).color),dark?'rgb(56, 189, 248)':'rgb(15, 23, 42)');
        console.log(variant,dark?'dark':'light',results.split('\n').length,'copy assertions OK');
    }
    if (combined) {
        await cp.goto(origin);
        await cp.evaluate(() => {
            fixtures.replaceChildren();
            document.querySelector('.ProblemItem').innerHTML = '问题 <span class="katex"><span class="katex-mathml">x+1</span></span>';
        });
        await cp.locator('#znx-copy-problem-btn').click();
        assert.equal(await cp.evaluate(()=>testState.clipboard), '问题 $x+1$');
        await cp.evaluate(() => {
            const stem = document.querySelector('.ProblemItem');
            stem.innerHTML = '<div><img id="bookmarkStar" src="/star.png" alt="favStar"></div>' +
                '<div class="_2oaHGiIP00g_4hrsNR2dgf">[2016年真题] 设函数' +
                '<span class="katex-display"><span class="katex"><span class="katex-mathml">x+1</span></span></span>' +
                '<img alt="题图" src="/fixture.png">' +
                '<span class="MathJax_SVG"><math><msqrt><mi>x</mi></msqrt></math></span><script type="math/asciimath">sqrt(x)</script></div>';
            const options = document.createElement('div');
            options.style.cssText = 'display:flex;flex-direction:column-reverse';
            options.innerHTML = '<label id="choiceButtonB"><input type="radio" name="choice" value="B">' +
                '<div class="_1k3mGSmTcEeUJoNkx42TGU">乙</div><img class="_3EMvmkiprk0UoW2U8dG3fS"></label>' +
                '<label id="choiceButtonA"><input type="radio" name="choice" value="A">' +
                '<div class="_1k3mGSmTcEeUJoNkx42TGU">甲</div><img class="_3EMvmkiprk0UoW2U8dG3fS"></label>';
            stem.after(options);
        });
        const trainingDom = await cp.locator('.jumbotron').innerHTML();
        await cp.locator('#znx-copy-problem-btn').click();
        const training = await cp.evaluate(()=>testState.clipboard);
        assert.match(training, /^\[2016年真题\] 设函数/);
        assert.doesNotMatch(training, /favStar|\/star\.png/);
        assert.ok(training.includes('$$\nx+1\n$$'));
        assert.ok(training.includes('![题图](' + origin + '/fixture.png)'));
        assert.ok(training.includes('\\sqrt{x}') && !training.includes('sqrt(x)'));
        assert.match(training, /A\. 甲[\s\S]+B\. 乙/);
        assert.equal(await cp.locator('.jumbotron').innerHTML(), trainingDom, 'copy must preserve the live option controls and formulas');
        await cp.evaluate(() => {
            document.querySelectorAll('label > img').forEach(image => { image.src = '/choice-figure.png'; });
            const image = document.createElement('img');
            image.src = '/option-figure.png';
            image.alt = '选项题图';
            document.querySelector('#choiceButtonA ._1k3mGSmTcEeUJoNkx42TGU').append(image);
        });
        await cp.locator('#znx-copy-problem-btn').click();
        const withFigure = await cp.evaluate(() => testState.clipboard);
        assert.ok(withFigure.includes('![选项题图](' + origin + '/option-figure.png)'));
        assert.equal((withFigure.match(/choice-figure\.png/g) || []).length, 2, 'each sibling option figure must be retained');
        assert.doesNotMatch(withFigure, /favStar|\/star\.png/);
        for (const unavailable of ['figure', 'content']) {
            await cp.evaluate(kind => {
                const content = document.querySelector('#choiceButtonA ._1k3mGSmTcEeUJoNkx42TGU');
                if (kind === 'figure') content.querySelector('img').removeAttribute('src');
                else content.className = 'pending-content';
                testState.clipboard = 'unchanged';
            }, unavailable);
            await cp.locator('#znx-copy-problem-btn').click();
            assert.equal(await cp.evaluate(() => testState.clipboard), 'unchanged', unavailable + ' must not produce an incomplete copy');
            assert.match(await cp.locator('#znx-copy-toast').innerText(), /提取失败/);
            await cp.evaluate(kind => {
                if (kind === 'figure') document.querySelector('#choiceButtonA ._1k3mGSmTcEeUJoNkx42TGU img').src = '/option-figure.png';
                else document.querySelector('#choiceButtonA .pending-content').className = '_1k3mGSmTcEeUJoNkx42TGU';
            }, unavailable);
        }
        await cp.evaluate(() => {
            document.querySelectorAll('label > img').forEach(image => image.removeAttribute('src'));
            document.querySelector('._2oaHGiIP00g_4hrsNR2dgf').innerHTML =
                '比较下列各式 <span id="stem-math-Frame" class="MathJax_SVG" data-mathml="<math><mi>x</mi></math>"></span>。';
            document.querySelector('#choiceButtonA ._1k3mGSmTcEeUJoNkx42TGU').innerHTML =
                '第一项 <math><munder><mo>lim</mo><mrow><mi>t</mi><mo>→</mo><mn>0</mn></mrow></munder><mi>t</mi></math>';
            document.querySelector('#choiceButtonB ._1k3mGSmTcEeUJoNkx42TGU').innerHTML =
                '第二项 <span id="option-math-Frame" class="MathJax_SVG" data-mathml="<math><mi>y</mi></math>"></span>';
            window.MathJax = { Hub: { getAllJax: () => [
                { inputID: 'stem-math', inputJax: 'TeX', originalText: '\\frac{1}{x}' },
                { inputID: 'option-math', inputJax: 'AsciiMath', originalText: 'sqrt(y)' },
            ] } };
        });
        await cp.locator('#znx-copy-problem-btn').click();
        assert.equal(await cp.evaluate(() => testState.clipboard),
            '比较下列各式 $\\frac{1}{x}$ 。\n\nA. 第一项 $\\lim\\limits_{t\\to 0}t$\nB. 第二项 $y$');
        for (const formula of [
            '<span class="katex"><span class="katex-mathml">x+1</span></span>',
            '<script type="math/asciimath">sqrt(2)</script>'
        ]) {
            await cp.evaluate(markup => {
                fixtures.replaceChildren();
                makeDialog('<p>问题</p>',markup);
                testState.clipboard='unchanged';
            },formula);
            await cp.locator('[data-znx-copy-solution]').click();
            assert.equal(await cp.evaluate(()=>testState.clipboard),'unchanged');
            assert.match(await cp.locator('#znx-copy-toast').innerText(),/提取失败/);
        }
        console.log('Training stem, real images, text-only KaTeX and strict solution rejection OK');
    }
    await cp.close();
}
const chartStub = 'window.chartData={};window.chartOptions={};window.echarts={getInstanceByDom:()=>null,init:el=>({getWidth:()=>el.clientWidth,getHeight:()=>el.clientHeight,setOption:opt=>{const id=el.dataset.znxProgressPlot||el.id;chartData[id]=opt.series;chartOptions[id]=opt},dispose(){}})};';

async function verifyBeautifySettings(browser) {
    const page = await browser.newPage({viewport:{width:320,height:480}});
    page.setDefaultTimeout(6000);
    let requests = 0;
    let downloadGate;
    await page.route('**/*', async route => {
        const url = route.request().url();
        if (url.includes('/canvas-confetti@')) {
            requests++;
            if (downloadGate) await downloadGate;
            return route.fulfill({
                contentType:'text/javascript',
                body:'window.confetti = () => { window.feedbackProbe.confettiCalls++; };'
            });
        }
        if (url === origin + '/') {
            return route.fulfill({contentType:'text/html;charset=utf-8', body:html +
                '<button id="feedback-normal">普通操作</button><button id="feedback-success">我做对了</button>' +
                '<span id="feedback-error" hidden>答案错误</span>'});
        }
        return route.abort();
    });
    function seedFeedbackFixture() {
        const storageKey = 'znx_beautifier_settings';
        if (!localStorage.getItem(storageKey)) {
            localStorage.setItem(storageKey, '{"showWaifu":false,"showWallpaper":false}');
        }
        window.feedbackProbe = { contexts:0, sounds:[], confettiCalls:0 };
        const ignore = () => {};
        window.AudioContext = class {
            constructor() {
                this.currentTime = 0;
                this.destination = {};
                this.state = 'running';
                window.feedbackProbe.contexts++;
            }
            createOscillator() {
                return {
                    frequency:{ setValueAtTime:ignore, exponentialRampToValueAtTime:ignore },
                    connect:ignore, start:ignore, stop:time => window.feedbackProbe.sounds.push(time)
                };
            }
            createGain() {
                return { gain:{ setValueAtTime:ignore, exponentialRampToValueAtTime:ignore, linearRampToValueAtTime:ignore }, connect:ignore };
            }
        };
    }
    await page.addInitScript({content:`(${seedFeedbackFixture})();\n${unified}`});

    const trigger = page.locator('#modulePageTabs美化');
    const dialog = page.getByRole('dialog', {name:'美化设置'});
    const close = dialog.getByRole('button', {name:'关闭',exact:true});
    const wallpaper = dialog.getByRole('switch', {name:'壁纸'});
    const waifu = dialog.getByRole('switch', {name:'看板娘'});
    const confetti = dialog.getByRole('switch', {name:'彩带特效'});
    const audio = dialog.getByRole('switch', {name:'操作音效'});
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('znx_beautifier_settings')));
    const feedback = () => page.evaluate(() => window.feedbackProbe);
    const expectClosed = async () => {
        await dialog.waitFor({state:'detached'});
        assert.equal(await trigger.evaluate(button => button === document.activeElement),true);
    };
    const success = page.locator('#feedback-success');
    const normal = page.locator('#feedback-normal');
    const errorState = hidden => page.locator('#feedback-error').evaluate((node, value) => { node.hidden = value; }, hidden);
    let releaseDownload;
    try {
        await page.goto(origin);
        await page.waitForFunction(() => typeof window.confetti === 'function');
        assert.equal(requests,1,'existing settings default to enabled feedback');
        await trigger.focus();
        await page.keyboard.press('Enter');
        await dialog.waitFor();
        assert.equal(await close.evaluate(button => button === document.activeElement),true);
        await page.keyboard.press('Tab');
        assert.equal(await wallpaper.evaluate(input => input === document.activeElement),true);
        assert.equal(await dialog.getByRole('group',{name:'外观'}).getByRole('switch').count(),2);
        assert.equal(await dialog.getByRole('group',{name:'反馈'}).getByRole('switch').count(),2);
        assert.equal(await wallpaper.isChecked(),false);
        assert.equal(await waifu.isChecked(),false);
        assert.equal(await confetti.isChecked(),true);
        assert.equal(await audio.isChecked(),true);
        const bounds = await dialog.boundingBox();
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320 && bounds.y >= 0 && bounds.y + bounds.height <= 480);
        const color = () => dialog.evaluate(element => getComputedStyle(element).backgroundColor);
        assert.equal(await color(),'rgb(241, 243, 246)');
        await page.evaluate(() => document.documentElement.setAttribute('data-darkreader-scheme','dark'));
        assert.equal(await color(),'rgb(26, 32, 41)');
        await page.mouse.click(bounds.x + 3, bounds.y + 3);
        await dialog.locator('.znx-settings-panel').click({position:{x:100,y:8}});
        assert.equal(await dialog.isVisible(),true,'panel padding must not act as the backdrop');
        await wallpaper.check();
        assert.match(await page.locator('#znx-anime-bg').evaluate(el => el.style.backgroundImage),/t\.alcy\.cc/);
        await wallpaper.uncheck();
        await confetti.uncheck();
        await audio.focus();
        await page.keyboard.press('Space');
        assert.deepEqual(await state(),{showWaifu:false,showWallpaper:false,showConfetti:false,playSound:false});
        await page.keyboard.press('Escape');
        await expectClosed();
        await trigger.click();
        await page.mouse.click(2,2);
        await expectClosed();

        await page.setViewportSize({width:1024,height:720});
        await page.reload();
        await page.waitForFunction(() => document.getElementById('znx-anime-bg')?.style.display === 'none');
        assert.equal(requests,1,'disabled confetti must not request the CDN on reload');
        assert.equal(await page.locator('#confetti-script').count(),0);
        await success.click();
        assert.deepEqual(await feedback(),{contexts:0,sounds:[],confettiCalls:0});
        await trigger.click();
        assert.equal(await confetti.isChecked(),false);
        assert.equal(await audio.isChecked(),false);
        downloadGate = new Promise(resolve => { releaseDownload = resolve; });
        const download = page.waitForRequest(request => request.url().includes('/canvas-confetti@'));
        await confetti.check();
        await download;
        await confetti.uncheck();
        await confetti.check();
        releaseDownload();
        await page.waitForFunction(() => typeof window.confetti === 'function');
        assert.equal(requests,2,'re-enabling while the script is loading must reuse the request');
        await close.click();
        await expectClosed();
        await normal.click();
        await errorState(false);
        await success.click();
        assert.deepEqual(await feedback(),{contexts:0,sounds:[],confettiCalls:0});
        await errorState(true);
        await success.click();
        assert.deepEqual(await feedback(),{contexts:0,sounds:[],confettiCalls:1});

        await trigger.click();
        await confetti.uncheck();
        await audio.check();
        await page.keyboard.press('Escape');
        await expectClosed();
        await normal.click();
        await success.click();
        assert.deepEqual(await feedback(),{contexts:1,sounds:[.1,.1,.5],confettiCalls:1});
        assert.deepEqual(await state(),{showWaifu:false,showWallpaper:false,showConfetti:false,playSound:true});
        await page.evaluate(() => {
            document.body.insertAdjacentHTML('beforeend',
                '<div id="waifu" style="bottom:0"><div id="waifu-tool"><button id="waifu-tool-quit">关闭</button></div></div>');
            document.getElementById('waifu-tool-quit').click();
        });
        await page.waitForFunction(() => document.getElementById('waifu').style.display === 'none');
        assert.equal((await state()).showWaifu,false,'a late widget must still close when the setting is already disabled');
        console.log('Beautify settings, narrow/dark dialog, native focus, independent feedback and late widget dismissal OK');
    } finally {
        releaseDownload?.();
        await page.close();
    }
}

async function verifyStartupAndChartRetry(browser) {
    const page = await browser.newPage();
    page.setDefaultTimeout(6000);
    const pending = [];
    let profileRequests = 0;
    let releaseInitialImage;
    const initialImage = new Promise(resolve => { releaseInitialImage = resolve; });
    await page.route('**/*', async route => {
        const url = route.request().url();
        if (url.includes('/echarts@')) {
            pending.push(route);
        } else if (url.includes('/canvas-confetti@')) {
            await route.fulfill({contentType:'text/javascript', body:'window.confetti = () => {};'});
        } else if (url === origin + '/') {
            await route.fulfill({contentType:'text/html;charset=utf-8', body:
                '<script>fetch("/getUserProfileDiagramLast").then(response => response.json()).then(data => {' +
                'window.siteReceivedProgress = Boolean(data.status);' +
                '})</script><img src="/initial-image.png">' +
                html.replace('</button></div></div>', '</button>' +
                    '<button id="modulePageTabs训练" aria-selected="true">训练</button></div>' +
                    '<div id="bottomButton"><div class="MuiButtonGroup-root"><button disabled>继续测试</button></div></div></div>')});
        } else if (url === origin + '/initial-image.png') {
            releaseInitialImage(route);
        } else if (url === origin + '/getUserProfileDiagramLast') {
            profileRequests++;
            await route.fulfill({json:profile});
        } else {
            await route.abort();
        }
    });
    await page.addInitScript(() => {
        const nativeClone = Response.prototype.clone;
        Response.prototype.clone = function () {
            const copy = nativeClone.call(this);
            if (this.url.endsWith('/getUserProfileDiagramLast')) {
                const ready = new Promise(resolve => { window.releaseProgressClone = resolve; });
                const read = copy.json.bind(copy);
                copy.json = async () => {
                    await ready;
                    return read();
                };
            }
            return copy;
        };
    });
    await page.addInitScript({content:unified});
    await page.goto(origin, {waitUntil:'domcontentloaded'});
    const initialImageRoute = await initialImage;
    await page.waitForFunction(() => window.siteReceivedProgress && window.releaseProgressClone);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('znx-exporter-session')), null,
        'the host must receive and read its response while capture is still blocked');
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { writeText: async report => { window.capturedReport = report; } }
    }));
    const exportReport = page.locator('#modulePageTabs导出');
    await exportReport.click();
    assert.equal(await exportReport.isDisabled(), true);
    await page.evaluate(() => window.releaseProgressClone());
    await page.waitForFunction(()=>!!sessionStorage.getItem('znx-exporter-session'));
    await page.waitForFunction(() => window.capturedReport?.includes('导出报告'));
    assert.equal(profileRequests, 1, 'the report must reuse the pending captured response');
    const charts = page.locator('#modulePageTabs图表');
    await charts.waitFor();
    assert.equal(await page.locator('#znx-anime-bg').evaluate(el => getComputedStyle(el).backgroundImage), 'none');
    assert.equal(await page.locator('#confetti-script, #live2d-fa-css, #live2d-widget-script').count(), 0);
    await initialImageRoute.abort();
    await page.waitForLoadState('load');
    await page.waitForFunction(() => document.querySelector('#confetti-script') &&
        getComputedStyle(document.querySelector('#znx-anime-bg')).backgroundImage.includes('t.alcy.cc'));
    assert.equal(await page.locator('#live2d-fa-css, #live2d-widget-script').count(), 0);
    const trainingEntry = page.getByRole('button', {name:'继续测试'});
    await trainingEntry.evaluate(async button => {
        const cover = document.createElement('div');
        cover.id = 'test-training-cover';
        cover.style.cssText = 'position:fixed;inset:0;z-index:99999';
        document.body.append(cover);
        button.disabled = false;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    assert.equal(await page.locator('#live2d-fa-css, #live2d-widget-script').count(), 0,
        'a covered training button must not start the widget');
    await page.locator('#test-training-cover').evaluate(cover => cover.remove());
    await page.locator('#live2d-fa-css').waitFor({state:'attached'});
    assert.equal(await page.locator('#echarts-lib').count(), 0);
    assert.equal(pending.length, 0, 'homepage must not request ECharts');
    const firstRequest = page.waitForEvent('request', r => r.url().includes('/echarts@'));
    await charts.click();
    await firstRequest;
    assert.match(await charts.textContent(), /图表加载中/);
    await pending[0].abort();
    await charts.getByText('重试图表').waitFor();
    assert.equal(await page.locator('#echarts-lib').count(),0);
    const retry = page.waitForEvent('request', r => r.url().includes('/echarts@'));
    await charts.click();
    await retry;
    await charts.click();
    assert.equal(pending.length,2);
    await page.locator('.MuiTabs-flexContainer').evaluate(tabList => {
        const replacement = tabList.cloneNode(false);
        replacement.append(tabList.querySelector('#modulePageTabs历史').cloneNode(true));
        tabList.replaceWith(replacement);
    });
    await pending[1].fulfill({contentType:'text/javascript',body:chartStub});
    await page.waitForFunction(() => !!window.echarts);
    assert.equal(await page.locator('#znx-dashboard-modal').count(), 0, 'a detached tab must not open the dashboard');
    await charts.click();
    await page.locator('#znx-dashboard-modal').waitFor();
    await page.waitForFunction(()=>window.chartData?.today);
    await page.getByRole('button',{name:/关闭大屏/}).click();
    await charts.click();
    await page.locator('#znx-dashboard-modal').waitFor();
    assert.equal(pending.length,2);
    await page.getByRole('button',{name:/关闭大屏/}).click();

    const seconds = await page.locator('#znx-time-manager [data-znx-countdown-value]').nth(2).elementHandle();
    const firstValue = await seconds.textContent();
    await page.waitForFunction(({node, firstValue}) => node.isConnected && node.textContent !== firstValue,
        {node:seconds, firstValue});

    await page.locator('#root').evaluate(root => root.insertAdjacentHTML('afterbegin',
        '<header class="MuiAppBar-root"><span id="other-time">2:59</span></header><div><div>测试</div><div id="timer">3:00</div></div>'));
    assert.equal(await page.locator('.znx-topbar-timer').count(), 0, 'homepage timers are not scanned');
    await page.locator('#root').evaluate(root => root.insertAdjacentHTML('beforeend',
        '<section id="timer-test-question" class="jumbotron"><input type="text"></section>'));
    const timer = page.locator('#root #timer');
    await page.locator('#timer.znx-topbar-timer').waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#timer')).color === 'rgb(255, 51, 68)');
    assert.deepEqual(await timer.evaluate(el => [getComputedStyle(el).color, getComputedStyle(el).fontWeight]),
        ['rgb(255, 51, 68)', '900']);
    assert.equal(await page.locator('.znx-timer-warning-glow').count(), 0);
    await timer.evaluate(el => { el.firstChild.data = '2:59'; });
    await page.locator('#timer.znx-timer-warning-glow').waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#timer')).textShadow.includes('rgb(255, 0, 51)'));
    assert.equal(await page.locator('#other-time.znx-topbar-timer').count(), 0);
    await timer.evaluate(el => {
        const next = document.createElement('div');
        next.id = el.id;
        next.innerHTML = '<span>4:00</span>';
        el.replaceWith(next);
    });
    await page.locator('#timer.znx-topbar-timer:not(.znx-timer-warning-glow)').waitFor();
    await page.locator('#timer-test-question').evaluate(el => el.remove());
    await page.locator('#timer.znx-topbar-timer').waitFor({state:'detached'});

    await page.route(origin + '/module?tab=history', route => route.fulfill({
        contentType:'text/html;charset=utf-8',
        body:html.replace('id="modulePageTabs历史"', 'id="modulePageTabs历史" aria-selected="true"')
    }));
    await page.goto(origin + '/module?tab=history');
    await page.locator('#live2d-widget-script').waitFor({state:'attached'});
    console.log('Unblocked website response, gated Live2D, on-demand chart retry and scoped countdowns OK');
    await page.close();
}
async function verifyMigration(browser) {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    let artifact = exporter;
    let legacy = true;
    let date = [2026,10,20];
    const account = { username:'regression',examType:2 };
    function response(key, levels, ability) {
        return {profile:account,status:{topic_to_final_progress:{[key]:ability},progress_report_info:{
            progress_info_per_topic_all_module:{[key]:levels}
        }}};
    }
    let payload=response('limit-compute',[0,null,.3],0);
    const topic = {sorted_topics:['limit-compute'],progress_improvement_info_per_topic:{
        'limit-compute':{'0':{old_progress:0,new_progress:.1},'Dec25':{old_progress:.2,new_progress:.2}}
    }};
    payload.status.progress_report_info.period_to_progress_change_info={today:topic,cur_week:topic,last_week:topic};
    await context.route('**/*',async r=>{
        const url=r.request().url();
        if (url === origin+'/') return r.fulfill({contentType:'text/html;charset=utf-8',body:
            '<head><script src="/clock"></script><script src="/early"></script><script>fetch("/getUserProfileDiagramLast")</script></head>'+
            html+(legacy?'<script src="/beauty"></script>':'')});
        if (url === origin+'/clock') return r.fulfill({contentType:'text/javascript',body:
            'Date.now=()=>new Date('+date.join(',')+',12).getTime();'});
        if (url === origin+'/early' || url === origin+'/beauty')
            return r.fulfill({contentType:'text/javascript',body:url.endsWith('/early')?artifact:beauty});
        if (url === origin+'/getUserProfileDiagramLast') return r.fulfill({json:payload});
        if (url.includes('/echarts@')) return r.fulfill({contentType:'text/javascript',body:
            chartStub});
        return r.abort();
    });
    await page.addInitScript(()=>{
        if (!localStorage.getItem('znx_beautifier_settings')) {
            localStorage.setItem('znx_beautifier_settings','{"showWaifu":false,"showWallpaper":false}');
            localStorage.setItem('znx_countdown_card_pos','{"top":120,"left":130}');
        }
    });
    await page.goto(origin);
    await page.waitForFunction(()=>!!sessionStorage.getItem('znx-exporter-session'));
    const snapshot = () => page.evaluate(()=>JSON.parse(sessionStorage.getItem('znx-exporter-session')));
    const settings = () => page.evaluate(()=>[localStorage.getItem('znx_beautifier_settings'),localStorage.getItem('znx_countdown_card_pos')]);
    const originalSettings = await settings();
    async function reloadWith(source,isLegacy) {
        artifact=source;legacy=isLegacy;
        await page.reload();
        await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('znx-exporter-session')).pageLoad===performance.timeOrigin);
        await page.evaluate(()=>document.body.append(document.createElement('span')));
        assert.equal(await page.locator('#modulePageTabs导出').count(),1);
        assert.equal(await page.locator('#modulePageTabs图表').count(),1);
        assert.equal(await page.locator('#znx-time-manager').count(),1);
        assert.deepEqual(await settings(),originalSettings);
    }
    for (const [source,isLegacy] of [[unified,false],[exporter,true]]) {
        payload=response('det-compute',[.4],.15);
        await reloadWith(source,isLegacy);
        assert.deepEqual((await snapshot()).data.status.topic_to_final_progress,{'limit-compute':0,'det-compute':.15});
        await page.locator('#modulePageTabs图表').click();
        await page.waitForFunction(()=>window.chartData?.last_week);
        const matrix=await page.locator('#znx-chart-bar tbody tr').filter({hasText:'函数极限'}).locator('td').allTextContents();
        assert.deepEqual(matrix.map(x=>x.trim()),['函数极限','0.0%','—','30.0%','—','—','0%']);
        for (const period of ['today','cur_week','last_week']) {
            const series=await page.evaluate(key=>window.chartData[key],period);
            assert.deepEqual(series.map(s=>s.data[0]),[10,null,null,null,null,0]);
            assert.equal(series[5].name,'12月20日');
        }
    }
    async function xhrUpdate(day,key,periods) {
        const priorSnapshot = await page.evaluate(() => sessionStorage.getItem('znx-exporter-session'));
        date=[2026,10,day];
        payload=response(key,[.5],.25);
        payload.status.progress_report_info.period_to_progress_change_info=periods;
        await page.evaluate(async d=>{
            Date.now=()=>new Date(...d,12).getTime();
            await new Promise(resolve=>{
                const x=new XMLHttpRequest();
                x.open('GET','/getUserProfileDiagramLast');
                x.addEventListener('loadend',resolve);
                x.send();
            });
        },date);
        await page.waitForFunction(previous => sessionStorage.getItem('znx-exporter-session') !== previous, priorSnapshot);
        return (await snapshot()).data.status.progress_report_info.period_to_progress_change_info;
    }
    payload.status.progress_report_info.period_to_progress_change_info={
        today:topic,did_make_progress_today:false
    };
    await reloadWith(unified,false);
    await page.locator('#modulePageTabs图表').click();
    await page.waitForFunction(()=>window.chartData?.today);
    assert.deepEqual(await page.evaluate(()=>chartData.today.map(s=>s.data[0])),[10,null,null,null,null,0]);

    const noProgress={today:{sorted_topics:[],progress_improvement_info_per_topic:{}},did_make_progress_today:false};
    assert.deepEqual(Object.keys(await xhrUpdate(20,'det-compute',noProgress)).sort(),['cur_week','last_week']);
    assert.deepEqual((await xhrUpdate(20,'limit-compute',{today:topic})).today,topic);
    assert.deepEqual(Object.keys(await xhrUpdate(21,'det-compute')).sort(),['cur_week','last_week']);
    assert.deepEqual(await xhrUpdate(23,'limit-compute'),{});
    assert.equal((await snapshot()).data.status.topic_to_final_progress['det-compute'],.25);
    console.log('Upgrade, rollback, storage reuse, XHR subject merge, day/week rollover, zero/null, date bar and three chart series OK');
    await context.close();
}

async function verifyDashboardSubjectRefresh(browser) {
    const page = await browser.newPage();
    page.setDefaultTimeout(6500);
    try {
        const labels = { calc:'高数', la:'线代', prob:'概统' };
        const payloads = {
            calc: { 'limit-compute': { CONCEPTS:0 } },
            la: { 'det-compute': { CONCEPTS:.4, COMBO_SKILL:.2 } },
            prob: { prob:{ CONCEPTS:.3 }, probability:{ SIMPLE_APPLICATION:.6 } }
        };
        let active = 'calc';
        let examType = 1;
        let account = 'dashboard-fixture';
        let overrideProgress;
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.href.includes('/echarts@')) return route.fulfill({contentType:'text/javascript',body:chartStub});
            if (url.origin !== origin) return route.abort();
            if (url.pathname === '/') {
                active = url.searchParams.get('subject') || 'calc';
                if (url.searchParams.get('otherAccount')) account = 'other-dashboard-fixture';
                const source = `<div class="MuiAppBar-root"><button>知能行考研数学 -${labels[active]}</button>
                    <a href="#" id="switch-subject">切换至其他科目</a></div>${html}
                    <script>
                    document.getElementById('switch-subject').onclick = event => {
                        event.preventDefault();
                        setTimeout(() => {
                            const dialog = document.createElement('div');
                            dialog.className = 'MuiDialog-paper'; dialog.setAttribute('role','dialog');
                            dialog.innerHTML = '<div class="MuiDialogTitle-root"><h2>切换到其他科目</h2></div>';
                            Object.entries(${JSON.stringify(labels)}).forEach(([id,label]) => {
                                const button = document.createElement('button'); button.textContent = '切换到' + label;
                                button.disabled = id === ${JSON.stringify(active)};
                                button.onclick = () => setTimeout(() => {
                                    const accountFlag = window.switchAccount ? '&otherAccount=1' : '';
                                    location.replace('/?subject=' + id + accountFlag);
                                }, 120);
                                dialog.append(button);
                            });
                            document.body.append(dialog);
                        }, 80);
                    };
                    fetch('/getUserProfileDiagramLast');
                    </script>`;
                return route.fulfill({contentType:'text/html;charset=utf-8',body:source});
            }
            if (url.pathname === '/getUserProfileDiagramLast' && payloads[active]) {
                return route.fulfill({json:overrideProgress || {
                    profile:{username:account,examType}, status:{topic_to_detailedProgress:payloads[active]}
                }});
            }
            return route.fulfill({status:404,body:''});
        });
        await page.addInitScript({content:unified});
        await page.goto(origin);
        const charts = page.locator('#modulePageTabs图表');
        const notice = () => page.locator('#znx-dashboard-coverage [role="status"]').innerText();
        const state = id => page.locator('[data-znx-subject="' + id + '"]');
        const refresh = id => page.locator('[data-znx-refresh-subject="' + id + '"]');
        const radar = () => page.evaluate(() => {
            const options = chartOptions['znx-chart-radar'];
            const axes = options.radar.indicator.map(axis => axis.name);
            const first = options.series[0].data[0];
            return { axes, values:options.series[0].data, axisLabel:options.radar.axisName.formatter('行列式与矩阵'),
                tooltip:first ? options.tooltip.formatter(first) : '' };
        });
        await charts.click();
        await page.waitForFunction(() => !!window.chartOptions?.['znx-chart-radar']);
        const initial = await radar();
        const linearAxis = initial.axes.indexOf('行列式与矩阵');
        assert.ok(linearAxis >= 0 && initial.axes.includes('二次型'), 'linear axes survive missing data');
        assert.equal(initial.values[0].value[initial.axes.indexOf('函数极限')],0);
        assert.equal(initial.values[0].value[linearAxis],null);
        assert.match(initial.axisLabel,/\*/);
        assert.match(initial.tooltip,/函数极限：0\.0%/);
        assert.match(initial.tooltip,/行列式与矩阵：暂无数据/);
        assert.match(await state('calculus').innerText(),/已获取/);
        assert.match(await state('linear').innerText(),/待获取/);
        assert.match(await state('probability').innerText(),/待获取/);

        const originalCalc = payloads.calc;
        const cachedAt = await state('calculus').locator('small').innerText();
        const storedProgress = () => page.evaluate(() => sessionStorage.getItem('znx-exporter-session'));
        const initialCache = await storedProgress();
        const waitForFailedRefresh = () => page.waitForFunction(() =>
            document.querySelector('#znx-dashboard-coverage [role="status"]').textContent.includes('本次未收到'));
        payloads.calc = {};
        await refresh('calculus').click();
        await waitForFailedRefresh();
        assert.match(await state('calculus').innerText(),/缓存数据/, 'failed active refresh must identify the retained cache');
        assert.equal(await state('calculus').locator('small').innerText(),cachedAt);
        assert.ok((await notice()).includes(cachedAt));
        assert.match(await notice(),/仍显示.*缓存/);
        assert.equal(await storedProgress(),initialCache);
        for (const payload of [
            {profile:{username:account,examType},status:{topic_to_detailedProgress:payloads.la}},
            {profile:{username:'unexpected-account',examType},status:{topic_to_detailedProgress:originalCalc}}
        ]) {
            overrideProgress = payload;
            await refresh('calculus').click();
            await waitForFailedRefresh();
            assert.equal(await storedProgress(),initialCache,'a rejected candidate must not replace or update the snapshot');
            assert.match(await state('linear').innerText(),/待获取/);
        }
        overrideProgress = undefined;
        payloads.calc = originalCalc;
        await refresh('calculus').click();
        await page.waitForFunction(() => document.querySelector('#znx-dashboard-coverage [role="status"]').textContent.includes('高数数据已刷新'));
        assert.match(await state('calculus').innerText(),/已获取/);
        assert.equal(new URL(page.url()).search, '');

        await refresh('linear').click();
        await page.waitForURL('**/?subject=la');
        await page.waitForFunction(() => document.querySelector('#znx-dashboard-coverage [role="status"]')?.textContent.includes('线代数据已刷新'));
        assert.match(await state('linear').innerText(),/已获取/);
        assert.match(await state('calculus').innerText(),/已获取/, 'native same-tab switch merges subjects');
        const updated = await radar();
        assert.deepEqual(updated.axes,initial.axes);
        assert.equal(updated.values[0].value[linearAxis],40);
        assert.doesNotMatch(updated.axisLabel,/\*/);
        assert.equal(await page.evaluate(() => sessionStorage.getItem('znx-dashboard-subject-refresh')),null);

        await refresh('probability').click();
        await page.waitForURL('**/?subject=prob');
        await page.waitForFunction(() => document.querySelector('#znx-dashboard-coverage [role="status"]')?.textContent.includes('概率论数据已刷新'));
        const withProbability = await radar();
        const probabilityAxis = withProbability.axes.indexOf('概率论与数理统计');
        assert.equal(withProbability.axes.filter(name=>name==='概率论与数理统计').length,1);
        assert.equal(withProbability.values.find(item=>item.name==='概念掌握').value[probabilityAxis],30);
        assert.equal(withProbability.values.find(item=>item.name==='简单应用').value[probabilityAxis],60);

        await page.evaluate(() => { window.switchAccount = true; });
        await refresh('calculus').click();
        await page.waitForURL('**/?subject=calc&otherAccount=1');
        await page.waitForFunction(() => document.querySelector('#znx-dashboard-coverage [role="status"]')?.textContent.includes('本次未收到'));
        assert.match(await state('linear').innerText(),/待获取/, 'different account must not inherit prior subject data');
        assert.doesNotMatch(await notice(),/已刷新/);

        examType = 2;
        await page.goto(origin);
        await charts.click();
        await page.waitForFunction(() => !!window.chartOptions?.['znx-chart-radar']);
        assert.match(await state('probability').innerText(),/不在考纲/);
        assert.equal(await refresh('probability').count(),0);
        assert.ok(!(await radar()).axes.includes('概率论与数理统计'));

        await page.evaluate(() => sessionStorage.removeItem('znx-exporter-session'));
        delete payloads.calc;
        await page.goto(origin);
        await charts.click();
        assert.match(await state('linear').innerText(),/待获取/, 'coverage must open with completely empty data');
        assert.equal(await refresh('linear').isEnabled(),true);
        payloads.calc = originalCalc;
        await page.evaluate(() => fetch('/getUserProfileDiagramLast'));
        await page.waitForFunction(() => document.querySelector('[data-znx-subject="calculus"]').textContent.includes('已获取'));
        await page.waitForFunction(() => !!window.chartOptions?.['znx-chart-radar']);
        console.log('Dashboard subject coverage, stable radar/zero/null, native switch and refresh/account boundary OK');
    } finally {
        await page.close();
    }
}
(async()=>{
    const browser=await chromium.launch({ channel:process.env.CHROME_CHANNEL||'chrome',headless:true });
    try {
        await require('./training-interaction-regression.cjs').verifyTrainingInteractions(browser);
        await require('./scratchpad-regression.cjs').verifyScratchpad(browser, unified);
        await verifyBeautifySettings(browser);
        await verifyStartupAndChartRetry(browser);
        await verifyDashboardSubjectRefresh(browser);
        await verifyVersionBadge(browser);
        await verifyMigration(browser);
        await run(browser,'baseline');
        await run(browser,'unified');
        await verifySiblingFigures(browser);
        const todaySection = /^### 今天\n\n[\s\S]+?(?=^### 本周\n)/m;
        const restoredToday = outputs.unified.match(todaySection)?.[0];
        assert.ok(restoredToday?.split('\n').some(line=>line.startsWith('| ') && /\+\d+\.\d{2}/.test(line)),
            'today report section must contain a positive chapter delta');
        assert.equal(outputs.unified.replace(todaySection,''),outputs.baseline,'report differs outside the restored today section');
        console.log('Today chapter deltas restored in Markdown, remaining report identical');
    } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
