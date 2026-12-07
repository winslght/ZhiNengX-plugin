import { isDarkModeActive } from '../site/appearance.js';
import { getQuestionToolCapsuleStyle } from '../site/question-tools.js';

function getCountdownInfo() {
    const targetDate = new Date('2026-12-19T00:00:00').getTime();
    const now = new Date();
    const diffMs = targetDate - now.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const todayMs = Math.max(0, endOfDay - now);
    const h = Math.floor(todayMs / (1000 * 60 * 60)).toString().padStart(2, '0');
    const m = Math.floor((todayMs / (1000 * 60)) % 60).toString().padStart(2, '0');
    const s = Math.floor((todayMs / 1000) % 60).toString().padStart(2, '0');
    const todayRemainingRatio = Math.max(0, Math.min(100, (todayMs / (24 * 60 * 60 * 1000)) * 100));

    let dow = now.getDay(); if (dow === 0) dow = 7;
    const weekLeft = 7 - dow;
    const weekExactDays = (weekLeft + (todayMs / (24 * 60 * 60 * 1000))).toFixed(1);
    const weekRemainingRatio = Math.max(0, Math.min(100, ((weekLeft + (todayMs / (24 * 60 * 60 * 1000))) / 7) * 100));

    const eom = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const monthTotal = eom.getDate();
    const monthLeft = monthTotal - now.getDate();
    const monthExactDays = (monthLeft + (todayMs / (24 * 60 * 60 * 1000))).toFixed(1);
    const monthRemainingRatio = Math.max(0, Math.min(100, ((monthLeft + (todayMs / (24 * 60 * 60 * 1000))) / monthTotal) * 100));

    const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const todayDateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${weekDays[now.getDay()]}`;

    return { daysLeft, h, m, s, todayRemainingRatio, weekExactDays, weekRemainingRatio, monthExactDays, monthRemainingRatio, todayDateStr };
}

export function injectTimeManager() {
    if (document.getElementById('znx-time-manager')) return;

    let expandTimer = null;
    let isTempExpanded = false;
    const widget = document.createElement('div');
    widget.id = 'znx-time-manager';
    widget.title = '27考研倒计时';

    const CARD_POS_KEY = 'znx_countdown_card_pos';

    // 1. 恢复历史拖拽位置记忆
    let hasCustomPos = false;
    try {
        const savedPos = localStorage.getItem(CARD_POS_KEY);
        if (savedPos) {
            const pos = JSON.parse(savedPos);
            if (Number.isFinite(pos.top) && Number.isFinite(pos.left)) {
                widget.style.top = `${pos.top}px`;
                widget.style.left = `${pos.left}px`;
                widget.style.right = 'auto';
                widget.style.transform = 'none';
                hasCustomPos = true;
            }
        }
    } catch (e) {}

    if (!hasCustomPos) {
        widget.style.cssText = `
            position: fixed;
            top: 50%;
            right: 20px;
            transform: translateY(-50%);
            width: 260px;
            z-index: 999998;
            font-family: -apple-system, "PingFang SC", sans-serif;
            user-select: none;
            transition: opacity 0.3s ease;
            cursor: grab;
        `;
    } else {
        widget.style.cssText += `
            position: fixed;
            width: 260px;
            z-index: 999998;
            font-family: -apple-system, "PingFang SC", sans-serif;
            user-select: none;
            transition: opacity 0.3s ease;
            cursor: grab;
        `;
    }

    widget.style.touchAction = 'none';
    let drag = null;

    function placeCard(left, top) {
        const maxLeft = Math.max(10, window.innerWidth - widget.offsetWidth - 10);
        const maxTop = Math.max(10, window.innerHeight - widget.offsetHeight - 10);
        widget.style.left = `${Math.max(10, Math.min(maxLeft, left))}px`;
        widget.style.top = `${Math.max(10, Math.min(maxTop, top))}px`;
        widget.style.right = 'auto';
        widget.style.transform = 'none';
    }

    function keepCardInViewport() {
        if (!hasCustomPos || !widget.offsetWidth) return;
        placeCard(widget.offsetLeft, widget.offsetTop);
    }

    window.addEventListener('resize', keepCardInViewport);

    widget.addEventListener('pointerdown', event => {
        if (drag || !event.isPrimary || event.button !== 0 || event.target.closest('button, a')) return;

        const { left, top } = widget.getBoundingClientRect();
        widget.setPointerCapture(event.pointerId);
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top, moved: false };
    });

    widget.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;

        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) <= 3 && Math.abs(dy) <= 3) return;

        drag.moved = true;
        hasCustomPos = true;
        widget.style.cursor = 'grabbing';
        placeCard(drag.left + dx, drag.top + dy);
    });

    function finishCardDrag(event) {
        if (drag?.id !== event.pointerId) return;

        const { moved } = drag;
        drag = null;
        widget.style.cursor = 'grab';
        if (moved) {
            try {
                localStorage.setItem(CARD_POS_KEY, JSON.stringify({
                    top: widget.offsetTop,
                    left: widget.offsetLeft
                }));
            } catch (err) {}
        }
    }

    widget.addEventListener('pointerup', finishCardDrag);
    widget.addEventListener('pointercancel', finishCardDrag);
    widget.addEventListener('lostpointercapture', finishCardDrag);

    window.showFullCountdownCard = (durationMs = 5000) => {
        isTempExpanded = true;
        widget.style.display = 'block';
        keepCardInViewport();
        requestAnimationFrame(() => {
            widget.style.opacity = '1';
            if (!hasCustomPos) {
                widget.style.transform = 'translateY(-50%) scale(1)';
            } else {
                widget.style.transform = 'none';
            }
        });

        if (expandTimer) clearTimeout(expandTimer);
        expandTimer = setTimeout(() => {
            const isDoing = document.documentElement.classList.contains('znx-doing-questions');
            if (isDoing) {
                isTempExpanded = false;
                widget.style.opacity = '0';
                if (!hasCustomPos) {
                    widget.style.transform = 'translateY(-50%) scale(0.95)';
                } else {
                    widget.style.transform = 'none';
                }
                setTimeout(() => {
                    if (!isTempExpanded && document.documentElement.classList.contains('znx-doing-questions')) {
                        widget.style.display = 'none';
                    }
                }, 300);
            }
        }, durationMs);
    };

    widget.onmouseenter = () => {
        if (expandTimer) clearTimeout(expandTimer);
    };

    widget.onmouseleave = () => {
        const isDoing = document.documentElement.classList.contains('znx-doing-questions');
        if (isDoing && isTempExpanded) {
            window.showFullCountdownCard(3000);
        }
    };

    document.body.appendChild(widget);

    let countdownValues;
    let countdownBars;
    let countdownDark;

    function renderWidget() {
        const isDark = isDarkModeActive();
        const isDoing = document.documentElement.classList.contains('znx-doing-questions');

        // 做题界面且非主动点击展开状态时，隐藏侧边固定大卡片
        if (isDoing && !isTempExpanded) {
            widget.style.display = 'none';
            return;
        } else {
            widget.style.display = 'block';
            widget.style.opacity = '1';
        }

        const {
            daysLeft, h, m, s, todayRemainingRatio, weekExactDays, weekRemainingRatio,
            monthExactDays, monthRemainingRatio, todayDateStr
        } = getCountdownInfo();

        if (countdownDark !== isDark) {
            countdownDark = isDark;
            mountCountdownContent(isDark);
        }
        const values = [
            String(Math.max(daysLeft, 0)), todayDateStr, `${h}时 ${m}分 ${s}秒`,
            `${weekExactDays} 天`, `${monthExactDays} 天`
        ];
        values.forEach((value, index) => {
            const text = countdownValues[index];
            if (text.data !== value) text.data = value;
        });
        [todayRemainingRatio, weekRemainingRatio, monthRemainingRatio].forEach((ratio, index) => {
            const bar = countdownBars[index];
            const width = ratio.toFixed(1) + '%';
            if (bar.style.width !== width) bar.style.width = width;
        });
    }

    function mountCountdownContent(isDark) {
        widget.style.padding = '20px';
        widget.style.borderRadius = '20px';
        widget.style.background = isDark
            ? 'rgba(14, 14, 14, 0.6)'
            : 'rgba(255, 255, 255, 0.85)';
        widget.style.backdropFilter = 'blur(20px) saturate(180%)';
        widget.style.webkitBackdropFilter = 'blur(20px)';
        widget.style.border = isDark
            ? '1px solid rgba(255, 255, 255, 0.3)'
            : '1px solid rgba(255, 255, 255, 0.7)';
        widget.style.boxShadow = isDark
            ? '0 12px 36px rgba(0, 0, 0, 0.45)'
            : '0 12px 36px rgba(0, 0, 0, 0.12)';

        const bar = (label, color) => `
            <div style="margin-top:14px">
                <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:4px;color:${isDark ? '#e2e8f0' : '#334155'}">
                    <span>${label}</span>
                    <span data-znx-countdown-value style="color:${color};font-weight:800;"> </span>
                </div>
                <div style="width:100%;height:8px;background:rgba(0,0,0,0.12);border-radius:4px;overflow:hidden">
                    <div data-znx-countdown-bar style="height:100%;background:${color};transition:width 1s"></div>
                </div>
            </div>`;

        widget.innerHTML = `
            <div style="text-align:left">
                <h3 style="margin:0;font-size:16px;color:${isDark ? '#38bdf8' : '#1e3a8a'};font-weight:900;display:flex;align-items:center;gap:4px;">🔥 27考研倒计时</h3>
                <div style="font-size:36px;font-weight:900;color:#e11d48;line-height:1.1;margin-top:2px;text-shadow:0 2px 8px rgba(225,29,72,0.15)"><span data-znx-countdown-value> </span> <span style="font-size:15px;color:${isDark ? '#94a3b8' : '#64748b'};font-weight:700">天</span></div>
            </div>
            <div style="font-size:12px;color:${isDark ? '#cbd5e1' : '#475569'};font-weight:700;margin-top:6px;margin-bottom:8px;">📅 <span data-znx-countdown-value> </span></div>
            <hr style="border:none;border-top:1px dashed ${isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'};margin:10px 0">
            ${bar('今日剩余', '#3b82f6')}
            ${bar('本周剩余', '#10b981')}
            ${bar('本月剩余', '#8b5cf6')}
        `;
        countdownValues = Array.from(widget.querySelectorAll('[data-znx-countdown-value]'), element => element.firstChild);
        countdownBars = Array.from(widget.querySelectorAll('[data-znx-countdown-bar]'));
    }

    renderWidget();
    keepCardInViewport();
    setInterval(renderWidget, 1000);
}

export function createCountdownCapsule() {
    let isCapsuleExpanded = false;
    let capsuleTimer = null;

    function updateTimerCapsuleHTML() {
        const info = getCountdownInfo();
        const dark = isDarkModeActive();
        const renderKey = `${info.daysLeft}-${info.h}:${info.m}-${dark}-${isCapsuleExpanded}`;
        if (capsuleEl.getAttribute('data-znx-render-key') === renderKey) return;
        capsuleEl.setAttribute('data-znx-render-key', renderKey);

        if (!isCapsuleExpanded) {
            // 1. 紧凑胶囊态 (绝对定位在占位父节点上，z-index 99)
            capsuleEl.style.setProperty('position', 'absolute', 'important');
            capsuleEl.style.setProperty('top', '0', 'important');
            capsuleEl.style.setProperty('left', '0', 'important');
            capsuleEl.style.removeProperty('right');
            capsuleEl.style.setProperty('z-index', '99', 'important');
            capsuleEl.style.setProperty('transform-origin', 'top left', 'important');
            capsuleEl.style.setProperty('width', 'var(--znx-countdown-width, 176px)', 'important');
            capsuleEl.style.setProperty('height', '32px', 'important');
            capsuleEl.style.setProperty('min-height', '32px', 'important');
            capsuleEl.style.setProperty('padding', '4px 10px', 'important');
            capsuleEl.style.setProperty('border-radius', '12px', 'important');
            capsuleEl.style.setProperty('box-shadow', dark ? '0 4px 12px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)' : '0 4px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8)', 'important');

            const labelColor = dark ? '#e2e8f0' : '#0f172a';
            const numColor = dark ? '#38bdf8' : '#3b82f6';
            const remainingHours = parseInt(info.h, 10);

            capsuleEl.innerHTML = `
                <div style="display:flex;flex-direction:column;justify-content:space-between;width:100%;height:100%;box-sizing:border-box;">
                    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;width:100%;line-height:1.2;margin-top:1px;">
                        <span style="font-weight:900;color:#e11d48;font-size:12px;display:inline-flex;align-items:baseline;gap:2px;white-space:nowrap;font-variant-numeric:tabular-nums;">🔥 ${info.daysLeft > 0 ? info.daysLeft : 0} <span style="font-size:12px;color:${dark ? '#cbd5e1' : '#475569'};font-weight:700">天</span></span>
                        <span style="font-size:12px;font-weight:700;color:${labelColor};display:inline-flex;align-items:baseline;gap:2px;white-space:nowrap;">今日剩余 <span style="font-size:12px;font-weight:900;color:${numColor};font-variant-numeric:tabular-nums;">${remainingHours}h${info.m}m</span></span>
                    </div>
                    <div style="width:100%;height:3px;background:${dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'};border-radius:2px;overflow:hidden;margin-bottom:1px;">
                        <div style="width:${info.todayRemainingRatio.toFixed(1)}%;height:100%;background:linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%);border-radius:2px;transition:width 0.8s ease-in-out;"></div>
                    </div>
                </div>
            `;
        } else {
            // 2. 就地形变放大态 (向右下方直接对角线弹性展开，提升至 z-index 99999)
            capsuleEl.style.setProperty('position', 'absolute', 'important');
            capsuleEl.style.setProperty('top', '0', 'important');
            capsuleEl.style.setProperty('left', 'var(--znx-countdown-expanded-left, 0)', 'important');
            capsuleEl.style.setProperty('right', 'var(--znx-countdown-expanded-right, auto)', 'important');
            capsuleEl.style.setProperty('z-index', '99999', 'important');
            capsuleEl.style.setProperty('transform-origin', 'top left', 'important');
            capsuleEl.style.setProperty('width', 'var(--znx-countdown-expanded-width, 250px)', 'important');
            capsuleEl.style.setProperty('min-height', '215px', 'important');
            capsuleEl.style.setProperty('height', 'auto', 'important');
            capsuleEl.style.setProperty('padding', '16px', 'important');
            capsuleEl.style.setProperty('border-radius', '16px', 'important');
            capsuleEl.style.setProperty('box-shadow', dark ? '0 16px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3)' : '0 16px 40px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.9)', 'important');

            const bar = (label, value, ratio, color) => `
                <div style="margin-top:10px">
                    <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-bottom:3px;color:${dark ? '#e2e8f0' : '#334155'}">
                        <span>${label}</span>
                        <span style="color:${color};font-weight:800;">${value}</span>
                    </div>
                    <div style="width:100%;height:6px;background:rgba(0,0,0,0.12);border-radius:3px;overflow:hidden">
                        <div style="width:${ratio.toFixed(1)}%;height:100%;background:${color};transition:width 1s"></div>
                    </div>
                </div>`;

            capsuleEl.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;width:100%;">
                    <h4 style="margin:0;font-size:14px;color:${dark ? '#38bdf8' : '#1e3a8a'};font-weight:900;">🔥 27考研倒计时</h4>
                    <span id="znx-close-capsule-btn" style="font-size:11px;color:${dark ? '#94a3b8' : '#64748b'};cursor:pointer;padding:2px 6px;border-radius:8px;background:rgba(0,0,0,0.06)">收起 ➖</span>
                </div>
                <div style="font-size:28px;font-weight:900;color:#e11d48;line-height:1;margin-bottom:4px;">${info.daysLeft > 0 ? info.daysLeft : 0} <span style="font-size:13px;color:${dark ? '#94a3b8' : '#64748b'};font-weight:700">天</span></div>
                <div style="font-size:11px;color:${dark ? '#cbd5e1' : '#475569'};font-weight:700;">📅 ${info.todayDateStr}</div>
                <hr style="border:none;border-top:1px dashed ${dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'};margin:8px 0;width:100%;">
                ${bar('今日剩余', info.h+'时 '+info.m+'分 '+info.s+'秒', info.todayRemainingRatio, '#3b82f6')}
                ${bar('本周剩余', info.weekExactDays+' 天', info.weekRemainingRatio, '#10b981')}
                ${bar('本月剩余', info.monthExactDays+' 天', info.monthRemainingRatio, '#8b5cf6')}
            `;

            const closeBtn = capsuleEl.querySelector('#znx-close-capsule-btn');
            if (closeBtn) {
                closeBtn.onclick = (ev) => {
                    ev.stopPropagation();
                    collapseCapsule();
                };
            }
        }

    }

    function closeCapsuleOnOutsidePress(event) {
        if (!timerWrapper.contains(event.target)) collapseCapsule();
    }

    function expandCapsule() {
        isCapsuleExpanded = true;
        document.addEventListener('pointerdown', closeCapsuleOnOutsidePress, true);
        updateTimerCapsuleHTML();
        clearTimeout(capsuleTimer);
        capsuleTimer = setTimeout(collapseCapsule, 5000);
    }

    function dispose() {
        document.removeEventListener('pointerdown', closeCapsuleOnOutsidePress, true);
        clearTimeout(capsuleTimer);
    }

    function collapseCapsule() {
        isCapsuleExpanded = false;
        dispose();
        updateTimerCapsuleHTML();
    }

    const timerWrapper = document.createElement('div');
    timerWrapper.id = 'znx-doing-countdown-wrapper';
    timerWrapper.style.cssText = `
        position: relative !important;
        min-width: var(--znx-countdown-min-width, 168px) !important;
        height: 32px !important;
        flex: 1 1 auto !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
    `;

    const capsuleEl = document.createElement('div');
    capsuleEl.id = 'znx-doing-countdown-btn';
    capsuleEl.title = '点击展开/收起考研倒计时卡片 (闲置5秒自动收回)';
    capsuleEl.style.cssText = getQuestionToolCapsuleStyle() + `
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
        z-index: 99 !important;
        flex-direction: column !important;
        justify-content: center !important;
    `;

    capsuleEl.onmouseover = () => {
        if (isCapsuleExpanded && capsuleTimer) {
            clearTimeout(capsuleTimer);
        } else if (!isCapsuleExpanded) {
            const dark = isDarkModeActive();
            capsuleEl.style.setProperty('transform', 'translateY(-1px)', 'important');
            capsuleEl.style.setProperty('border-color', dark ? 'rgba(56, 189, 248, 0.8)' : 'rgba(56, 189, 248, 0.6)', 'important');
        }
    };

    capsuleEl.onmouseout = () => {
        if (isCapsuleExpanded) {
            if (capsuleTimer) clearTimeout(capsuleTimer);
            capsuleTimer = setTimeout(() => collapseCapsule(), 3000);
        } else {
            capsuleEl.style.setProperty('transform', 'none', 'important');
            capsuleEl.style.setProperty('border-color', isDarkModeActive() ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 255, 255, 0.75)', 'important');
        }
    };

    capsuleEl.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isCapsuleExpanded) {
            expandCapsule();
        } else {
            collapseCapsule();
        }
    };

    timerWrapper.appendChild(capsuleEl);

    return { element: timerWrapper, update: updateTimerCapsuleHTML, dispose };
}
