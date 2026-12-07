import { QUESTION_ACTION_LABELS, QUESTION_FOOTER_SELECTOR, isVisibleElement } from '../site/training.js';

export function setupJumbotronFeedbackObserver() {
    const footerSelector = QUESTION_FOOTER_SELECTOR;
    const markerSelector = '#FootcontentYes, #FootcontentNo, #FootcontentWrong';
    const actionLabels = QUESTION_ACTION_LABELS;
    let activeFooter = null;

    const findFooter = () => {
        const controls = document.querySelectorAll(`#root button, #root #FootcontentYes, #root #FootcontentNo, #root #FootcontentWrong`);
        for (const control of controls) {
            if (!control.matches(markerSelector) && !actionLabels.has(control.textContent.trim())) continue;
            if (!isVisibleElement(control)) continue;
            const footer = control.closest(footerSelector);
            if (footer) return footer;
        }
        return null;
    };

    const updateStatus = () => {
        const footer = document.documentElement.classList.contains('znx-doing-questions') ? findFooter() : null;
        if (activeFooter !== footer) {
            activeFooter?.removeAttribute('data-znx-result');
            activeFooter = footer;
        }
        if (!footer) return;

        const text = footer.innerText;
        const isWrong = /答案错误|再试一次|超时|做不出来|换个简单/.test(text) ||
            Array.from(footer.querySelectorAll('#FootcontentNo, #FootcontentWrong')).some(isVisibleElement);
        const isCorrect = text.includes('答案正确') || isVisibleElement(footer.querySelector('#FootcontentYes'));
        if (isWrong || isCorrect) footer.dataset.znxResult = isWrong ? 'wrong' : 'correct';
        else footer.removeAttribute('data-znx-result');
    };

    new MutationObserver(updateStatus).observe(document.body, { childList: true, subtree: true, characterData: true });
    updateStatus();
}
