export const INACTIVE_SCOPE_SELECTOR = '[aria-hidden="true"], [hidden], [inert]';

export const QUESTION_CARD_SELECTOR = '.jumbotron, div[class*="jumbotron"]';
export const QUESTION_STEM_SELECTOR = 'div[name="ProblemItemElement"], div[class*="ProblemItem"]';
export const QUESTION_FOOTER_SELECTOR = '._3U8rukG01KIWMj1lwvUwjq, ._3o6JR3i2OgvQiLQ1EHnFmQ, ._255o8TXkq5lm9O2fXXei4W';
export const QUESTION_STEPS = [
    { ids: new Set(['checkAnswerButton', 'submitButton']), labels: new Set(['提交答案']) },
    { ids: new Set(['continueButton', 'tryAgainButton', 'retryButton']), labels: new Set(['继续', '再试一次', '下一题', '下一步']) },
    { ids: new Set(['solutionButton']), labels: new Set(['查看题解', '显示答案', '想看答案']) }
];
export const QUESTION_ACTION_LABELS = new Set(QUESTION_STEPS.slice(0, 2).flatMap(step => [...step.labels]));

export const CHOICE_INPUT_SELECTOR = 'input[name="choice"][type="radio"], input[name="choice"][type="checkbox"]';

export function isVisibleElement(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;

    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

export function findQuestionInteractionContext() {
    const contextSelectors = [
        'div[name="ProblemItemElement"]',
        'div[class*="ProblemItem"]',
        '.jumbotron',
        'div[class*="jumbotron"]',
        'div[class*="_3WnwfR"]'
    ];

    const questionControlSelector = [
        'label[id^="choiceButton"]',
        'label[name="choiceButton"]',
        'input[name="choice"]',
        'input[type="radio"]',
        'input[type="checkbox"]',
        'input[type="text"]',
        'input[type="number"]',
        'textarea'
    ].join(', ');

    for (const selector of contextSelectors) {
        const contexts = Array.from(document.querySelectorAll(selector));
        const activeContext = contexts.find(context => {
            if (!isVisibleElement(context)) return false;
            return Array.from(context.querySelectorAll(questionControlSelector)).some(isVisibleElement);
        });
        if (activeContext) return activeContext;
    }

    return null;
}

export function isAvailableAction(button) {
    return !!button && !button.matches(':disabled, [aria-disabled="true"], .disabled') &&
        !button.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(button);
}

export function getUncoveredControlRect(control) {
    const rect = control?.getBoundingClientRect();
    if (!rect) return null;
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return hit && control.contains(hit) ? rect : null;
}

export function getActionLabel(button) {
    const labelIds = button.getAttribute('aria-labelledby')?.trim().split(/\s+/) || [];
    const referencedLabel = labelIds.map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
    return (referencedLabel || button.getAttribute('aria-label') || button.textContent.trim() ||
        (button.tagName === 'INPUT' ? button.value : '') || button.title || '').trim();
}

export function isHomeTrainingRoute() {
    return /^\/(?:module\/?)?$/.test(location.pathname);
}

export function findHomeTrainingAction() {
    if (!isHomeTrainingRoute()) return null;
    const tab = document.querySelector('#root #modulePageTabs训练[aria-selected="true"]');
    if (!isAvailableAction(tab)) return null;
    const entryLabel = /^(?:下一个突破口|(?:开始|进入|继续)(?:专项)?(?:训练|测试|刷题|做题))$/;
    const entries = Array.from(document.querySelectorAll('#root #bottomButton .MuiButtonGroup-root > button'))
        .filter(button => entryLabel.test(getActionLabel(button)) && isAvailableAction(button));
    return entries.length === 1 && getUncoveredControlRect(entries[0]) ? entries[0] : null;
}

export function markTrainingTaskSurfaces() {
    const shells = new Set();
    const reviewSurfaces = { shell: new Set(), card: new Set(), actions: new Set() };
    document.querySelectorAll('#root .ItuNqoKx0AHwZ4oyhli0G').forEach(card => {
        const content = card.querySelector('._3UKrdsn_MVrVP3ikIA3KeJ');
        const matches = !!content && /理解归纳在笔记里/.test(content.textContent);
        card.toggleAttribute('data-znx-training-recap-card', matches);
        const shell = card.closest('._1OqlLiE-C2ze43rNGNzdNy');
        if (matches && shell) shells.add(shell);
        if (!shell || !/再不复习就忘了\s*[！!]\s*综合测试/.test(content?.textContent || '')) return;
        const actions = shell.querySelector(':scope > ._1GH8uYjRPopnGvvZ8xKt-g');
        if (!Array.from(actions?.querySelectorAll('button') || []).some(button =>
            button.textContent.trim() === '元气满满')) return;
        reviewSurfaces.shell.add(shell);
        reviewSurfaces.card.add(card);
        reviewSurfaces.actions.add(actions);
    });
    for (const [surface, nodes] of Object.entries(reviewSurfaces)) {
        const attribute = 'data-znx-review-test-' + surface;
        document.querySelectorAll('[' + attribute + ']').forEach(el => {
            if (!nodes.has(el)) el.removeAttribute(attribute);
        });
        nodes.forEach(el => { if (!el.hasAttribute(attribute)) el.setAttribute(attribute, ''); });
    }
    document.querySelectorAll('[data-znx-training-recap-shell]').forEach(shell => {
        if (!shells.has(shell)) shell.removeAttribute('data-znx-training-recap-shell');
    });
    shells.forEach(shell => shell.setAttribute('data-znx-training-recap-shell', ''));
    document.querySelectorAll('.MuiDialog-paper[role="dialog"]').forEach(dialog => {
        const content = dialog.querySelector('.MuiDialogContent-root');
        const title = dialog.querySelector('.MuiDialogTitle-root');
        const badge = !!dialog.querySelector('#badgePageCloseIcon') && /成功攻克突破口/.test(content?.textContent || '');
        const notes = /学长建议[：:]如何[作做]笔记/.test(title?.textContent || '');
        dialog.toggleAttribute('data-znx-training-task-dialog', badge || notes);
    });
}

export function setupTrainingSurfaceObserver() {
    let frame = null;
    const observer = new MutationObserver(() => {
        if (frame !== null) return;
        frame = requestAnimationFrame(() => {
            frame = null;
            markTrainingTaskSurfaces();
        });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    markTrainingTaskSurfaces();
}

export function setupQuestionModeObserver(onModeChange) {
    const checkMode = () => {
        const isDoing = !!findQuestionInteractionContext();
        document.documentElement.classList.toggle('znx-doing-questions', isDoing);
        onModeChange?.(isDoing);
    };
    new MutationObserver(checkMode).observe(document.body, { childList: true, subtree: true });
    checkMode();
}
