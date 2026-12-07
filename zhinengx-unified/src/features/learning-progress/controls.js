const registeredTabs = new Map();
let tabObserver;

function syncLearningTabs() {
    const historyTab = document.getElementById('modulePageTabs历史');
    const tabContainer = historyTab?.closest('.MuiTabs-flexContainer');
    if (!tabContainer) return;

    for (const [id, createTab] of registeredTabs) {
        if (document.getElementById(id)) continue;

        const button = document.createElement('button');
        button.id = id;
        button.className = historyTab.className.replace('Mui-selected', '').trim();
        button.tabIndex = -1;
        button.type = 'button';
        button.role = 'tab';
        button.setAttribute('aria-selected', 'false');

        const wrapper = document.createElement('span');
        wrapper.className = historyTab.querySelector('.MuiTab-wrapper')?.className || 'MuiTab-wrapper';
        const ripple = document.createElement('span');
        ripple.className = 'MuiTouchRipple-root';
        button.append(wrapper, ripple);
        createTab(button, wrapper);
        tabContainer.appendChild(button);
    }
}

export function registerLearningTab(id, createTab) {
    registeredTabs.set(id, createTab);
    if (!tabObserver) {
        tabObserver = new MutationObserver(syncLearningTabs);
        tabObserver.observe(document.body, { childList: true, subtree: true });
    }
    syncLearningTabs();
}

export function showLearningNotice(message, isError = false) {
    let toast = document.getElementById('znx-export-copy-notice');
    if (toast) toast.remove();

    const scheme = document.documentElement.getAttribute('data-darkreader-scheme');
    const isDark = scheme ? scheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    toast = document.createElement('div');
    toast.id = 'znx-export-copy-notice';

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
        max-width: min(580px, calc(100vw - 24px));
        white-space: pre-line;
        text-align: center;
        letter-spacing: 0.3px;
    `;
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.textContent = message;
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
    }, 6500);
}
