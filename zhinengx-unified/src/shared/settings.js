const STORAGE_KEY = 'znx_beautifier_settings';
const defaults = Object.freeze({
    showWaifu: true,
    showWallpaper: true,
    showConfetti: true,
    playSound: true
});

export function createSettings() {
    const values = { ...defaults };
    const subscribers = new Map();

    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
        for (const key of Object.keys(defaults)) {
            if (typeof stored?.[key] === 'boolean') values[key] = stored[key];
        }
    } catch {
        // The current page can still use the default settings.
    }

    return {
        get(key) {
            return values[key];
        },
        set(key, value) {
            if (!Object.hasOwn(defaults, key) || typeof value !== 'boolean' || values[key] === value) return;
            values[key] = value;
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
            } catch {
                // Apply the change for this page even when storage is unavailable.
            }
            subscribers.get(key)?.forEach(listener => listener(value));
        },
        subscribe(key, listener) {
            if (!subscribers.has(key)) subscribers.set(key, new Set());
            const listeners = subscribers.get(key);
            listeners.add(listener);
            return () => listeners.delete(listener);
        }
    };
}
