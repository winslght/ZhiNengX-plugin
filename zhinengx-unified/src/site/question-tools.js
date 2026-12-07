import { isDarkModeActive } from './appearance.js';

const TOOLBAR_STYLES = `
    #znx-problem-tools-bar {
        min-height: 32px !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
    }

    #znx-problem-tools-bar[data-znx-scratchpad-tools] {
        display: flex !important;
        flex-wrap: nowrap !important;
        justify-content: flex-end !important;
        margin-inline-start: auto !important;
        margin-inline-end: 0 !important;
    }
    #znx-scratchpad-btn {
        height: 32px !important;
        align-items: center !important;
        justify-content: center !important;
        white-space: nowrap !important;
    }
    @media (max-width: 600px) {
        #znx-problem-tools-bar {
            width: 100% !important;
            justify-content: space-between !important;
            gap: 8px !important;
        }
        #znx-problem-tools-bar > button,
        #znx-doing-countdown-wrapper {
            flex: 1 1 calc(50% - 4px) !important;
            min-width: 140px !important;
            box-sizing: border-box !important;
        }
        #znx-doing-countdown-btn {
            width: 100% !important;
            max-width: 100% !important;
            font-size: 11px !important;
            padding: 4px 6px !important;
        }
        #znx-problem-tools-bar[data-znx-scratchpad-tools] > button,
        #znx-problem-tools-bar[data-znx-scratchpad-tools] > #znx-doing-countdown-wrapper {
            flex: 0 1 auto !important;
            min-width: 0 !important;
        }
        #znx-problem-tools-bar[data-znx-scratchpad-tools] > button {
            padding-inline: 6px !important;
            white-space: nowrap !important;
        }
        #znx-problem-tools-bar[data-znx-scratchpad-tools] > #znx-doing-countdown-wrapper {
            --znx-countdown-min-width: 0px;
            --znx-countdown-width: 100%;
            --znx-countdown-expanded-width: min(250px, calc(100vw - 96px));
            --znx-countdown-expanded-left: auto;
            --znx-countdown-expanded-right: 0;
            flex: 1 1 128px !important;
            max-width: 168px !important;
        }
    }
`;

export function getQuestionToolCapsuleStyle() {
    const dark = isDarkModeActive();
    return `
        background: ${dark
            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.72) 100%)'
            : 'linear-gradient(135deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.45) 100%)'} !important;
        backdrop-filter: blur(12px) saturate(180%) !important;
        -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
        border: 1px solid ${dark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 255, 255, 0.75)'} !important;
        border-radius: 12px !important;
        padding: 4px 12px !important;
        font-size: 12px !important;
        font-weight: 800 !important;
        color: ${dark ? '#38bdf8' : '#1e293b'} !important;
        box-shadow: ${dark ? '0 4px 12px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)' : '0 4px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8)'} !important;
        cursor: pointer !important;
        user-select: none !important;
        transform-origin: top left !important;
        transition: width 0.35s cubic-bezier(0.34, 1.3, 0.64, 1), min-height 0.35s cubic-bezier(0.34, 1.3, 0.64, 1), height 0.35s cubic-bezier(0.34, 1.3, 0.64, 1), padding 0.35s cubic-bezier(0.34, 1.3, 0.64, 1), background 0.3s ease, border-color 0.3s ease, transform 0.2s ease, box-shadow 0.3s ease !important;
        display: inline-flex !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
    `;
}

function getProblemToolCard() {
    return document.querySelector('div[name="ProblemItemElement"]') ||
                        document.querySelector('div[class*="_3saCwwTEZwjVS61OHwIkcP"]') ||
                        document.querySelector('.jumbotron') ||
                        document.querySelector('div[class*="jumbotron"]') ||
                        document.querySelector('div[class*="_3WnwfR"]');
}

function makeToolBar() {
    const toolsBar = document.createElement('div');
    toolsBar.id = 'znx-problem-tools-bar';
    toolsBar.style.cssText = `
        display: inline-flex !important;
        align-items: center !important;
        gap: 10px !important;
        margin-bottom: 10px !important;
        margin-right: auto !important;
        flex-wrap: wrap !important;
        position: relative !important;
        height: 32px !important;
        z-index: 1 !important;
    `;
    return toolsBar;
}

export function setupQuestionTools({ createCopyButton, updateSolutionCopyButtons, createCountdownCapsule, scratchpad }) {
    const style = document.createElement('style');
    style.id = 'znx-question-tools-style';
    style.textContent = TOOLBAR_STYLES;
    document.head.appendChild(style);

    let toolsBar = null;
    let countdown = null;
    let scheduled = false;

    function removeToolBar() {
        countdown?.dispose();
        countdown = null;
        toolsBar?.remove();
        toolsBar = null;
    }

    function updateToolBar() {
        const isDoing = document.documentElement.classList.contains('znx-doing-questions');
        const problemCard = isDoing ? getProblemToolCard() : null;
        if (!problemCard) {
            if (toolsBar) scratchpad?.attach(null);
            removeToolBar();
            return;
        }

        if (toolsBar && problemCard.contains(toolsBar)) {
            countdown?.update();
            return;
        }

        removeToolBar();
        toolsBar = makeToolBar();
        if (createCopyButton) toolsBar.appendChild(createCopyButton(problemCard));
        if (createCountdownCapsule) {
            countdown = createCountdownCapsule();
            toolsBar.appendChild(countdown.element);
            countdown.update();
        }
        let scratchpadButton;
        if (scratchpad) {
            toolsBar.setAttribute('data-znx-scratchpad-tools', '');
            scratchpadButton = document.createElement('button');
            scratchpadButton.id = 'znx-scratchpad-btn';
            scratchpadButton.type = 'button';
            scratchpadButton.textContent = '草稿纸';
            scratchpadButton.style.cssText = getQuestionToolCapsuleStyle();
            scratchpadButton.setAttribute('aria-controls', 'znx-scratchpad');
            scratchpadButton.setAttribute('aria-expanded', 'false');
            scratchpadButton.addEventListener('click', scratchpad.toggle);
            toolsBar.append(scratchpadButton);
        }
        const targetHeader = problemCard.querySelector('div[class*="_3r5idY"]') ||
            problemCard.firstElementChild || problemCard;
        targetHeader.insertBefore(toolsBar, targetHeader.firstChild);
        if (scratchpadButton) scratchpad.attach(problemCard, scratchpadButton);
    }

    function scheduleUpdate() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
            scheduled = false;
            observer.disconnect();
            try {
                updateSolutionCopyButtons?.();
                updateToolBar();
            } finally {
                observe();
            }
        });
    }

    const observer = new MutationObserver(scheduleUpdate);
    function observe() {
        observer.observe(document.body, { childList: true, subtree: true });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    observe();
    scheduleUpdate();
    setTimeout(scheduleUpdate, 100);
    setTimeout(scheduleUpdate, 300);
}
