import {
    CHOICE_INPUT_SELECTOR, INACTIVE_SCOPE_SELECTOR, QUESTION_CARD_SELECTOR,
    QUESTION_FOOTER_SELECTOR, QUESTION_STEM_SELECTOR, QUESTION_STEPS,
    findHomeTrainingAction, findQuestionInteractionContext, getActionLabel,
    getUncoveredControlRect, isAvailableAction, isVisibleElement,
} from '../site/training.js';

const TRAINING_START_SELECTOR = '#root button._3PKnc6pEGu7N8s8HYfTF2G';
const TRAINING_CONTINUE_SELECTOR = '#root ._1OqlLiE-C2ze43rNGNzdNy button';
const REVIEW_TEST_ACTIONS_SELECTOR = '#root [data-znx-review-test-actions]';
const DIALOG_SELECTOR = 'dialog[open], [role="dialog"], [role="alertdialog"], .MuiDialog-root, .modal-dialog';

const DIALOG_BUTTON_SELECTOR = 'button, [role="button"], input[type="button"], input[type="submit"]';
const DIALOG_HEADER_SELECTOR = '.MuiDialogTitle-root, .modal-header, header';
const DIALOG_FOOTER_SELECTOR = '.MuiDialogActions-root, .modal-footer, footer';
const SITE_CLOSE_ICON = 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'
    .replace(/\s/g, '');
const LEGACY_DIALOG_CLOSE_SELECTOR = 'button#closeBasicKnowledgeModal, button#badgePageCloseIcon';

function getOpenDialogs() {
    return Array.from(document.querySelectorAll(DIALOG_SELECTOR)).filter(dialog =>
        !dialog.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(dialog));
}

function getForegroundDialog(dialogs) {
    const candidates = dialogs.filter(dialog => !dialogs.some(other => other !== dialog && dialog.contains(other)));
    return candidates.length === 1 ? candidates[0] : null;
}

function hasCloseLabel(label) {
    return /^(?:关闭(?:弹窗|对话框|题解)?|close(?: dialog| modal)?)$/i.test(label);
}

function hasDecisionLabel(label) {
    return /^(?:确认|确定|取消|删除|放弃|保存|提交|退出|结束|显示答案|(?:confirm|cancel|delete|discard|save|submit)\b|(?:是的|点错了|否|yes|no)$)/i.test(label);
}

function isHeaderCloseIcon(button, dialog, label) {
    if (label && !hasCloseLabel(label) && !/^[×✕✖]$/.test(label)) return false;
    const header = button.closest(DIALOG_HEADER_SELECTOR);
    if (!header || !dialog.contains(header)) return false;
    const hasCloseIcon = /^[×✕✖]$/.test(label) ||
        Array.from(button.querySelectorAll('svg[viewBox="0 0 24 24"] path[d]')).some(path =>
            path.getAttribute('d').replace(/\s/g, '') === SITE_CLOSE_ICON);
    if (!hasCloseIcon) return false;
    const panel = dialog.getBoundingClientRect();
    const bounds = header.getBoundingClientRect();
    const titleInset = Math.max(24, Math.min(72, panel.height / 3));
    if (bounds.top < panel.top - 8 || bounds.top > panel.top + titleInset) return false;
    if (getComputedStyle(button).cssFloat === 'right') return true;
    const iconBounds = button.getBoundingClientRect();
    return iconBounds.left + iconBounds.width / 2 >= bounds.left + bounds.width * 0.7 &&
        iconBounds.right <= bounds.right + 8;
}

function isQuestionSolutionDialog(dialog) {
    const solution = dialog?.querySelector('#solution');
    return isVisibleElement(solution) && !solution.closest(INACTIVE_SCOPE_SELECTOR);
}

