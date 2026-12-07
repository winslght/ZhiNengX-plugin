import { isDarkModeActive } from '../site/appearance.js';
import { getQuestionToolCapsuleStyle } from '../site/question-tools.js';
import { copyText } from '../shared/clipboard.js';

const SOLUTION_COPY_STYLES = `
    [data-znx-copy-solution-control] {
        position: relative;
        display: inline-block;
        vertical-align: middle;
        margin-inline-end: 8px;
    }
    button[data-znx-copy-solution].btn-primary {
        background-color: #E58068 !important;
        border-color: #E58068 !important;
    }
    button[data-znx-copy-solution].btn-primary:hover,
    button[data-znx-copy-solution].btn-primary:focus-visible,
    button[data-znx-copy-solution].btn-primary:active {
        background-color: #D86B52 !important;
        border-color: #D86B52 !important;
    }
    .znx-copy-solution-tooltip {
        position: absolute;
        inset-block-end: calc(100% + 14px);
        inset-inline-start: 50%;
        transform: translateX(-50%) scale(0.75, 0.5625);
        transform-origin: center bottom;
        width: max-content;
        max-width: min(200px, 70vw);
        padding: 10px 15px;
        border-radius: 4px;
        background-color: #fff;
        color: #555;
        box-shadow: 0 8px 10px 1px rgba(0, 0, 0, 0.14), 0 3px 14px 2px rgba(0, 0, 0, 0.12), 0 5px 5px -3px rgba(0, 0, 0, 0.2);
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        font-size: 15px;
        font-weight: 500;
        line-height: 1.4;
        text-align: center;
        white-space: normal;
        opacity: 0;
        visibility: hidden;
        transition: opacity 200ms cubic-bezier(0.4, 0, 0.2, 1),
            transform 133ms cubic-bezier(0.4, 0, 0.2, 1),
            visibility 0s linear 200ms;
        pointer-events: none;
        z-index: 2;
    }
    button[data-znx-copy-solution]:hover + .znx-copy-solution-tooltip,
    button[data-znx-copy-solution]:focus-visible + .znx-copy-solution-tooltip {
        transform: translateX(-50%) scale(1);
        opacity: 1;
        visibility: visible;
        transition-delay: 0s;
    }
    @media (prefers-reduced-motion: reduce) {
        .znx-copy-solution-tooltip {
            transition: none;
        }
    }
`;

