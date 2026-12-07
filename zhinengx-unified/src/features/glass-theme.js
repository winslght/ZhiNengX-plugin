import { isDarkModeActive, observeDarkMode } from '../site/appearance.js';

export function generateBaseCSS() {
    const isDark = isDarkModeActive();
    const glassRgb = isDark ? '14, 14, 14' : '255, 255, 255';
    const tabText = isDark ? '#eee' : '#444';

    return `
        :root {
            --znx-glass-rgb: ${glassRgb};
            --znx-tab-text: ${tabText};
        }

        /* 全局透明化 */
        #root, #root > div, #root > div > div { background: transparent !important; }
        body { background-color: transparent !important; }

        /* A. 顶部导航栏 (opacity: 0.35, blur: 10px) */
        html body #root .MuiAppBar-root {
            background: rgba(${glassRgb}, ${isDark ? '0.5' : '0.35'}) !important;
            backdrop-filter: blur(10px) saturate(140%) !important;
            -webkit-backdrop-filter: blur(10px) saturate(140%) !important;
            border: none !important;
            box-shadow: 0 2px 16px rgba(0,0,0,0.08) !important;
        }
        html body #root .MuiAppBar-root .MuiButton-label,
        html body #root .MuiAppBar-root .MuiTab-wrapper,
        html body #root .MuiAppBar-root .MuiToolbar-root span,
        html body #root .MuiAppBar-root .MuiToolbar-root a span {
            color: var(--znx-tab-text) !important;
        }

        /* 进度条最高优先级保真防护 (防止对话框/成就卡片内的等级进度条被毛玻璃规则覆盖) */
        .MuiLinearProgress-root,
        .MuiLinearProgress-bar,
        div[class*="MuiLinearProgress"],
        div[class*="LinearProgress"],
        div[class*="linearProgress"],
        div[class*="progressbar"],
        div[class*="progressBar"],
        div[class*="ProgressBar"],
        div[role="progressbar"],
        div[aria-valuenow],
        div[style*="height: 16px"], div[style*="height:16px"],
        div[style*="height: 14px"], div[style*="height:14px"],
        div[style*="height: 12px"], div[style*="height:12px"],
        div[style*="height: 10px"], div[style*="height:10px"],
        div[style*="height: 8px"],  div[style*="height:8px"] {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
        }

        /* 训练成果与阶段过渡卡片：按脚本标记恢复原生填充和分层毛玻璃 */
        [data-znx-training-progress-root] {
            background: rgba(0, 0, 0, 0.12) !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
            overflow: hidden !important;
        }
        [data-znx-training-progress-fill] {
            background: var(--znx-training-progress-fill) !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
        }
        [data-znx-training-transition-card] {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            border-radius: 12px !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06) !important;
        }
        /* 成功内容与底部操作栏共用外层毛玻璃，避免叠加底色。 */
        [data-znx-training-success-row],
        [data-znx-training-success-actions],
        [data-znx-training-overview-surface] {
            background: transparent !important;
        }

        .MuiLinearProgress-bar,
        div[class*="MuiLinearProgress"] > div,
        div[class*="LinearProgress"] > div,
        div[class*="progressBar"] > div,
        div[class*="ProgressBar"] > div,
        div[role="progressbar"] > div,
        div[aria-valuenow] > div,
        div[style*="height: 16px"] > div, div[style*="height:16px"] > div,
        div[style*="height: 14px"] > div, div[style*="height:14px"] > div,
        div[style*="height: 12px"] > div, div[style*="height:12px"] > div {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
        }

        /* F. 做题界面顶部工具栏 (opacity: 0.85, blur: 15px) */
        div[class*="_3WnwfR"],
        div[class*="_3r5idY"] {
            background: rgba(${isDark ? '14, 14, 14' : '255, 255, 255'}, ${isDark ? '0.5' : '0.85'}) !important;
            backdrop-filter: blur(${isDark ? '10px' : '15px'}) !important;
            -webkit-backdrop-filter: blur(${isDark ? '10px' : '15px'}) !important;
            border: none !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
        }

        /* 做题状态下淡隐底部蓝色导航条 */
        html.znx-doing-questions #navigation-pills,
        html.znx-doing-questions #moduleHeader,
        html.znx-doing-questions .MuiTabs-root {
            opacity: 0 !important;
            pointer-events: none !important;
            transition: opacity 0.2s ease !important;
        }

        /* GPU 硬件加速 */
        html body #root .MuiAppBar-root,
        .MuiPaper-root:not(.MuiAppBar-root):not(.MuiDialog-paper),
        .jumbotron,
        div[class*="_3WnwfR"],
        div[class*="_3r5idY"] {
            transform: translateZ(0);
            will-change: backdrop-filter, transform;
        }

        /* B. 全站内容卡片 Surface 统一毛玻璃 Token (透光度 0.5, 高斯模糊 10px) */
        html.znx-doing-questions label[name="choiceButton"][style*="background-color: rgb(255, 255, 255)"]:has(> input[name="choice"]:not(:checked)),
        .jumbotron,
        div[class*="jumbotron"],
        .MuiPaper-root:not(.MuiAppBar-root):not(.MuiDialog-paper):not(.MuiPopover-paper),
        div[id*="weaknessDisplayContainer"],
        div[id*="DisplayContainer"],
        div[id*="displayContainer"],
        div[style*="background-color: white"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]),
        div[style*="background-color: rgb(255, 255, 255)"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]),
        div[style*="background-color: antiquewhite"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]),
        div[style*="background: antiquewhite"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]) {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 12px !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
        }

        /* 判题锁定后，普通选项保留与题干一致的毛玻璃叠加效果。 */
        html.znx-doing-questions label.disabled[name="choiceButton"][style*="background-color: rgb(255, 255, 255)"]:has(> input[name="choice"]:not(:checked)) {
            opacity: 1 !important;
        }

        #navigation-pills[data-znx-account-settings-glass] {
            background: rgba(${glassRgb}, 0.72) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 12px;
        }

        /* C. 复习提要与弹窗内卡片/标题块专属 0.3 通透度 Token */
        div[class*="_1WPKAzobBNGZO4ntJOK2Fy"],
        .MuiDialogContent-root h2[style*="background-color"],
        .MuiDialogContent-root div[style*="background-color"],
        div[style*="background-color: rgb(235, 235, 235)"],
        div[style*="background-color: #ebebeb"],
        h2[style*="background-color: rgb(235, 235, 235)"],
        h2[style*="background-color: #ebebeb"] {
            background: rgba(${glassRgb}, 0.3) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 8px !important;
            border: 1px solid rgba(255, 255, 255, 0.25) !important;
        }

        /* D. 弹窗/对话框 (opacity: 0.8, blur: 20px) */
        .MuiDialog-paper {
            background: rgba(${glassRgb}, 0.8) !important;
            backdrop-filter: blur(20px) !important;
            -webkit-backdrop-filter: blur(20px) !important;
        }
        .MuiDialog-paper[data-znx-finish-test-dialog] {
            background: rgba(${glassRgb}, 0.65) !important;
        }

        /* 本轮训练归纳卡与成果/笔记弹窗：让壁纸透过指定表面。 */
        #root [data-znx-training-recap-shell],
        #root [data-znx-review-test-shell] {
            background: transparent !important;
        }
        #root [data-znx-review-test-shell] {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            transform: none !important;
        }
        #root [data-znx-training-recap-card],
        #root [data-znx-review-test-card],
        #root [data-znx-review-test-actions] {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            border-radius: 12px !important;
        }
        .MuiDialog-paper[data-znx-training-task-dialog] {
            background: rgba(${glassRgb}, 0.65) !important;
            backdrop-filter: blur(20px) !important;
            -webkit-backdrop-filter: blur(20px) !important;
        }
        .MuiDialog-paper[data-znx-training-task-dialog] > .MuiDialogTitle-root,
        .MuiDialog-paper[data-znx-training-task-dialog] > .MuiDialogContent-root,
        .MuiDialog-paper[data-znx-training-task-dialog] > .MuiDialogActions-root {
            background: transparent !important;
        }

        /* E. 做题面板 Bootstrap (opacity: 0.5, blur: 10px) */
        .jumbotron {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 12px !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
        }


        /* 按钮与其他例外 */
        .MuiButtonBase-root, .btn { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .MuiTabs-indicator { background-color: #1a73e8 !important; }
        footer { background: transparent !important; }


        /* G. 做题底栏做对/做错毛玻璃 (opacity: 0.4, blur: 8px) */
        html.znx-doing-questions [data-znx-result="correct"] {
            background: rgba(34, 197, 94, 0.4) !important;
            backdrop-filter: blur(8px) saturate(140%) !important;
            -webkit-backdrop-filter: blur(8px) saturate(140%) !important;
            border-top: 1.5px solid rgba(34, 197, 94, 0.8) !important;
            box-shadow: 0 -4px 20px rgba(34, 197, 94, 0.25), inset 0 0 15px rgba(255, 255, 255, 0.3) !important;
            transition: background 0.2s ease !important;
        }
        html.znx-doing-questions [data-znx-result="wrong"] {
            background: rgba(239, 68, 68, 0.4) !important;
            backdrop-filter: blur(8px) saturate(140%) !important;
            -webkit-backdrop-filter: blur(8px) saturate(140%) !important;
            border-top: 1.5px solid rgba(239, 68, 68, 0.8) !important;
            box-shadow: 0 -4px 20px rgba(239, 68, 68, 0.25), inset 0 0 15px rgba(255, 255, 255, 0.3) !important;
            transition: background 0.2s ease !important;
        }
        html.znx-doing-questions [data-znx-result] div {
            background: transparent !important;
            box-shadow: none !important;
        }
    `;
}