function findDialogDismissAction(dialog) {
    if (dialog.closest('[role="alertdialog"]') ||
        Array.from(dialog.querySelectorAll('form, input:not([type="hidden"], [type="button"], [type="submit"], [type="reset"]), textarea, select, [contenteditable="true"]'))
            .some(control => !control.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(control))) return null;

    const visibleButtons = Array.from(dialog.querySelectorAll(DIALOG_BUTTON_SELECTOR))
        .filter(button => !button.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(button));
    if (visibleButtons.some(button => button.matches('button[type="submit"], input[type="submit"]') ||
        hasDecisionLabel(getActionLabel(button)) ||
        hasDecisionLabel(button.textContent.trim()))) return null;
    const buttons = visibleButtons.filter(isAvailableAction);
    const explicit = buttons.filter(button => hasCloseLabel(getActionLabel(button)));
    if (explicit.length === 1 && isQuestionSolutionDialog(dialog)) return explicit[0];
    const dismiss = explicit.length ? explicit : buttons.filter(button => {
        const label = getActionLabel(button);
        return !label && button.matches('[data-dismiss="modal"], [data-bs-dismiss="modal"]');
    });
    const icons = buttons.filter(button => isHeaderCloseIcon(button, dialog, getActionLabel(button)));
    const legacy = buttons.filter(button => button.matches(LEGACY_DIALOG_CLOSE_SELECTOR) &&
        (!getActionLabel(button) || /^[×✕✖]$/.test(getActionLabel(button))));
    const candidates = [dismiss, icons, legacy].find(group => group.length);
    if (candidates?.length !== 1) return null;
    const competingActions = visibleButtons.filter(button => button !== candidates[0] &&
        (button.parentElement === dialog || button.closest(DIALOG_FOOTER_SELECTOR)) &&
        !dismiss.includes(button) && !icons.includes(button) && !legacy.includes(button));
    if (!competingActions.length) return candidates[0];

    // A sole plain footer button can coexist with the title close control.
    const footerButtons = visibleButtons.filter(button => button.closest(DIALOG_FOOTER_SELECTOR));
    const [footerButton] = footerButtons;
    const plainFooterButton = footerButton?.matches('button[type="button"], button:not([type]), input[type="button"]') &&
        !footerButton.form && isAvailableAction(footerButton);
    return icons.length === 1 && competingActions.length === 1 && footerButtons.length === 1 &&
        footerButton === competingActions[0] && plainFooterButton ? icons[0] : null;
}

function findTrainingPageAction() {
    const candidates = (selector, label) => Array.from(document.querySelectorAll(selector))
        .filter(button => getActionLabel(button) === label && isAvailableAction(button));
    const review = Array.from(document.querySelectorAll(REVIEW_TEST_ACTIONS_SELECTOR))
        .filter(bar => !bar.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(bar));
    if (review.length) {
        const actions = candidates(REVIEW_TEST_ACTIONS_SELECTOR + ' button', '元气满满');
        return review.length === 1 && actions.length === 1 ? actions[0] : null;
    }
    const anchor = document.querySelector('#root #weaknessDisplayContainer');
    const start = anchor && !anchor.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(anchor)
        ? candidates(TRAINING_START_SELECTOR, '开始训练') : [];
    const actions = start.length ? start : candidates(TRAINING_CONTINUE_SELECTOR, '继续');
    if (!actions.length) return findHomeTrainingAction();
    return actions.length === 1 ? actions[0] : null;
}

function getEnterQuestionPanels() {
    const stems = Array.from(document.querySelectorAll(QUESTION_STEM_SELECTOR))
        .filter(stem => !stem.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(stem));
    const panels = Array.from(new Set(stems.map(stem => stem.closest(QUESTION_CARD_SELECTOR) || stem)));
    if (panels.length) return panels.filter(panel => !panels.some(other => other !== panel && panel.contains(other)));
    const context = findQuestionInteractionContext();
    return context && !context.closest(INACTIVE_SCOPE_SELECTOR) ? [context] : [];
}

function getQuestionActionScopes(panel, panels) {
    // The native footer can be a sibling of the problem's own panel.
    for (let parent = panel; parent; parent = parent.parentElement) {
        if (panels.some(other => other !== panel && parent.contains(other))) break;
        const footers = Array.from(parent.querySelectorAll(QUESTION_FOOTER_SELECTOR))
            .filter(footer => !footer.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(footer));
        if (footers.length) return footers.length === 1 ? footers : [];
        if (parent.id === 'root' || parent === document.body) break;
    }
    return [];
}

