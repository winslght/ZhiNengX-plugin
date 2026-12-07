import { copyText } from './shared/clipboard.js';

export function injectDevVersionBadge({ version, modifiedAt }) {
    if (document.getElementById('znx-dev-watermark')) return;

    const badge = document.createElement('div');
    badge.id = 'znx-dev-watermark';
    badge.title = '知能行 0-Push 本地开发调试模式 - 点击可一键复制当前碎版本号';
    badge.style.cssText = 'position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:999999;background:rgba(15,23,42,0.85);backdrop-filter:blur(12px) saturate(180%);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(56,189,248,0.4);border-radius:20px;padding:4px 14px;font-size:11px;font-weight:700;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;color:#38bdf8;box-shadow:0 4px 14px rgba(0,0,0,0.25),0 0 10px rgba(56,189,248,0.15);cursor:pointer;user-select:none;transition:all 0.2s ease;display:flex;align-items:center;gap:6px;letter-spacing:0.5px;';

    badge.innerHTML = `<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 6px #38bdf8;animation:znxPulse 1.5s infinite"></span><span>🛠️ DEV <span style="color:#f43f5e;font-weight:800">v${version}</span> | 本地直加载模式 | 修改于 ${modifiedAt}</span>`;

    const style = document.createElement('style');
    style.innerHTML = `@keyframes znxPulse{0%{opacity:0.4;transform:scale(0.9)}50%{opacity:1;transform:scale(1.2)}100%{opacity:0.4;transform:scale(0.9)}}#znx-dev-watermark:hover{background:rgba(15,23,42,0.95) !important;border-color:rgba(56,189,248,0.8) !important;transform:translateX(-50%) translateY(-2px) !important;box-shadow:0 6px 18px rgba(0,0,0,0.35),0 0 14px rgba(56,189,248,0.3) !important}`;
    document.head.appendChild(style);

    badge.onclick = async () => {
        if (!await copyText(`v${version}`, '版本号')) return;
        const oldHTML = badge.innerHTML;
        badge.innerHTML = `<span style="color:#10b981">✓ 已复制版本号 v${version}</span>`;
        setTimeout(() => { badge.innerHTML = oldHTML; }, 1500);
    };

    document.body.appendChild(badge);
}
