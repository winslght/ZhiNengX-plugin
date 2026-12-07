export function setupTopBarTimerEnhancer() {
    const style = document.createElement('style');
    style.id = 'znx-question-timer-style';
    style.textContent = `
        .znx-topbar-timer {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Roboto Mono", monospace !important;
            font-variant-numeric: tabular-nums !important;
            -webkit-font-feature-settings: "tnum" 1 !important;
            font-feature-settings: "tnum" 1 !important;
            font-size: 24px !important;
            font-weight: 900 !important;
            color: #ff3344 !important;
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
            padding: 0 2px !important;
            letter-spacing: 0.5px !important;
            transition: text-shadow 0.3s ease, color 0.3s ease !important;
            display: inline-block !important;
        }

        /* 时间少于 3 分钟 (< 180s)：字体边缘红色光极清高亮 (4层叠加高饱和立体常亮红光) */
        .znx-timer-warning-glow {
            color: #ff3344 !important;
            background: transparent !important;
            text-shadow:
                0 0 3px #ff0033,
                0 0 8px #ff0033,
                0 0 16px rgba(255, 0, 51, 0.95),
                0 0 26px rgba(255, 0, 51, 0.75) !important;
        }
    `;
    document.head.appendChild(style);

    let topBar = null;
    let marked = new Set();
    const updateTimers = () => {
        const timers = new Set();
        for (const element of topBar?.querySelectorAll('*') || []) {
            if (element.firstElementChild) continue;
            const match = /^(\d{1,2}):([0-5]\d)$/.exec(element.textContent.trim());
            if (!match || !element.getClientRects().length) continue;
            timers.add(element);
            element.classList.add('znx-topbar-timer');
            element.classList.toggle('znx-timer-warning-glow', Number(match[1]) * 60 + Number(match[2]) < 180);
        }
        for (const element of marked) {
            if (!timers.has(element)) element.classList.remove('znx-topbar-timer', 'znx-timer-warning-glow');
        }
        marked = timers;
    };
    const observer = new MutationObserver(updateTimers);
    return isDoing => {
        const nextBar = isDoing ? document.querySelector('#root .MuiAppBar-root, #root header') : null;
        if (nextBar === topBar) return;
        observer.disconnect();
        topBar = nextBar;
        if (topBar) observer.observe(topBar, { childList: true, subtree: true, characterData: true });
        updateTimers();
    };
}