function getQuestionButtons(scopes) {
    return Array.from(new Set(scopes.flatMap(scope =>
        Array.from(scope.querySelectorAll(DIALOG_BUTTON_SELECTOR))))).filter(button =>
        !button.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(button));
}

const submittedQuestions = new WeakMap();
let solutionOpener = null;
let solutionEnterHandoff = null;

function matchesQuestionStep(button, step) {
    return step.ids.has(button.id) || step.labels.has(getActionLabel(button));
}

function rememberQuestionSubmission(event) {
    const button = event.target instanceof Element && event.target.closest(DIALOG_BUTTON_SELECTOR);
    if (!button || !matchesQuestionStep(button, QUESTION_STEPS[0]) ||
        !isAvailableAction(button) || getOpenDialogs().length) return;
    const panels = getEnterQuestionPanels();
    const owners = panels.map(panel => [panel, getQuestionActionScopes(panel, panels)])
        .filter(([panel, scopes]) => panel.contains(button) || scopes.some(scope => scope.contains(button)));
    if (owners.length !== 1) return;
    const [[panel, scopes]] = owners;
    const staleActions = getQuestionButtons([panel, ...scopes]).filter(candidate =>
        isAvailableAction(candidate) && QUESTION_STEPS.slice(1).some(step => matchesQuestionStep(candidate, step)));
    submittedQuestions.set(panel, new Set(staleActions));
}

function findQuestionStepAction(panel, scopes) {
    const owned = getQuestionButtons([panel]);
    const footer = getQuestionButtons(scopes);
    const [submit, advance, solution] = QUESTION_STEPS;
    const choices = [
        [owned, submit], [owned, advance],
        [footer, submit], [footer, advance],
        [owned, solution], [footer, solution]
    ];
    const stale = submittedQuestions.get(panel);
    for (const [buttons, step] of choices) {
        const matching = buttons.filter(button => matchesQuestionStep(button, step));
        if (!matching.length) continue;
        // A disabled submit still means this question is awaiting an answer.
        const available = matching.filter(button => isAvailableAction(button) && (step === submit || !stale?.has(button)));
        return available.length === 1 ? available[0] : null;
    }
    return null;
}

function trackSolutionClick(event) {
    const button = event.target instanceof Element && event.target.closest(DIALOG_BUTTON_SELECTOR);
    if (!button) return;
    if (solutionOpener && (button.id === 'closeSolutionModalIcon' || hasCloseLabel(getActionLabel(button)))) {
        solutionOpener = null;
    }
    if (!button.matches('button#solutionButton') || !isAvailableAction(button) || getOpenDialogs().length) return;

    solutionOpener = null;
    const panels = getEnterQuestionPanels();
    if (panels.length !== 1) return;
    const [panel] = panels;
    const scopes = getQuestionActionScopes(panel, panels);
    if (!panel.contains(button) && !scopes.some(scope => scope.contains(button))) return;
    const advance = findQuestionStepAction(panel, scopes);
    if (!advance || !/^(?:继续|下一题|下一步)$/.test(getActionLabel(advance))) return;
    solutionOpener = { button, panel, advance, url: location.href };
}

function getSolutionDismissHandoff(action, dialogs) {
    if (!solutionOpener || !dialogs.length || !hasCloseLabel(getActionLabel(action))) return null;
    const dialog = getForegroundDialog(dialogs);
    if (!dialog?.contains(action) || !isQuestionSolutionDialog(dialog)) return null;
    return solutionOpener;
}

function hasNativeEnterTarget(active) {
    return !!active && (active.isContentEditable || active.matches(
        'button, input, textarea, select, a[href], summary, [role="button"], [role="link"], [role="textbox"], ' +
        '[role="combobox"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="radio"]'));
}