export function mountGlassTheme() {
    const style = document.createElement('style');
    style.id = 'znx-glass-style';
    document.head.appendChild(style);
    const updateStyle = () => { style.textContent = generateBaseCSS(); };
    updateStyle();
    observeDarkMode(updateStyle);

    const processedClasses = new Set();
    const excludedClasses = new Set();
    let isProcessingScheduled = false;

    function processDynamicJssClasses() {
        isProcessingScheduled = false;
        const root = document.getElementById('root');
        if (!root) return;
        const appBar = document.querySelector('.MuiAppBar-root');

        const candidateDivs = root.querySelectorAll('div[class*="jss"]:not(.MuiPaper-root):not([data-znx-checked]), div[class^="_"]:not(.MuiPaper-root):not([data-znx-checked]), div[class*=" _"]:not(.MuiPaper-root):not([data-znx-checked])');

        const isDark = isDarkModeActive();
        const glassRgb = isDark ? '14, 14, 14' : '255, 255, 255';

        candidateDivs.forEach(el => {
            el.setAttribute('data-znx-checked', '1');
            if (el.closest('[id*="waifu"], [id*="live2d"], [id*="landlord"], [class*="waifu"], [class*="live2d"]')) return;
            if (el.closest('.jumbotron, div[class*="jumbotron"], div[class*="_3o6JR"]')) return;

            const targetClasses = Array.from(el.classList).filter(c => c.startsWith('jss') || c.startsWith('_'));
            if (targetClasses.length === 0) return;
            if (targetClasses.every(c => processedClasses.has(c) || excludedClasses.has(c))) return;

            // 严禁捕获并覆盖进度条及填充轨道的类名，防止弹窗或卡片内的等级进度条丢失
            if (
                el.closest('.MuiLinearProgress-root, div[class*="LinearProgress"], div[class*="progressbar"], div[role="progressbar"], div[aria-valuenow]') ||
                el.classList.contains('MuiLinearProgress-bar') ||
                el.classList.contains('MuiLinearProgress-root') ||
                (el.style.height && ['16px', '14px', '12px', '10px', '8px'].some(h => el.style.height.includes(h)))
            ) {
                targetClasses.forEach(c => excludedClasses.add(c));
                return;
            }

            if (appBar && el.contains(appBar)) {
                targetClasses.forEach(c => excludedClasses.add(c));
                return;
            }

            // 凡带有背景壁纸图片或尺寸接近全屏的大容器，绝对不加毛玻璃，防止挡屏遮遮壁纸
            if (
                getComputedStyle(el).backgroundImage.includes('url') ||
                (el.clientWidth > window.innerWidth * 0.85 && el.clientHeight > window.innerHeight * 0.85)
            ) {
                targetClasses.forEach(c => excludedClasses.add(c));
                return;
            }

            const bg = getComputedStyle(el).backgroundColor;
            if (bg === 'rgb(255, 255, 255)' || bg === 'rgb(250, 235, 215)' || bg === 'rgb(235, 235, 235)' || bg === '#fff' || bg === '#ebebeb' || bg === 'rgb(35, 38, 40)') {
                const targetClass = targetClasses.find(c => !processedClasses.has(c) && !excludedClasses.has(c));
                if (targetClass) {
                    processedClasses.add(targetClass);

                    const text = el.innerText || '';
                    const isHeaderBar = text.includes('反馈') || text.includes('退出') || text.includes('复习');
                    const bgVal = isHeaderBar ? `rgba(${glassRgb}, 0.35)` : `rgba(${glassRgb}, 0.5)`;
                    const blurVal = isHeaderBar ? 'blur(10px) saturate(140%)' : 'blur(10px)';
                    const borderRadius = isHeaderBar ? '0' : '12px';

                    const style = document.createElement('style');
                    style.className = 'znx-dynamic-glass';
                    style.innerHTML = `.${targetClass} { background: ${bgVal} !important; backdrop-filter: ${blurVal} !important; -webkit-backdrop-filter: ${blurVal} !important; border-radius: ${borderRadius} !important; border: 1px solid rgba(255, 255, 255, 0.3) !important; box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important; transform: translateZ(0); }`;
                    document.head.appendChild(style);
                }
            } else {
                targetClasses.forEach(c => excludedClasses.add(c));
            }
        });
    }

    function markTrainingOverviewSurfaces() {
        const attribute = 'data-znx-training-overview-surface';
        const surfaces = new Set();
        document.querySelectorAll('#root button').forEach(button => {
            const label = button.textContent.trim();
            const matchesContent = label === '返回主页'
                ? row => /^温故知新[！!]/.test(row.textContent.trim())
                : label === '开始训练' ? row => !!row.querySelector('#weaknessDisplayContainer') : null;
            if (!matchesContent) return;
            for (let actions = button.parentElement; actions && actions.id !== 'root'; actions = actions.parentElement) {
                if (getComputedStyle(actions).position !== 'fixed') continue;
                const row = Array.from(actions.parentElement.children).find(el =>
                    getComputedStyle(el).display === 'table-row' &&
                    matchesContent(el) &&
                    Array.from(el.children).some(child => getComputedStyle(child).display === 'table-cell')
                );
                if (row) {
                    surfaces.add(row);
                    surfaces.add(actions);
                }
                break;
            }
        });
        document.querySelectorAll(`[${attribute}]`).forEach(el => {
            if (!surfaces.has(el)) el.removeAttribute(attribute);
        });
        surfaces.forEach(el => el.setAttribute(attribute, '1'));
    }

    function restoreTrainingVisuals() {
        const textOf = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
        const trainingText = /训练成果|阶段|你已经初步掌握|有进步|成功！/;

        document.querySelectorAll('[data-znx-training-success-row]').forEach(row => {
            if (!/成功[！!]/.test(textOf(row)) || !/训练|知识点/.test(textOf(row)) || !row.querySelector('button')) {
                row.removeAttribute('data-znx-training-success-row');
            }
        });
        document.querySelectorAll('#root button').forEach(button => {
            for (let el = button.parentElement; el && el.id !== 'root'; el = el.parentElement) {
                if (getComputedStyle(el).display === 'table-row' &&
                    /成功[！!]/.test(textOf(el)) && /训练|知识点/.test(textOf(el)) &&
                    Array.from(el.children).some(child => getComputedStyle(child).display === 'table-cell')) {
                    el.setAttribute('data-znx-training-success-row', '1');
                    break;
                }
            }
        });

        document.querySelectorAll('[data-znx-training-success-actions]').forEach(el => {
            const labels = Array.from(el.querySelectorAll('button'), button => textOf(button));
            if (!labels.includes('休息一下') || !labels.includes('继续') ||
                !el.parentElement?.querySelector('[data-znx-training-success-row]')) {
                el.removeAttribute('data-znx-training-success-actions');
            }
        });
        document.querySelectorAll('#root button').forEach(button => {
            if (textOf(button) !== '休息一下') return;
            for (let el = button.parentElement; el && el.id !== 'root'; el = el.parentElement) {
                if (getComputedStyle(el).position === 'fixed' &&
                    el.parentElement?.querySelector('[data-znx-training-success-row]') &&
                    Array.from(el.querySelectorAll('button')).some(other => textOf(other) === '继续')) {
                    el.setAttribute('data-znx-training-success-actions', '1');
                    break;
                }
            }
        });

        const cards = Array.from(document.querySelectorAll('div')).filter(el =>
            el.clientHeight >= 60 && el.clientHeight <= 300 && trainingText.test(textOf(el)) && el.querySelector('button')
        );

        cards.forEach(card => {
            card.setAttribute('data-znx-training-transition-card', '1');
            card.querySelectorAll('div').forEach(el => {
                const style = getComputedStyle(el);
                const parent = el.parentElement;
                if (!parent) return;

                const isProgressRoot = el.children.length === 1 &&
                    el.clientWidth > 0 && el.clientHeight > 0 &&
                    el.clientWidth >= el.firstElementChild.clientWidth &&
                    el.clientHeight <= 24 &&
                    style.overflow === 'hidden';
                const isProgressFill = parent.clientHeight > 0 &&
                    parent.clientHeight <= 24 &&
                    el.clientHeight >= parent.clientHeight * 0.7 &&
                    el.clientWidth <= parent.clientWidth &&
                    (el.getAttribute('style') || '').includes('%');

                if (isProgressRoot) el.setAttribute('data-znx-training-progress-root', '1');
                if (isProgressFill && !el.hasAttribute('data-znx-training-progress-fill')) {
                    const background = style.backgroundImage !== 'none' ? style.backgroundImage : style.backgroundColor;
                    el.style.setProperty('--znx-training-progress-fill', background);
                    el.setAttribute('data-znx-training-progress-fill', '1');
                }
            });
        });
    }


    function markFinishTestDialog() {
        document.querySelectorAll('.MuiDialog-paper[role="dialog"]').forEach(dialog => {
            const title = dialog.querySelector('.MuiDialogTitle-root h2');
            const message = dialog.querySelector('.MuiDialogContent-root');
            dialog.toggleAttribute('data-znx-finish-test-dialog',
                title?.textContent.trim() === '完成测试' &&
                message?.textContent.trim() === '请先完成测试，不要切换专题');
        });
    }

    function markAccountSettingsSurface() {
        const panel = document.querySelector('#root #navigation-pills');
        const isSettingsPanel = /^\/accountsetting\/?$/.test(location.pathname) &&
            !!panel?.querySelector('[role="tablist"]') &&
            !!panel?.querySelector('.react-swipeable-view-container');
        panel?.toggleAttribute('data-znx-account-settings-glass', isSettingsPanel);
    }

    function scheduleProcessing() {
        if (isProcessingScheduled) return;
        isProcessingScheduled = true;
        const task = () => {
            processDynamicJssClasses();
            restoreTrainingVisuals();
            markTrainingOverviewSurfaces();
            markFinishTestDialog();
            markAccountSettingsSurface();
        };
        if (window.requestIdleCallback) {
            window.requestIdleCallback(task, { timeout: 150 });
        } else {
            requestAnimationFrame(task);
        }
    }

    const observer = new MutationObserver(scheduleProcessing);
    observer.observe(document.body, { childList: true, subtree: true });
    scheduleProcessing();
}
