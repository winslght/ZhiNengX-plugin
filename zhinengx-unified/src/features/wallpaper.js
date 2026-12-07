import { isDarkModeActive, observeDarkMode } from '../site/appearance.js';

export function mountWallpaper(settings) {
    const background = document.createElement('div');
    background.id = 'znx-anime-bg';
    background.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:-999;pointer-events:none;background:center center/cover no-repeat fixed;';

    const overlay = document.createElement('div');
    overlay.id = 'znx-anime-overlay';
    overlay.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background-color:#000 !important;pointer-events:none;transition:opacity 0.15s ease;';
    background.appendChild(overlay);
    document.body.appendChild(background);

    const updateOverlay = () => { overlay.style.opacity = isDarkModeActive() ? '0.5' : '0'; };
    const applyWallpaper = (enabled = settings.get('showWallpaper')) => {
        background.style.display = enabled ? 'block' : 'none';
        background.style.backgroundImage = enabled ? 'url("https://t.alcy.cc/ycy")' : 'none';
    };

    updateOverlay();
    observeDarkMode(updateOverlay);
    settings.subscribe('showWallpaper', applyWallpaper);
    return applyWallpaper;
}