function resolveEnterAction(event, dialogs) {
    if (event.ctrlKey || event.altKey || event.metaKey) return null;
    const active = document.activeElement;
    const nativeFocus = hasNativeEnterTarget(active);
    if (dialogs.length) {
        if (event.shiftKey || nativeFocus) return null;
        const dialog = getForegroundDialog(dialogs);
        return dialog ? findDialogDismissAction(dialog) : null;
    }

    const panels = getEnterQuestionPanels();
    if (!panels.length) return event.shiftKey || nativeFocus ? null : findTrainingPageAction();
    const focused = panels.filter(panel => panel.contains(active));
    const current = focused.length ? focused : panels;
    if (current.length !== 1) return null;

    const panel = current[0];
    const scopes = getQuestionActionScopes(panel, panels);
    const focusIsScoped = panel.contains(active) || scopes.some(scope => scope.contains(active));
    const answerField = focusIsScoped && active?.matches('input#answer, textarea#answer') && !active.form;
    if (event.shiftKey && !(answerField && active.tagName === 'TEXTAREA')) return null;
    if (nativeFocus) {
        const answerShortcut = answerField && (active.tagName === 'INPUT' || event.shiftKey);
        const choiceFocus = focusIsScoped && active.matches(CHOICE_INPUT_SELECTOR);
        if (!answerShortcut && !choiceFocus) {
            const handoff = solutionEnterHandoff;
            if (handoff?.button !== active || handoff.panel !== panel || handoff.url !== location.href) return null;
            const action = findQuestionStepAction(panel, scopes);
            return action === handoff.advance && getUncoveredControlRect(action) ? action : null;
        }
    }
    return findQuestionStepAction(panel, scopes);
}

function resolveEnterHintAction(dialogs) {
    const action = resolveEnterAction({}, dialogs);
    if (action || !dialogs.length) return action;
    const active = document.activeElement;
    if (!active?.matches('button, input[type="button"]') || !hasCloseLabel(getActionLabel(active))) return null;
    const dialog = getForegroundDialog(dialogs);
    if (!isQuestionSolutionDialog(dialog) || !dialog.contains(active)) return null;
    return findDialogDismissAction(dialog) === active ? active : null;
}

// 选项 ID 代表选项身份，数字键按用户看到的物理顺序映射。
function getSortedChoiceOptions(questionContext) {
    const choiceSelector = [
        'label[id^="choiceButton"]', 'label[name="choiceButton"]', 'label[class*="choiceButton"]',
        'button[id^="choiceButton"]', 'button[name="choiceButton"]', 'button[class*="choiceButton"]',
        'div[id^="choiceButton"]', '[role="radio"]', '[role="checkbox"]'
    ].join(', ');
    const options = new Set(questionContext.querySelectorAll(choiceSelector));
    for (const input of questionContext.querySelectorAll(CHOICE_INPUT_SELECTOR)) {
        options.add(input.closest(choiceSelector) || input.closest('label') || input.parentElement);
    }

    const visibleOptions = [];
    for (const el of options) {
        if (!isVisibleElement(el) || el.closest(INACTIVE_SCOPE_SELECTOR) ||
            options.has(el.parentElement?.closest(choiceSelector))) continue;

        const { top, left } = el.getBoundingClientRect();
        visibleOptions.push({ el, top, left });
    }
    visibleOptions.sort((a, b) => Math.abs(a.top - b.top) > 10 ? a.top - b.top : a.left - b.left);
    return visibleOptions.map(option => option.el);
}

function editableFocus(element) {
    return !!element && (element.isContentEditable || element.matches('textarea, select, [role="textbox"], [role="combobox"]') ||
        (element.tagName === 'INPUT' && !['radio', 'checkbox', 'button', 'submit', 'hidden'].includes(element.type)));
}

function findTypingAnswer(context, active) {
    if (active !== document.body && active !== document.documentElement) return null;
    const answer = context.querySelector('input#answer:not(:disabled):not([readonly]), textarea#answer:not(:disabled):not([readonly])');
    return isAvailableAction(answer) ? answer : null;
}