export function createProblemCopy() {
    if (!document.getElementById('znx-problem-copy-style')) {
        const style = document.createElement('style');
        style.id = 'znx-problem-copy-style';
        style.textContent = SOLUTION_COPY_STYLES;
        document.head.appendChild(style);
    }

    const BUTTON_ID = 'znx-copy-problem-btn';
    const OPTION_CONTENT_SELECTOR = '._1k3mGSmTcEeUJoNkx42TGU';
    const STEM_CONTENT_SELECTOR = '._2oaHGiIP00g_4hrsNR2dgf';
    const PROBLEM_FIGURE_SELECTOR = 'img._3EMvmkiprk0UoW2U8dG3fS';
    const SOLUTION_FIGURE_SELECTOR = 'img._3LMsr70yfivIOpoSftZdZM, img._1XNy9q34kL_KYN7_z2MPmp';

    const showToast = (message, isError = false) => {
        let toast = document.getElementById('znx-copy-toast');
        if (toast) toast.remove();

        const isDark = isDarkModeActive();
        toast = document.createElement('div');
        toast.id = 'znx-copy-toast';

        // 浅色模式材质：与“📋 复制题目”按钮一致的透亮晶莹毛玻璃；深色模式材质：保存暗高斯毛玻璃与天蓝荧光
        const toastBg = isError
            ? (isDark ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.88) 0%, rgba(185, 28, 28, 0.78) 100%)' : 'linear-gradient(135deg, rgba(254, 226, 226, 0.95) 0%, rgba(252, 165, 165, 0.85) 100%)')
            : (isDark ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.72) 100%)' : 'linear-gradient(135deg, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.35) 100%)');

        const toastBorder = isError
            ? (isDark ? 'rgba(252, 165, 165, 0.45)' : 'rgba(239, 68, 68, 0.4)')
            : (isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 255, 255, 0.6)');

        const toastColor = isError
            ? (isDark ? '#ffffff' : '#991b1b')
            : (isDark ? '#38bdf8' : '#1e293b');

        const toastShadow = isDark
            ? '0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25)'
            : '0 10px 30px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.8)';

        toast.style.cssText = `
            position: fixed;
            top: 28px;
            left: 50%;
            transform: translateX(-50%) translateY(-10px) scale(0.95);
            opacity: 0;
            z-index: 999999;
            background: ${toastBg};
            backdrop-filter: blur(16px) saturate(200%);
            -webkit-backdrop-filter: blur(16px) saturate(200%);
            border: 1px solid ${toastBorder};
            border-radius: 20px;
            padding: 9px 22px;
            font-size: 13px;
            font-weight: 700;
            color: ${toastColor};
            box-shadow: ${toastShadow};
            transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 8px;
            letter-spacing: 0.3px;
        `;
        toast.innerHTML = message;
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(-50%) translateY(0) scale(1)';
        });

        setTimeout(() => {
            if (toast && toast.parentNode) {
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(-50%) translateY(-12px) scale(0.95)';
                setTimeout(() => toast.remove(), 350);
            }
        }, 2000);
    };

    const copyToClipboard = async (text, subject = '题目与 LaTeX 公式') => {
        if (!text || !text.trim()) {
            showToast('⚠️ 未能提取到有效题目内容', true);
            return;
        }
        if (await copyText(text, subject)) showToast(`${subject}已成功复制到剪贴板`);
    };

    const replaceMathJaxScripts = (clone) => {
        const mathjaxScripts = Array.from(clone.querySelectorAll('script[type^="math/"], script[type^="Math/"]'));
        mathjaxScripts.forEach(script => {
            const rawFormula = (script.textContent || script.innerText || '').trim();
            const scriptType = (script.getAttribute('type') || '').toLowerCase();
            const scriptId = script.id || '';
            const frame = scriptId ? (clone.querySelector(`#${CSS.escape(scriptId + '-Frame')}`) ||
                Array.from(clone.querySelectorAll('[id]')).find(element => element.id.startsWith(`${scriptId}-Frame`))) : null;
            const prev = script.previousElementSibling;
            if (!/^math\/tex(?:\s*;|\s*$)/.test(scriptType)) {
                const rendered = frame || prev;
                if (rawFormula && !rendered?.matches('[data-mathml], math') &&
                    !rendered?.querySelector('[data-mathml], math')) {
                    throw new Error('非 TeX 公式尚未渲染');
                }
                script.remove();
                return;
            }
            if (rawFormula) {
                const displaySelector = '.MathJax_Display, .MathJax_SVG_Display';
                const isBlock = scriptType.includes('mode=display') || !!script.closest(displaySelector) ||
                    !!frame?.closest(displaySelector) || !!prev?.matches(displaySelector);
                const mathMd = isBlock ? `\n$$\n${rawFormula}\n$$\n` : ` $${rawFormula}$ `;
                if (frame && !frame.contains(script)) frame.remove();
                if (prev?.matches('.MathJax_Preview, .MathJax_SVG, .MathJax, .MathJax_SVG_Display, .MathJax_Display')) prev.remove();
                script.replaceWith(document.createTextNode(mathMd));
            } else {
                script.remove();
            }
        });
    };

    const normalizeExtractedText = (text) => text
        .replace(/[ \t]+/g, ' ')
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .join('\n');

    const readMathJaxTex = () => {
        const sources = new Map();
        try {
            for (const jax of window.MathJax?.Hub?.getAllJax?.() || []) {
                if (jax?.inputJax !== 'TeX' || !jax.inputID) continue;
                const tex = jax.originalText?.trim();
                if (tex) sources.set(jax.inputID + '-Frame', tex);
            }
        } catch {
            // MathJax may not be ready. The rendered MathML remains available.
        }
        return sources;
    };

    const withSiblingFigures = (content, figureSelector) => {
        const group = document.createElement('div');
        const siblings = content.parentElement ? Array.from(content.parentElement.children) : [content];
        siblings.forEach(node => {
            if (node === content || (node.matches(figureSelector) && node.getAttribute('src')?.trim())) {
                group.appendChild(node.cloneNode(true));
            }
        });
        return group;
    };

    const getTrainingOptionContent = (label) => {
        const content = label.querySelector(OPTION_CONTENT_SELECTOR);
        if (!content) throw new Error('未找到选项正文');
        // 站点在正文旁渲染可选配图，无 src 的并列 img 是正常占位。
        return withSiblingFigures(content, PROBLEM_FIGURE_SELECTOR);
    };

    const extractPureProblemMarkdown = (problemContainerEl) => {
        console.log('[ZhiNengX Copy] 🚀 开始正向靶向提取题目，目标容器:', problemContainerEl);
        if (!problemContainerEl) {
            console.warn('[ZhiNengX Copy] ⚠️ 未传入有效题目容器 DOM 节点！');
            return '';
        }

        // 题干正文与配图并列，只组合正向识别的题图，不收集收藏等控件。
        const stemEl = problemContainerEl.querySelector(STEM_CONTENT_SELECTOR) ||
                       problemContainerEl.querySelector('div[name="ProblemItemElement"]') ||
                       problemContainerEl.querySelector('div[class*="_3saCwwTEZwjVS61OHwIkcP"]') ||
                       problemContainerEl.querySelector('div[class*="ProblemItem"]');

        const trainingOptions = { training: true, mathJaxTex: readMathJaxTex() };
        const stemContent = stemEl?.matches(STEM_CONTENT_SELECTOR)
            ? withSiblingFigures(stemEl, PROBLEM_FIGURE_SELECTOR) : stemEl || problemContainerEl;
        const stemText = extractContentMarkdown(stemContent, trainingOptions);

        // 2. 正向靶向定位【选择题选项 DOM】按物理 Y 轴位置升序排列
        const choiceLetters = ['A', 'B', 'C', 'D', 'E'];
        let optionEls = Array.from(problemContainerEl.querySelectorAll('label[id^="choiceButton"], label[name="choiceButton"], label[class*="choiceButton"], div[class*="choice"] label'));
        if (optionEls.length === 0) {
            optionEls = Array.from(problemContainerEl.querySelectorAll('label')).filter(l => l.querySelector('input[type="radio"], input[type="checkbox"], input[name="choice"]'));
        }

        // 正向过滤掉纯功能性辅助标签（如“我没有思路”或“显示有问题”）
        optionEls = optionEls.filter(label => {
            const txt = (label.textContent || '').trim();
            return !txt.includes('我没有思路') && !txt.includes('显示有问题');
        });

        // 按纵向物理位置升序排列
        optionEls.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

        const optionTexts = optionEls.map((label, idx) => {
            const letter = choiceLetters[idx] || '';
            let txt = extractContentMarkdown(getTrainingOptionContent(label), trainingOptions);
            if (letter && !txt.startsWith(`${letter}.`) && !txt.startsWith(`${letter} `)) {
                txt = `${letter}. ${txt}`;
            }
            return txt;
        }).filter(Boolean);

        // 3. 正向组装 Markdown (彻底零正则黑名单剔除)
        const parts = [];
        if (stemText) parts.push(stemText);
        if (optionTexts.length > 0) parts.push(optionTexts.join('\n'));

        const cleanedText = parts.join('\n\n').trim();

        console.log(`[ZhiNengX Copy] ✅ 正向靶向提纯题目完成，字符数: ${cleanedText.length}`);
        console.log('[ZhiNengX Copy] 📄 最终纯净 Markdown:\n' + cleanedText);

        return cleanedText;
    };

    const mathmlToLatex = (node) => {
        if (!node) throw new Error('公式结构不完整');
        if (node.nodeType === Node.TEXT_NODE) return node.textContent;
        const content = renderMathmlNode(node);
        const color = node.getAttribute('mathcolor')?.trim().toLowerCase();
        if (content && /^(?:black|blue|cyan|green|magenta|red|white|yellow)$/.test(color ?? '')) {
            return `\\textcolor{${color}}{${content}}`;
        }
        return content;
    };

    const renderMathmlNode = (node) => {
        const children = Array.from(node.children);
        const parts = () => children.map(mathmlToLatex).join('');
        const symbols = { '{': '\\{', '}': '\\}', '%': '\\%', '&': '\\&', '#': '\\#', '$': '\\$', '_': '\\_', '\\': '\\backslash ', '−': '-', '×': '\\times ', '÷': '\\div ', '≤': '\\leq ', '≥': '\\geq ', '≠': '\\neq ', '∞': '\\infty ', '∑': '\\sum ', '∏': '\\prod ', '∫': '\\int ', '∂': '\\partial ', '∈': '\\in ', '→': '\\to ', 'α': '\\alpha ', 'β': '\\beta ', 'θ': '\\theta ', 'π': '\\pi ', 'λ': '\\lambda ' };
        const operators = { '⋅': '\\cdot ', '∣': '\\vert ', '′': '\\prime ', '″': '\\prime\\prime ' };
        const identifier = node.textContent.trim();
        if ((node.localName === 'mi' || node.localName === 'mo') &&
            /^(?:ln|log|exp|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|lim|liminf|limsup|min|max|inf|sup)$/.test(identifier)) {
            return `\\${identifier} `;
        }
        switch (node.localName) {
            case 'mi': case 'mn': case 'mo':
                return Array.from(node.textContent).map(char => operators[char] || symbols[char] || char).join('');
            case 'mtext':
                return `\\text{${node.textContent.replace(/[\\{}%$&#_]/g, char => `\\${char}`)}}`;
            case 'mspace': return ' ';
            case 'mfrac': return `\\frac{${mathmlToLatex(children[0])}}{${mathmlToLatex(children[1])}}`;
            case 'msup': return `{${mathmlToLatex(children[0])}}^{${mathmlToLatex(children[1])}}`;
            case 'msub': return `{${mathmlToLatex(children[0])}}_{${mathmlToLatex(children[1])}}`;
            case 'msubsup': return `{${mathmlToLatex(children[0])}}_{${mathmlToLatex(children[1])}}^{${mathmlToLatex(children[2])}}`;
            case 'mover': return `\\overset{${mathmlToLatex(children[1])}}{${mathmlToLatex(children[0])}}`;
            case 'munder': {
                const base = mathmlToLatex(children[0]);
                const below = mathmlToLatex(children[1]);
                return /^\\(?:lim|liminf|limsup|min|max|inf|sup|sum|prod) *$/.test(base)
                    ? `${base.trimEnd()}\\limits_{${below}}`
                    : `\\underset{${below}}{${base}}`;
            }
            case 'munderover': return `\\overset{${mathmlToLatex(children[2])}}{\\underset{${mathmlToLatex(children[1])}}{${mathmlToLatex(children[0])}}}`;
            case 'msqrt': return `\\sqrt{${parts()}}`;
            case 'mroot': return `\\sqrt[${mathmlToLatex(children[1])}]{${mathmlToLatex(children[0])}}`;
            case 'semantics': return mathmlToLatex(children[0]);
            case 'mfenced': {
                const separators = Array.from((node.getAttribute('separators') ?? ',').replace(/\s/g, ''));
                const fence = value => Array.from(value).map(char => symbols[char] || char).join('');
                return fence(node.getAttribute('open') ?? '(') + children.map((child, index) =>
                    (index && separators.length ? fence(separators[Math.min(index - 1, separators.length - 1)]) : '') + mathmlToLatex(child)
                ).join('') + fence(node.getAttribute('close') ?? ')');
            }
            case 'mtable': {
                const rows = children.filter(child => child.localName === 'mtr');
                const columns = Math.max(1, ...rows.map(row => row.children.length));
                return `\\begin{array}{${'c'.repeat(columns)}}${rows.map(row => Array.from(row.children).map(mathmlToLatex).join(' & ')).join(' \\\\ ')}\\end{array}`;
            }
            case 'math': case 'mrow': case 'mstyle': case 'mpadded': case 'mtd': case 'mtr':
                return parts();
            default: throw new Error(`暂不支持的公式结构：${node.localName}`);
        }
    };

    const extractContentMarkdown = (node, { training = false, mathJaxTex } = {}) => {
        const clone = node.cloneNode(true);
        replaceMathJaxScripts(clone);
        clone.querySelectorAll('.katex, mjx-container, .MathJax_SVG[data-mathml], .MathJax[data-mathml], math').forEach(math => {
            if (!clone.contains(math)) return;
            const annotation = math.querySelector('annotation[encoding="application/x-tex"]');
            const source = annotation?.textContent.trim() || mathJaxTex?.get(math.id);
            let mathml = math.matches('math') ? math : math.querySelector('math');
            const serialized = math.getAttribute('data-mathml');
            if (!source && !mathml && serialized) {
                const root = new DOMParser().parseFromString(serialized, 'application/xml').documentElement;
                if (root.localName === 'math') mathml = root;
            }
            let latex = source || (mathml && mathmlToLatex(mathml).trim());
            if (!latex && training && math.matches('.katex')) {
                const plain = math.querySelector('.katex-mathml');
                if (plain && !plain.childElementCount) latex = plain.textContent.trim();
            }
            if (!latex && !mathml) throw new Error('未找到公式源码');
            // MathJax SVG 外壳识别参考玄鸟墨色的解析提取脚本（MIT）。
            const display = math.closest('.katex-display, mjx-container[display="true"], .MathJax_SVG_Display, .MathJax_Display');
            const visual = math.closest('.MathJax_SVG, .MathJax') || math.closest('.MJX_Assistive_MathML');
            const isBlock = !!display || mathml?.getAttribute('display') === 'block';
            const markdown = latex ? (isBlock ? `\n$$\n${latex}\n$$\n` : ` $${latex}$ `) : '';
            (display || visual || math).replaceWith(document.createTextNode(markdown));
        });
        clone.querySelectorAll('img').forEach(image => {
            const source = image.getAttribute('src')?.trim();
            if (!source) throw new Error('题图尚未加载，请稍后重试');
            const url = new URL(source, document.baseURI);
            if (!['https:', 'http:', 'data:'].includes(url.protocol) || (url.protocol === 'data:' && !url.href.startsWith('data:image/'))) {
                throw new Error('题图链接暂不支持导出');
            }
            const alt = (image.getAttribute('alt') || '题图').replace(/[\[\]\\\r\n]/g, ' ');
            image.replaceWith(document.createTextNode(`\n![${alt}](${url.href.replace(/\(/g, '%28').replace(/\)/g, '%29')})\n`));
        });
        clone.querySelectorAll('br').forEach(br => br.replaceWith(document.createTextNode('\n')));
        clone.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6, tr').forEach(block => {
            block.prepend(document.createTextNode('\n'));
            block.append(document.createTextNode('\n'));
        });
        clone.querySelectorAll('.MathJax_SVG, .MathJax_Preview, .MathJax, .MathJax_Display, .MJX_Assistive_MathML, script, style, button, .znx-ignored, #znx-problem-tools-bar').forEach(el => el.remove());

        const rawText = clone.innerText || clone.textContent || '';

        // 块公式单独成段，正文清理不触碰块内的 TeX。
        return rawText.split(/(^[ \t]*\$\$[ \t]*\r?\n[\s\S]*?^[ \t]*\$\$[ \t]*(?=\r?\n|$))/gm)
            .map((part, index) => index % 2 ? part.trim() : normalizeExtractedText(part))
            .filter(Boolean)
            .join('\n\n');
    };

    const getOriginalProblemDialogs = () => {
        const dialogs = new Set();
        document.querySelectorAll('h2, h3, .MuiDialogTitle-root').forEach(title => {
            const titleText = title.textContent.trim();
            if (titleText !== '查看原题' && titleText !== '题目解析') return;
            const dialog = title.closest('[role="dialog"], .MuiDialog-paper');
            if (dialog && !title.closest('.MuiDialogContent-root') && dialog.getClientRects().length &&
                !dialog.closest('[aria-hidden="true"]') && getComputedStyle(dialog).visibility === 'visible') dialogs.add(dialog);
        });
        return Array.from(dialogs);
    };

    let nextSolutionTooltipId = 0;
    const updateSolutionCopyButtons = () => {
        const dialogs = getOriginalProblemDialogs();
        document.querySelectorAll('[data-znx-copy-solution-control]').forEach(control => {
            if (!dialogs.includes(control.closest('[role="dialog"], .MuiDialog-paper'))) control.remove();
        });
        dialogs.forEach(dialog => {
            if (dialog.querySelector('[data-znx-copy-solution]')) return;
            const actions = dialog.querySelector('.MuiDialogActions-root');
            const close = actions?.querySelector('button#closeSolutionModalButton');
            const host = actions || dialog.querySelector('.MuiDialogContent-root');
            if (!host) return;
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.znxCopySolution = '';
            button.textContent = '复制题目及解析';
            button.className = 'btn btn-primary';
            const tooltip = document.createElement('span');
            tooltip.id = `znx-copy-solution-tooltip-${++nextSolutionTooltipId}`;
            tooltip.className = 'znx-copy-solution-tooltip';
            tooltip.setAttribute('role', 'tooltip');
            tooltip.textContent = '复制到剪贴板，请粘贴到支持 Markdown 和 LaTeX 的笔记应用。';
            button.setAttribute('aria-describedby', tooltip.id);
            button.onclick = event => {
                event.preventDefault();
                event.stopPropagation();
                if (!getOriginalProblemDialogs().includes(dialog)) return;
                const question = dialog.querySelector('.MuiExpansionPanelDetails-root, .MuiAccordionDetails-root');
                const solution = dialog.querySelector('#solution');
                const questionPanel = question?.closest('.MuiExpansionPanel-root, .MuiAccordion-root');
                const questionToggle = questionPanel?.querySelector('.MuiExpansionPanelSummary-root, .MuiAccordionSummary-root');
                if (questionToggle?.getAttribute('aria-expanded') === 'false') {
                    showToast('请先展开「查看原题」，等待公式显示后再复制', true);
                    return;
                }
                if (!question || !solution) {
                    showToast('未找到完整题目和解析，请先展开原题与题解', true);
                    return;
                }
                try {
                    const questionText = extractContentMarkdown(question);
                    const solutionText = extractContentMarkdown(withSiblingFigures(solution, SOLUTION_FIGURE_SELECTOR));
                    if (!questionText || !solutionText) {
                        showToast('题目或解析内容为空，请等待加载完成', true);
                        return;
                    }
                    copyToClipboard(`## 题目\n\n${questionText}\n\n## 解析\n\n${solutionText}`, '题目及解析');
                } catch (error) {
                    showToast('题目和解析提取失败，请检查公式或题图是否完整', true);
                }
            };
            const control = document.createElement('span');
            control.dataset.znxCopySolutionControl = '';
            control.append(button, tooltip);
            if (close) close.before(control);
            else host.appendChild(control);
        });
    };

    function createCopyButton(problemCard) {
        const copyBtn = document.createElement('button');
        copyBtn.id = BUTTON_ID;
        copyBtn.type = 'button';
        copyBtn.title = '一键纯净提取当前题目与 LaTeX 公式';
        copyBtn.innerHTML = '📋 复制题目';
        copyBtn.style.cssText = getQuestionToolCapsuleStyle() + 'gap: 5px !important; align-items: center !important; height: 32px !important;';

        copyBtn.onmouseover = () => {
            const dark = isDarkModeActive();
            copyBtn.style.setProperty('transform', 'translateY(-1px)', 'important');
            copyBtn.style.setProperty('border-color', dark ? 'rgba(56, 189, 248, 0.8)' : 'rgba(56, 189, 248, 0.6)', 'important');
        };
        copyBtn.onmouseout = () => {
            copyBtn.style.setProperty('transform', 'none', 'important');
            copyBtn.style.setProperty('border-color', isDarkModeActive() ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 255, 255, 0.75)', 'important');
        };

        copyBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('[ZhiNengX Copy] 🖱️ 用户点击了 📋 复制题目 按钮');
            const currentCard = document.querySelector('div[name="ProblemItemElement"]') ||
                                document.querySelector('div[class*="_3saCwwTEZwjVS61OHwIkcP"]') ||
                                copyBtn.closest('.jumbotron') ||
                                copyBtn.closest('div[class*="jumbotron"]') ||
                                copyBtn.closest('div[class*="_3WnwfR"]') ||
                                document.querySelector('.jumbotron') ||
                                problemCard;
            try {
                const pureText = extractPureProblemMarkdown(currentCard);
                if (pureText) copyToClipboard(pureText);
                else showToast('未提取到题目内容', true);
            } catch (error) {
                showToast('题目提取失败，请检查公式或题图是否完整', true);
            }
        };
        return copyBtn;
    }

    return { createCopyButton, updateSolutionCopyButtons };
}
