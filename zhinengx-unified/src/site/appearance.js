export function isDarkModeActive() {
    return document.documentElement.hasAttribute('data-darkreader-scheme') ||
           document.documentElement.classList.contains('darkreader') ||
           !!document.querySelector('meta[name="darkreader-theme"]');
}

const darkModeListeners = new Set();
let darkModeObserver;
let wasDark;

export function observeDarkMode(listener) {
    darkModeListeners.add(listener);
    if (!darkModeObserver) {
        wasDark = isDarkModeActive();
        darkModeObserver = new MutationObserver(() => {
            const isDark = isDarkModeActive();
            if (isDark === wasDark) return;
            wasDark = isDark;
            darkModeListeners.forEach(callback => callback(isDark));
        });
        darkModeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-darkreader-scheme', 'class']
        });
        if (document.head) darkModeObserver.observe(document.head, { childList: true });
    }

    return () => {
        darkModeListeners.delete(listener);
        if (darkModeListeners.size) return;
        darkModeObserver.disconnect();
        darkModeObserver = undefined;
    };
}