function getChoiceShortcuts(context, active) {
    if (!context || editableFocus(active) || findTypingAnswer(context, active)) return [];
    return getSortedChoiceOptions(context).map(option => {
        const target = option.querySelector('input[type="radio"], input[type="checkbox"]') || option;
        return isAvailableAction(option) && !target.matches(':disabled, [aria-disabled="true"], .disabled') &&
            !target.closest(INACTIVE_SCOPE_SELECTOR) ? { option, target } : null;
    });
}

function setupKeyboardHints() {
    const desktop = window.matchMedia('(hover: hover) and (pointer: fine)');
    const enterHintAttr = 'data-znx-enter-hint';
    const style = document.createElement('style');
    style.id = 'znx-key-hints-style';
    style.textContent = `
        [data-znx-enter-hint] { white-space: nowrap; min-inline-size: max-content; }
        [data-znx-enter-hint]::after {
            content: "(Enter)";
            content: "(Enter)" / "";
            display: inline-block;
            flex: none;
            margin-inline-start: .42em;
            font-size: clamp(11px, .86em, 14px);
            font-weight: 500;
            text-transform: none;
            opacity: .72;
        }
    `;
    const layer = document.createElement('div');
    layer.id = 'znx-key-hints';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;z-index:2147483640;pointer-events:none;overflow:hidden';
    const size = 24;
    const gap = 8;
    const hints = [];
    const createHint = key => {
        const badge = document.createElement('kbd');
        badge.textContent = key;
        if (key.length > 1) badge.title = `按 0，输入 ${key}，再按 Enter`;
        badge.hidden = true;
        badge.style.cssText = `position:absolute;box-sizing:border-box;min-width:${size}px;height:${size}px;padding-inline:3px;
            text-align:center;font:600 12px/22px system-ui,sans-serif;color:var(--znx-tab-text,#444);
            background:rgba(var(--znx-glass-rgb,255,255,255),.5);
            backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
            border:1px solid rgba(255,255,255,.3);border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.08)`;
        layer.append(badge);
        return badge;
    };
    let frame = null;
    let observed = new Set();
    let enterTarget = null;

    const moveEnterHint = target => {
        if (enterTarget === target) return;
        enterTarget?.removeAttribute(enterHintAttr);
        enterTarget = target;
        enterTarget?.setAttribute(enterHintAttr, '');
    };

    const render = () => {
        frame = null;
        const dialogs = getOpenDialogs();
        const choices = dialogs.length ? [] :
            getChoiceShortcuts(findQuestionInteractionContext(), document.activeElement);
        const action = resolveEnterHintAction(dialogs);
        moveEnterHint(getUncoveredControlRect(action) ? action : null);
        const targets = choices.map(choice => choice?.option);
        while (hints.length > targets.length) hints.pop().remove();
        while (hints.length < targets.length) hints.push(createHint(String(hints.length + 1)));
        const next = new Set([action, ...targets].filter(Boolean));
        for (const target of observed) {
            if (!next.has(target)) resize?.unobserve(target);
        }
        for (const target of next) {
            if (!observed.has(target)) resize?.observe(target);
        }
        observed = next;

        const viewportWidth = document.documentElement.clientWidth;
        const viewportHeight = document.documentElement.clientHeight;
        hints.forEach((badge, index) => {
            const rect = targets[index]?.getBoundingClientRect();
            const y = rect ? rect.top + rect.height / 2 : 0;
            const width = Math.max(size, badge.textContent.length * 8 + 8);
            badge.hidden = !rect || rect.right <= 0 || rect.right + gap + width > viewportWidth ||
                y - size / 2 < 0 || y + size / 2 > viewportHeight;
            if (badge.hidden) return;
            badge.style.left = rect.right + gap + 'px';
            badge.style.top = y - size / 2 + 'px';
        });
    };
    const schedule = () => {
        if (desktop.matches && frame === null) frame = requestAnimationFrame(render);
    };
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    const mutations = new MutationObserver(records => {
        if (records.some(record => !layer.contains(record.target))) schedule();
    });
    const syncDesktop = () => {
        if (!desktop.matches) {
            mutations.disconnect();
            resize?.disconnect();
            observed.clear();
            if (frame !== null) cancelAnimationFrame(frame);
            frame = null;
            moveEnterHint(null);
            style.remove();
            layer.remove();
            return;
        }
        if (!style.isConnected) document.head.append(style);
        if (!layer.isConnected) document.body.append(layer);
        mutations.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true,
            attributeFilter: ['aria-hidden', 'hidden', 'inert', 'aria-disabled', 'disabled', 'class', 'style',
                'open', 'type', 'aria-label', 'aria-labelledby', 'aria-selected', 'id', 'name', 'readonly', 'data-znx-review-test-actions'] });
        schedule();
    };
    desktop.addEventListener('change', syncDesktop);
    window.addEventListener('resize', schedule);
    window.addEventListener('popstate', schedule);
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    for (const event of ['focusin', 'focusout', 'input', 'change', 'transitionend', 'animationend']) {
        document.addEventListener(event, schedule, true);
    }
    syncDesktop();
    return schedule;
}

