import { findHomeTrainingAction, isHomeTrainingRoute } from '../site/training.js';
import { ZnxIndexedDBCache } from './live2d/asset-cache.js';

const LIVE2D_STYLES = `
/* 看板娘最高级防护墙 */
[id*="waifu"], [id*="live2d"], [id*="landlord"], [class*="waifu"], [class*="live2d"], [class*="landlord"] {
    z-index: 2147483647 !important;
    backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
    transform: none !important; visibility: visible !important; opacity: 1 !important;
}
[id*="waifu"] canvas, [id*="live2d"] canvas, [id*="landlord"] canvas, [class*="waifu"] canvas, [class*="live2d"] canvas {
    backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
    transform: none !important; visibility: visible !important; opacity: 1 !important;
}

/* 看板娘侧边工具栏智能隐藏 */
#waifu-tool { opacity: 0 !important; transition: opacity 0.3s ease-in-out !important; pointer-events: none !important; }
#waifu:hover #waifu-tool, #waifu-tool:hover { opacity: 1 !important; pointer-events: auto !important; }
`;

export function mountLive2D(settings) {
    const style = document.createElement('style');
    style.id = 'znx-live2d-style';
    style.textContent = LIVE2D_STYLES;
    document.head.appendChild(style);

    let waifuSettingsApplied = false;
    let stopWaifuStartup = null;
    function applyWaifu() {
        waifuSettingsApplied = true;
        stopWaifuStartup?.();
        if (settings.get('showWaifu')) {
            triggerWaifuNativeSlideShow();
        } else {
            triggerWaifuNativeSlideHide();
        }
    }

    function triggerWaifuNativeSlideHide() {
        const waifu = document.getElementById('waifu');
        if (waifu) {
            // 完全使用原版 waifu.css 的 bottom 动画下沉退场
            waifu.style.bottom = '-1000px';
            setTimeout(() => {
                if (!settings.get('showWaifu')) {
                    waifu.style.display = 'none';
                }
            }, 500);
        }

        // 物理彻底销毁 DOM 节点
        const toggle = document.getElementById('waifu-toggle');
        if (toggle) toggle.remove();
    }

    function triggerWaifuNativeSlideShow() {
        try {
            localStorage.removeItem('waifu-display');
            sessionStorage.removeItem('waifu-display');
        } catch (e) {}

        // 物理彻底销毁 DOM 节点
        const toggle = document.getElementById('waifu-toggle');
        if (toggle) toggle.remove();

        let waifu = document.getElementById('waifu');
        if (!waifu) {
            injectLive2D();
            return;
        }

        // 完全使用原版 waifu.css 的 bottom 0 平滑上升进场
        waifu.style.display = 'block';
        waifu.style.bottom = '-1000px';
        void waifu.offsetWidth;

        requestAnimationFrame(() => {
            waifu.style.bottom = '0';
        });
    }

    let isWaifuCloseListenerBound = false;
    function setupWaifuNativeCloseSync() {
        if (isWaifuCloseListenerBound) return;
        isWaifuCloseListenerBound = true;

        // 物理监视 DOM 树，若 live2d-widget 生成了 #waifu-toggle，立刻物理删除
        const toggleObserver = new MutationObserver((mutations) => {
            for (const m of mutations) {
                for (const node of m.addedNodes) {
                    if (node.nodeType === 1 && (node.id === 'waifu-toggle' || node.querySelector?.('#waifu-toggle'))) {
                        const el = node.id === 'waifu-toggle' ? node : node.querySelector('#waifu-toggle');
                        el?.remove();
                    }
                }
            }
        });
        toggleObserver.observe(document.body, { childList: true, subtree: true });

        // 捕获看板娘原生右下角 ✕ 退出按钮点击
        document.addEventListener('click', (e) => {
            const target = e.target;
            if (!target) return;
            const waifuTool = target.closest('#waifu-tool');
            if (!waifuTool) return;

            const isQuitBtn = target.closest('#waifu-tool-quit, .fa-times, .fa-close, [class*="times"], [class*="close"], [id*="quit"]') ||
                              target === waifuTool.lastElementChild ||
                              target.closest('span') === waifuTool.lastElementChild ||
                              target.closest('svg') === waifuTool.lastElementChild;

            if (isQuitBtn) {
                console.log('[ZhiNengX Live2D] 🖱️ 捕获看板娘原生 ✕ 关闭事件，调取原版 bottom 下沉退场');
                if (settings.get('showWaifu')) settings.set('showWaifu', false);
                else triggerWaifuNativeSlideHide();
                try {
                    localStorage.setItem('waifu-display', Date.now().toString());
                } catch {
                    // Widget dismissal still applies when storage is unavailable.
                }
            }
        }, true);
    }

    const LIVE2D_CDN_SOURCES = [
        'https://fastly.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/autoload.js',
        'https://cdn.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/autoload.js',
        'https://testingcf.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/autoload.js'
    ];

    const FA_CDN_SOURCES = [
        'https://fastly.jsdelivr.net/npm/font-awesome/css/font-awesome.min.css',
        'https://cdn.jsdelivr.net/npm/font-awesome/css/font-awesome.min.css',
        'https://testingcf.jsdelivr.net/npm/font-awesome/css/font-awesome.min.css'
    ];

    function showWaifuTip(text, timeout = 3000) {
        if (typeof window.showMessage === 'function') {
            window.showMessage(text, timeout, 5000);
        } else {
            const tips = document.getElementById('waifu-tips');
            if (tips) {
                tips.innerHTML = text;
                tips.classList.add('waifu-tips-active');
                setTimeout(() => tips.classList.remove('waifu-tips-active'), timeout);
            }
        }
    }

    let isKaoyanTipsSetup = false;
    function setupKaoyanWaifuTips() {
        if (isKaoyanTipsSetup) return;
        isKaoyanTipsSetup = true;

        const welcomeMsgs = [
            "✨ 欢迎！今天也要元气满满哦！",
            "🔥 坚持就是胜利，考研人加油！",
            "🎯 开始消灭今天的突破口吧！",
            "💡 保持专注，每一题都是进步！",
            "🚀 乾坤未定，你我皆是黑马！"
        ];
        const getRandomWelcome = () => welcomeMsgs[Math.floor(Math.random() * welcomeMsgs.length)];

        // 拦截并替换原脚本空的“欢迎阅读『』”与“欢迎阅读（）”提示
        const observer = new MutationObserver(() => {
            const tips = document.getElementById('waifu-tips');
            if (tips) {
                const text = (tips.innerText || tips.textContent || '').trim();
                if (text.includes('欢迎阅读') || text.includes('『』') || text.includes('（）') || text.includes('()') || text === '欢迎阅读『』' || text.endsWith('『』')) {
                    tips.innerHTML = getRandomWelcome();
                }
            }
        });

        const checkTipsInterval = setInterval(() => {
            const tips = document.getElementById('waifu-tips');
            if (tips) {
                observer.observe(tips, { childList: true, characterData: true, subtree: true });
                showWaifuTip(getRandomWelcome(), 4000);
                clearInterval(checkTipsInterval);
            }
        }, 300);

        const kaoyanQuotes = [
            "消灭突破口，名校在等你！",
            "遇到难题别慌，一步步来！",
            "手写算一算，手感更棒！",
            "适度休息，保持好心态！",
            "熟能生巧，数学无捷径！",
            "消灭小黄点，离高分更近！",
            "保持节奏，27考研必胜！",
            "错题是上岸的阶梯！加油！",
            "相信自己，你远比想象中强大！",
            "星光不问赶路人，加油！",
            "越努力，越幸运！",
            "每一分汗水，都在为高分加码！",
            "今天高数刷了几题？加油！"
        ];

        document.addEventListener('mouseover', (e) => {
            const target = e.target;
            if (!target) return;
            if (target.closest('input[type="text"], textarea')) {
                showWaifuTip('✍️ 用心计算，按回车（Enter）直接提交！', 2500);
            } else if (target.closest('#znx-time-manager, #znx-doing-countdown-btn')) {
                showWaifuTip('🔥 每一秒都在为高分加码！', 2500);
            } else if (target.closest('button, .btn, .MuiButtonBase-root')) {
                const text = (target.innerText || target.textContent || '').trim();
                if (text.includes('提交答案')) {
                    showWaifuTip('🎯 准备好了吗？按回车提交答案！', 2000);
                } else if (text.includes('查看题解')) {
                    showWaifuTip('💡 搞懂错题逻辑就是进步！', 2000);
                } else if (text.includes('继续') || text.includes('下一步')) {
                    showWaifuTip('🚀 乘胜追击，下一题！', 2000);
                }
            }
        });

        // 点击看板娘触发精炼考研金句，或点击原生关闭按键 (✕) 联动设置面板
        document.addEventListener('click', (e) => {
            if (e.target.closest('#waifu canvas, #live2d')) {
                const randomQuote = kaoyanQuotes[Math.floor(Math.random() * kaoyanQuotes.length)];
                showWaifuTip(randomQuote, 3000);
            }
        });
    }

    function injectLive2D() {
        setupWaifuNativeCloseSync();

        if (!settings.get('showWaifu')) {
            console.log('[ZhiNengX Live2D] 用户配置隐藏 Live2D 看板娘，跳过载入与初始化');
            const waifu = document.getElementById('waifu');
            if (waifu) waifu.style.display = 'none';
            const toggle = document.getElementById('waifu-toggle');
            if (toggle) toggle.remove();
            return;
        }

        setupKaoyanWaifuTips();
        const existingWaifu = document.getElementById('waifu');
        const existingCanvas = document.getElementById('live2d') || existingWaifu?.querySelector('canvas');
        if ((existingWaifu && existingCanvas && (existingCanvas.offsetWidth > 0 || existingCanvas.offsetHeight > 0)) || window.Live2D || window.loadlive2d) {
            // 看板娘引擎与 Canvas 画布或 Live2D 全局变量已存在，禁止重复 append script 触发 Identifier 'Live2D' has already been declared 报错
            if (existingWaifu && existingWaifu.style.display === 'none') {
                existingWaifu.style.display = '';
            }
            return;
        }

        // 清除可能残留的旧节点
        if (existingWaifu) {
            existingWaifu.remove();
        }
        const oldScript = document.getElementById('live2d-widget-script');
        if (oldScript) {
            oldScript.remove();
        }

        try {
            localStorage.removeItem('waifu-display');
            sessionStorage.removeItem('waifu-display');
        } catch (e) {}

        // 注入 Font Awesome CSS (优先从 IndexedDB 本地 Blob 秒载)
        const faCdn = FA_CDN_SOURCES[0];
        if (!document.getElementById('live2d-fa-css')) {
            ZnxIndexedDBCache.fetchAndCache(faCdn).then(cssUrl => {
                if (document.getElementById('live2d-fa-css')) return;
                const fa = document.createElement('link');
                fa.id = 'live2d-fa-css';
                fa.rel = 'stylesheet';
                fa.href = cssUrl;
                document.head.appendChild(fa);
            }).catch(() => {
                if (document.getElementById('live2d-fa-css')) return;
                const fa = document.createElement('link');
                fa.id = 'live2d-fa-css';
                fa.rel = 'stylesheet';
                fa.href = faCdn;
                document.head.appendChild(fa);
            });
        }

        const currentCdn = LIVE2D_CDN_SOURCES[0];
        console.log(`[ZhiNengX Live2D] 驱动 IndexedDB 离线缓存引擎挂载 Live2D 资源 (${currentCdn})`);

        // 使用 IndexedDB 离线缓存引擎拉取或命中快照 Blob 秒速加载
        ZnxIndexedDBCache.fetchAndCache(currentCdn).then(scriptUrl => {
            const s = document.createElement('script');
            s.id = 'live2d-widget-script';
            s.src = scriptUrl;

            s.onerror = () => {
                console.warn(`[ZhiNengX Live2D] ⚠️ 当前资源加载失败 (${currentCdn})，降级直接使用原始 CDN 挂载...`);
                s.remove();
                const fallbackScript = document.createElement('script');
                fallbackScript.id = 'live2d-widget-script';
                fallbackScript.src = currentCdn;
                document.body.appendChild(fallbackScript);
            };

            s.onload = () => {
                console.log(`[ZhiNengX Live2D] ✅ Live2D 脚本装载完成 (${currentCdn})`);
            };

            document.body.appendChild(s);
        }).catch(() => {
            const s = document.createElement('script');
            s.id = 'live2d-widget-script';
            s.src = currentCdn;
            document.body.appendChild(s);
        });
    }

    function startWaifuWhenTrainingIsReady() {
        if (waifuSettingsApplied) return;
        const isWaitingForTraining = () => isHomeTrainingRoute() &&
            !document.querySelector('#root :is(#modulePageTabs进度, #modulePageTabs历史)[aria-selected="true"]');
        if (!isWaitingForTraining()) {
            applyWaifu();
            return;
        }

        let frame = null;
        let task = null;
        const scheduleCheck = () => {
            if (frame !== null || task !== null) return;
            frame = requestAnimationFrame(() => {
                frame = null;
                task = setTimeout(() => {
                    task = null;
                    if (!isWaitingForTraining() || findHomeTrainingAction()) applyWaifu();
                }, 0);
            });
        };
        const observer = new MutationObserver(scheduleCheck);
        observer.observe(document.body, {
            childList: true, characterData: true, subtree: true, attributes: true,
            attributeFilter: ['disabled', 'aria-disabled', 'aria-hidden', 'aria-selected', 'hidden', 'inert', 'class', 'style']
        });
        const readinessEvents = ['resize', 'scroll', 'popstate', 'transitionend', 'animationend'];
        readinessEvents.forEach(event => window.addEventListener(event, scheduleCheck, { capture: true, passive: true }));
        stopWaifuStartup = () => {
            observer.disconnect();
            readinessEvents.forEach(event => window.removeEventListener(event, scheduleCheck, true));
            if (frame !== null) cancelAnimationFrame(frame);
            if (task !== null) clearTimeout(task);
            stopWaifuStartup = null;
        };
        scheduleCheck();
    }

    setupWaifuNativeCloseSync();
    settings.subscribe('showWaifu', applyWaifu);
    if (!settings.get('showWaifu')) applyWaifu();
    return startWaifuWhenTrainingIsReady;
}