const KeyboardManager = {
    isBound: false,
    enterClaimed: false,
    nativeEnterActivation: false,

    resetEnter() {
        this.enterClaimed = false;
        this.nativeEnterActivation = false;
    },

    handleEnter(e, dialogs) {
        if (this.enterClaimed || (e.repeat && this.nativeEnterActivation)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }
        if (e.repeat) return;

        const action = resolveEnterAction(e, dialogs);
        if (!action?.isConnected) {
            const focused = document.activeElement;
            if (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey &&
                focused?.matches(DIALOG_BUTTON_SELECTOR + ', a[href], summary')) {
                this.nativeEnterActivation = dialogs.length ? dialogs.some(dialog => dialog.contains(focused)) :
                    !!focused.closest(QUESTION_CARD_SELECTOR + ', ' + QUESTION_STEM_SELECTOR + ', ' + QUESTION_FOOTER_SELECTOR) ||
                    focused === findTrainingPageAction();
            }
            this.trace('enter-no-target');
            return;
        }

        this.enterClaimed = true;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.trace('enter-target-found', { buttonId: action.id, buttonText: getActionLabel(action) });
        const handoff = getSolutionDismissHandoff(action, dialogs);
        action.click();
        solutionEnterHandoff = handoff;
    },

    trace(stage, details = {}) {
        console.log('[ZNX-KBD]', stage, {
            ...details,
            activeElement: document.activeElement?.id || document.activeElement?.tagName || null,
            answerDisabled: document.querySelector('#answer')?.disabled ?? null,
            doingClass: document.documentElement.classList.contains('znx-doing-questions'),
            contextCount: document.querySelectorAll('div[name="ProblemItemElement"], div[class*="ProblemItem"], .jumbotron, div[class*="_3WnwfR"]').length,
            actionButtons: ['checkAnswerButton', 'continueButton', 'retryButton'].map(id => ({
                id,
                present: !!document.getElementById(id),
                disabled: document.getElementById(id)?.disabled ?? null
            }))
        });
    },

    init() {
        if (this.isBound) {
            this.trace('listener-already-bound');
            return;
        }
        this.isBound = true;
        this.trace('listener-registering', { target: 'window', capture: true });
        const scheduleHints = setupKeyboardHints();
        let extendedChoice = null;
        const clearExtendedChoice = () => { extendedChoice = null; };
        const clearSolutionHandoff = () => {
            if (!solutionEnterHandoff) return;
            solutionEnterHandoff = null;
            scheduleHints();
        };

        window.addEventListener('keyup', e => {
            if (e.key === 'Enter' || e.keyCode === 13) this.resetEnter();
        }, true);
        window.addEventListener('blur', () => {
            this.resetEnter();
            clearExtendedChoice();
        });
        window.addEventListener('pointerdown', clearExtendedChoice, true);
        window.addEventListener('focusin', clearExtendedChoice, true);
        window.addEventListener('popstate', clearExtendedChoice);
        window.addEventListener('click', rememberQuestionSubmission, true);
        window.addEventListener('click', event => {
            clearSolutionHandoff();
            trackSolutionClick(event);
        }, true);
        window.addEventListener('pointerdown', clearSolutionHandoff, true);
        window.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.keyCode !== 13) clearSolutionHandoff();
        const isDigit = /^[0-9]$/.test(e.key);
        const isDiagnosticKey = e.key === 'Enter' || isDigit;
        if (isDiagnosticKey) this.trace('keydown-received', {
            key: e.key,
            eventPhase: e.eventPhase,
            defaultPrevented: e.defaultPrevented,
            cancelBubble: e.cancelBubble,
            isTrusted: e.isTrusted
        });

        if (e.defaultPrevented || e.isComposing || e.keyCode === 229) {
            clearExtendedChoice();
            return;
        }
        if (document.activeElement?.closest('#znx-scratchpad') ||
            document.querySelector('#znx-scratchpad[data-mode="full"]')) {
            clearExtendedChoice();
            return;
        }
        const dialogs = getOpenDialogs();
        if (extendedChoice) {
            const pending = extendedChoice;
            clearExtendedChoice();
            const context = findQuestionInteractionContext();
            const choices = getChoiceShortcuts(context, document.activeElement);
            if (!dialogs.length && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey &&
                context === pending.context && e.timeStamp <= pending.expiresAt &&
                choices.length === pending.options.length &&
                choices.every((choice, index) => choice?.option === pending.options[index]?.option)) {
                if (isDigit || e.key === 'Enter' || e.key === 'Escape') {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (e.repeat) {
                        extendedChoice = pending;
                    } else if (isDigit && pending.digits.length < String(choices.length).length) {
                        pending.digits += e.key;
                        pending.expiresAt = e.timeStamp + 3000;
                        extendedChoice = pending;
                    } else if (e.key === 'Enter' && Number(pending.digits) >= 10) {
                        choices[Number(pending.digits) - 1]?.target.click();
                    }
                    return;
                }
            }
        }
        if (e.key === 'Enter' || e.keyCode === 13) {
            this.handleEnter(e, dialogs);
            return;
        }
        if (dialogs.length) return;
        const questionContext = findQuestionInteractionContext();
        if (!questionContext) {
            if (isDiagnosticKey) this.trace('ignored-no-question-context', { key: e.key });
            return;
        }

        // 1. 忽略修饰键组合 (Ctrl/Alt/Meta/Cmd) 与功能键 (F1~F12/Escape/Tab)
        if (e.ctrlKey || e.altKey || e.metaKey) {
            if (isDiagnosticKey) this.trace('ignored-modifier', { key: e.key });
            return;
        }
        const ignoreKeys = ['Control', 'Alt', 'Meta', 'Shift', 'CapsLock', 'Tab', 'Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'];
        if (ignoreKeys.includes(e.key)) {
            if (isDiagnosticKey) this.trace('ignored-function-key', { key: e.key });
            return;
        }

        const activeEl = document.activeElement;
        if (editableFocus(activeEl)) {
            if (isDiagnosticKey) this.trace('ignored-editable-input', { key: e.key });
            return;
        }

        // 空焦点下先把输入交给当前题卡的答题框，浏览器会原生写入本次按键。
        if (e.key.length === 1 && e.key.trim()) {
            const answer = findTypingAnswer(questionContext, activeEl);
            if (answer) {
                answer.focus();
                if (document.activeElement === answer) return;
            }
        }

        if (isDigit && !e.shiftKey) {
            const choices = getChoiceShortcuts(questionContext, activeEl);
            if (e.key === '0' && !e.repeat && choices.length > 9) {
                e.preventDefault();
                extendedChoice = { context: questionContext, options: choices, digits: '', expiresAt: e.timeStamp + 3000 };
                return;
            }
            const choice = choices[Number(e.key) - 1];
            if (choice?.target.isConnected) {
                e.preventDefault();
                choice.target.click();
                return;
            }
            this.trace('choice-no-target', { key: e.key });
        }
        }, true);
    }
};

export function setupKeyboardShortcutsHandler() {
    KeyboardManager.init();
}
