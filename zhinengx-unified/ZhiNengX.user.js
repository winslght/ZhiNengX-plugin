// ==UserScript==
// @name          知能行考研数学-增强插件
// @namespace     http://tampermonkey.net/
// @version       10.0.1-beta.1
// @description   知能行视觉美化、答题快捷键、题目与解析复制、诊断报告导出与数据图表
// @author        winslght
// @license       MIT
// @icon          https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/main/icon.png
// @match         https://app.bestzixue.com/*
// @run-at        document-start
// @grant         none
// @updateURL     https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/beta/zhinengx-unified/ZhiNengX.user.js
// @downloadURL   https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/beta/zhinengx-unified/ZhiNengX.user.js
// ==/UserScript==
(() => {
  // build-metadata:znx:build
  var znx_build_default = null;

  // src/site/appearance.js
  function isDarkModeActive() {
    return document.documentElement.hasAttribute("data-darkreader-scheme") || document.documentElement.classList.contains("darkreader") || !!document.querySelector('meta[name="darkreader-theme"]');
  }
  var darkModeListeners = /* @__PURE__ */ new Set();
  var darkModeObserver;
  var wasDark;
  function observeDarkMode(listener) {
    darkModeListeners.add(listener);
    if (!darkModeObserver) {
      wasDark = isDarkModeActive();
      darkModeObserver = new MutationObserver(() => {
        const isDark = isDarkModeActive();
        if (isDark === wasDark) return;
        wasDark = isDark;
        darkModeListeners.forEach((callback) => callback(isDark));
      });
      darkModeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-darkreader-scheme", "class"]
      });
      if (document.head) darkModeObserver.observe(document.head, { childList: true });
    }
    return () => {
      darkModeListeners.delete(listener);
      if (darkModeListeners.size) return;
      darkModeObserver.disconnect();
      darkModeObserver = void 0;
    };
  }

  // src/shared/clipboard.js
  var showModalCopy = (text, subject) => {
    let modal = document.getElementById("znx-copy-modal");
    if (modal) modal.remove();
    const isDark = isDarkModeActive();
    modal = document.createElement("div");
    modal.id = "znx-copy-modal";
    const maskBg = isDark ? "rgba(15, 23, 42, 0.65)" : "rgba(15, 23, 42, 0.35)";
    const cardBg = isDark ? "linear-gradient(135deg, rgba(15, 23, 42, 0.85) 0%, rgba(30, 41, 59, 0.75) 100%)" : "linear-gradient(135deg, rgba(255, 255, 255, 0.85) 0%, rgba(240, 244, 248, 0.75) 100%)";
    const cardBorder = isDark ? "rgba(56, 189, 248, 0.35)" : "rgba(255, 255, 255, 0.6)";
    const cardShadow = isDark ? "0 24px 48px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.2)" : "0 24px 48px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.8)";
    const titleColor = isDark ? "#38bdf8" : "#0f172a";
    const areaBg = isDark ? "rgba(2, 6, 23, 0.7)" : "rgba(255, 255, 255, 0.6)";
    const areaColor = isDark ? "#f8fafc" : "#0f172a";
    const areaBorder = isDark ? "rgba(56, 189, 248, 0.2)" : "rgba(0, 0, 0, 0.12)";
    modal.style.cssText = `position:fixed;top:0;left:0;width:100vw;height:100vh;background:${maskBg};backdrop-filter:blur(12px) saturate(160%);-webkit-backdrop-filter:blur(12px);z-index:999999;display:flex;align-items:center;justify-content:center;padding:20px;transition:opacity 0.25s ease;`;
    modal.innerHTML = `
        <div style="background:${cardBg};backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid ${cardBorder};border-radius:20px;padding:24px;width:100%;max-width:560px;box-shadow:${cardShadow};color:${areaColor};">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                <h4 style="margin:0;font-size:15px;font-weight:700;color:${titleColor};display:flex;align-items:center;gap:6px;">📋 请按 Ctrl+C 复制题目内容</h4>
                <button id="znx-modal-close-btn" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);border-radius:50%;width:28px;height:28px;color:${titleColor};font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.2s ease;">✕</button>
            </div>
            <textarea readonly style="width:100%;height:230px;background:${areaBg};border:1px solid ${areaBorder};border-radius:12px;color:${areaColor};padding:12px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:13px;line-height:1.6;resize:none;outline:none;box-shadow:inset 0 2px 6px rgba(0,0,0,0.1);"></textarea>
        </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector("h4").textContent = "请按 Ctrl+C 复制" + subject;
    const ta = modal.querySelector("textarea");
    ta.value = text;
    ta.select();
    modal.querySelector("#znx-modal-close-btn").onclick = () => modal.remove();
    modal.onclick = (e) => {
      if (e.target === modal) modal.remove();
    };
  };
  async function copyText(text, subject) {
    try {
      if (window.isSecureContext && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
    }
    const textArea = document.createElement("textarea");
    let successful = false;
    try {
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "-9999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      successful = document.execCommand("copy");
    } catch {
    } finally {
      textArea.remove();
    }
    if (!successful) showModalCopy(text, subject);
    return successful;
  }

  // src/dev-badge.js
  function injectDevVersionBadge({ version, modifiedAt }) {
    if (document.getElementById("znx-dev-watermark")) return;
    const badge = document.createElement("div");
    badge.id = "znx-dev-watermark";
    badge.title = "知能行 0-Push 本地开发调试模式 - 点击可一键复制当前碎版本号";
    badge.style.cssText = "position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:999999;background:rgba(15,23,42,0.85);backdrop-filter:blur(12px) saturate(180%);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(56,189,248,0.4);border-radius:20px;padding:4px 14px;font-size:11px;font-weight:700;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;color:#38bdf8;box-shadow:0 4px 14px rgba(0,0,0,0.25),0 0 10px rgba(56,189,248,0.15);cursor:pointer;user-select:none;transition:all 0.2s ease;display:flex;align-items:center;gap:6px;letter-spacing:0.5px;";
    badge.innerHTML = `<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 6px #38bdf8;animation:znxPulse 1.5s infinite"></span><span>🛠️ DEV <span style="color:#f43f5e;font-weight:800">v${version}</span> | 本地直加载模式 | 修改于 ${modifiedAt}</span>`;
    const style = document.createElement("style");
    style.innerHTML = `@keyframes znxPulse{0%{opacity:0.4;transform:scale(0.9)}50%{opacity:1;transform:scale(1.2)}100%{opacity:0.4;transform:scale(0.9)}}#znx-dev-watermark:hover{background:rgba(15,23,42,0.95) !important;border-color:rgba(56,189,248,0.8) !important;transform:translateX(-50%) translateY(-2px) !important;box-shadow:0 6px 18px rgba(0,0,0,0.35),0 0 14px rgba(56,189,248,0.3) !important}`;
    document.head.appendChild(style);
    badge.onclick = async () => {
      if (!await copyText(`v${version}`, "版本号")) return;
      const oldHTML = badge.innerHTML;
      badge.innerHTML = `<span style="color:#10b981">✓ 已复制版本号 v${version}</span>`;
      setTimeout(() => {
        badge.innerHTML = oldHTML;
      }, 1500);
    };
    document.body.appendChild(badge);
  }

  // src/shared/dom-ready.js
  function onDomReady(mount) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    } else {
      mount();
    }
  }

  // src/shared/settings.js
  var STORAGE_KEY = "znx_beautifier_settings";
  var defaults = Object.freeze({
    showWaifu: true,
    showWallpaper: true,
    showConfetti: true,
    playSound: true
  });
  function createSettings() {
    const values = { ...defaults };
    const subscribers = /* @__PURE__ */ new Map();
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      for (const key of Object.keys(defaults)) {
        if (typeof stored?.[key] === "boolean") values[key] = stored[key];
      }
    } catch {
    }
    return {
      get(key) {
        return values[key];
      },
      set(key, value) {
        if (!Object.hasOwn(defaults, key) || typeof value !== "boolean" || values[key] === value) return;
        values[key] = value;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
        } catch {
        }
        subscribers.get(key)?.forEach((listener) => listener(value));
      },
      subscribe(key, listener) {
        if (!subscribers.has(key)) subscribers.set(key, /* @__PURE__ */ new Set());
        const listeners = subscribers.get(key);
        listeners.add(listener);
        return () => listeners.delete(listener);
      }
    };
  }

  // src/site/training.js
  var INACTIVE_SCOPE_SELECTOR = '[aria-hidden="true"], [hidden], [inert]';
  var QUESTION_CARD_SELECTOR = '.jumbotron, div[class*="jumbotron"]';
  var QUESTION_STEM_SELECTOR = 'div[name="ProblemItemElement"], div[class*="ProblemItem"]';
  var QUESTION_FOOTER_SELECTOR = "._3U8rukG01KIWMj1lwvUwjq, ._3o6JR3i2OgvQiLQ1EHnFmQ, ._255o8TXkq5lm9O2fXXei4W";
  var QUESTION_STEPS = [
    { ids: /* @__PURE__ */ new Set(["checkAnswerButton", "submitButton"]), labels: /* @__PURE__ */ new Set(["提交答案"]) },
    { ids: /* @__PURE__ */ new Set(["continueButton", "tryAgainButton", "retryButton"]), labels: /* @__PURE__ */ new Set(["继续", "再试一次", "下一题", "下一步"]) },
    { ids: /* @__PURE__ */ new Set(["solutionButton"]), labels: /* @__PURE__ */ new Set(["查看题解", "显示答案", "想看答案"]) }
  ];
  var QUESTION_ACTION_LABELS = new Set(QUESTION_STEPS.slice(0, 2).flatMap((step) => [...step.labels]));
  var CHOICE_INPUT_SELECTOR = 'input[name="choice"][type="radio"], input[name="choice"][type="checkbox"]';
  function isVisibleElement(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
  }
  function findQuestionInteractionContext() {
    const contextSelectors = [
      'div[name="ProblemItemElement"]',
      'div[class*="ProblemItem"]',
      ".jumbotron",
      'div[class*="jumbotron"]',
      'div[class*="_3WnwfR"]'
    ];
    const questionControlSelector = [
      'label[id^="choiceButton"]',
      'label[name="choiceButton"]',
      'input[name="choice"]',
      'input[type="radio"]',
      'input[type="checkbox"]',
      'input[type="text"]',
      'input[type="number"]',
      "textarea"
    ].join(", ");
    for (const selector of contextSelectors) {
      const contexts = Array.from(document.querySelectorAll(selector));
      const activeContext = contexts.find((context) => {
        if (!isVisibleElement(context)) return false;
        return Array.from(context.querySelectorAll(questionControlSelector)).some(isVisibleElement);
      });
      if (activeContext) return activeContext;
    }
    return null;
  }
  function isAvailableAction(button) {
    return !!button && !button.matches(':disabled, [aria-disabled="true"], .disabled') && !button.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(button);
  }
  function getUncoveredControlRect(control) {
    const rect = control?.getBoundingClientRect();
    if (!rect) return null;
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return hit && control.contains(hit) ? rect : null;
  }
  function getActionLabel(button) {
    const labelIds = button.getAttribute("aria-labelledby")?.trim().split(/\s+/) || [];
    const referencedLabel = labelIds.map((id) => document.getElementById(id)?.textContent || "").join(" ").trim();
    return (referencedLabel || button.getAttribute("aria-label") || button.textContent.trim() || (button.tagName === "INPUT" ? button.value : "") || button.title || "").trim();
  }
  function isHomeTrainingRoute() {
    return /^\/(?:module\/?)?$/.test(location.pathname);
  }
  function findHomeTrainingAction() {
    if (!isHomeTrainingRoute()) return null;
    const tab = document.querySelector('#root #modulePageTabs训练[aria-selected="true"]');
    if (!isAvailableAction(tab)) return null;
    const entryLabel = /^(?:下一个突破口|(?:开始|进入|继续)(?:专项)?(?:训练|测试|刷题|做题))$/;
    const entries = Array.from(document.querySelectorAll("#root #bottomButton .MuiButtonGroup-root > button")).filter((button) => entryLabel.test(getActionLabel(button)) && isAvailableAction(button));
    return entries.length === 1 && getUncoveredControlRect(entries[0]) ? entries[0] : null;
  }
  function markTrainingTaskSurfaces() {
    const shells = /* @__PURE__ */ new Set();
    const reviewSurfaces = { shell: /* @__PURE__ */ new Set(), card: /* @__PURE__ */ new Set(), actions: /* @__PURE__ */ new Set() };
    document.querySelectorAll("#root .ItuNqoKx0AHwZ4oyhli0G").forEach((card) => {
      const content = card.querySelector("._3UKrdsn_MVrVP3ikIA3KeJ");
      const matches = !!content && /理解归纳在笔记里/.test(content.textContent);
      card.toggleAttribute("data-znx-training-recap-card", matches);
      const shell = card.closest("._1OqlLiE-C2ze43rNGNzdNy");
      if (matches && shell) shells.add(shell);
      if (!shell || !/再不复习就忘了\s*[！!]\s*综合测试/.test(content?.textContent || "")) return;
      const actions = shell.querySelector(":scope > ._1GH8uYjRPopnGvvZ8xKt-g");
      if (!Array.from(actions?.querySelectorAll("button") || []).some((button) => button.textContent.trim() === "元气满满")) return;
      reviewSurfaces.shell.add(shell);
      reviewSurfaces.card.add(card);
      reviewSurfaces.actions.add(actions);
    });
    for (const [surface, nodes] of Object.entries(reviewSurfaces)) {
      const attribute = "data-znx-review-test-" + surface;
      document.querySelectorAll("[" + attribute + "]").forEach((el) => {
        if (!nodes.has(el)) el.removeAttribute(attribute);
      });
      nodes.forEach((el) => {
        if (!el.hasAttribute(attribute)) el.setAttribute(attribute, "");
      });
    }
    document.querySelectorAll("[data-znx-training-recap-shell]").forEach((shell) => {
      if (!shells.has(shell)) shell.removeAttribute("data-znx-training-recap-shell");
    });
    shells.forEach((shell) => shell.setAttribute("data-znx-training-recap-shell", ""));
    document.querySelectorAll('.MuiDialog-paper[role="dialog"]').forEach((dialog) => {
      const content = dialog.querySelector(".MuiDialogContent-root");
      const title = dialog.querySelector(".MuiDialogTitle-root");
      const badge = !!dialog.querySelector("#badgePageCloseIcon") && /成功攻克突破口/.test(content?.textContent || "");
      const notes = /学长建议[：:]如何[作做]笔记/.test(title?.textContent || "");
      dialog.toggleAttribute("data-znx-training-task-dialog", badge || notes);
    });
  }
  function setupTrainingSurfaceObserver() {
    let frame = null;
    const observer = new MutationObserver(() => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        markTrainingTaskSurfaces();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    markTrainingTaskSurfaces();
  }
  function setupQuestionModeObserver(onModeChange) {
    const checkMode = () => {
      const isDoing = !!findQuestionInteractionContext();
      document.documentElement.classList.toggle("znx-doing-questions", isDoing);
      onModeChange?.(isDoing);
    };
    new MutationObserver(checkMode).observe(document.body, { childList: true, subtree: true });
    checkMode();
  }

  // src/site/question-tools.js
  var TOOLBAR_STYLES = `
    #znx-problem-tools-bar {
        min-height: 32px !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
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
    }
`;
  function getQuestionToolCapsuleStyle() {
    const dark = isDarkModeActive();
    return `
        background: ${dark ? "linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.72) 100%)" : "linear-gradient(135deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0.45) 100%)"} !important;
        backdrop-filter: blur(12px) saturate(180%) !important;
        -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
        border: 1px solid ${dark ? "rgba(56, 189, 248, 0.45)" : "rgba(255, 255, 255, 0.75)"} !important;
        border-radius: 12px !important;
        padding: 4px 12px !important;
        font-size: 12px !important;
        font-weight: 800 !important;
        color: ${dark ? "#38bdf8" : "#1e293b"} !important;
        box-shadow: ${dark ? "0 4px 12px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)" : "0 4px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8)"} !important;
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
    return document.querySelector('div[name="ProblemItemElement"]') || document.querySelector('div[class*="_3saCwwTEZwjVS61OHwIkcP"]') || document.querySelector(".jumbotron") || document.querySelector('div[class*="jumbotron"]') || document.querySelector('div[class*="_3WnwfR"]');
  }
  function makeToolBar() {
    const toolsBar = document.createElement("div");
    toolsBar.id = "znx-problem-tools-bar";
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
  function setupQuestionTools({ createCopyButton, updateSolutionCopyButtons, createCountdownCapsule: createCountdownCapsule2 }) {
    const style = document.createElement("style");
    style.id = "znx-question-tools-style";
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
      const isDoing = document.documentElement.classList.contains("znx-doing-questions");
      const problemCard = isDoing ? getProblemToolCard() : null;
      if (!problemCard) {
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
      if (createCountdownCapsule2) {
        countdown = createCountdownCapsule2();
        toolsBar.appendChild(countdown.element);
        countdown.update();
      }
      const targetHeader = problemCard.querySelector('div[class*="_3r5idY"]') || problemCard.firstElementChild || problemCard;
      targetHeader.insertBefore(toolsBar, targetHeader.firstChild);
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
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }
    observe();
    scheduleUpdate();
    setTimeout(scheduleUpdate, 100);
    setTimeout(scheduleUpdate, 300);
  }

  // src/features/audio-feedback.js
  function createAudioFeedback() {
    let audioContext;
    function getAudioContext() {
      audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => {
      });
      return audioContext;
    }
    function playClick() {
      const context = getAudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(800, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(300, context.currentTime + 0.1);
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.1);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.1);
    }
    function playSuccess() {
      const context = getAudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(523.25, context.currentTime);
      oscillator.frequency.setValueAtTime(659.25, context.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(783.99, context.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, context.currentTime);
      gain.gain.linearRampToValueAtTime(0, context.currentTime + 0.5);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.5);
    }
    return { playClick, playSuccess };
  }

  // src/features/confetti.js
  function mountConfetti(settings) {
    function load() {
      if (!settings.get("showConfetti") || typeof window.confetti === "function" || document.getElementById("confetti-script")) return;
      const script = document.createElement("script");
      script.id = "confetti-script";
      script.src = "https://cdn.jsdelivr.net/npm/canvas-confetti@1.5.1/dist/confetti.browser.min.js";
      script.addEventListener("error", () => script.remove(), { once: true });
      document.head.appendChild(script);
    }
    function play(button) {
      if (typeof window.confetti !== "function") return;
      const bounds = button.getBoundingClientRect();
      window.confetti({
        particleCount: 150,
        spread: 80,
        origin: {
          x: (bounds.left + bounds.right) / 2 / window.innerWidth,
          y: (bounds.top + bounds.bottom) / 2 / window.innerHeight
        },
        colors: ["#26ccff", "#a25afd", "#ff5e7e", "#88ff5a", "#fcff42"]
      });
    }
    settings.subscribe("showConfetti", load);
    return { load, play };
  }

  // src/features/feedback.js
  var successKeywords = ["我的答案正确", "完全会做", "太简单", "掌握了", "消灭", "做对了", "答对", "已掌握", "满分", "下一个突破口"];
  function isSuccessButton(button) {
    const text = (button.innerText || button.textContent || "").trim();
    const isSuccessAction = successKeywords.some((keyword) => text.includes(keyword));
    const isNextAction = text === "继续" || text.includes("下一题");
    if (!isSuccessAction && !isNextAction) return false;
    const pageText = document.body.innerText || "";
    if (["答案错误", "再试一次", "超时", "做不出来"].some((keyword) => pageText.includes(keyword)) || text.includes("再试一次")) return false;
    return isSuccessAction || isNextAction && (pageText.includes("答案正确") || Boolean(document.getElementById("FootcontentYes")));
  }
  function playSound(play) {
    try {
      play();
    } catch {
    }
  }
  function mountFeedback(settings, { audio, confetti }) {
    document.addEventListener("click", (event) => {
      if (!event.isTrusted) return;
      const soundEnabled = settings.get("playSound");
      const confettiEnabled = settings.get("showConfetti");
      if (!soundEnabled && !confettiEnabled) return;
      const target = event.target;
      const button = target?.closest?.("button") || target?.closest?.(".MuiButtonBase-root") || target?.closest?.(".btn");
      if (!button) return;
      if (soundEnabled) playSound(audio.playClick);
      if (!isSuccessButton(button)) return;
      if (soundEnabled) playSound(audio.playSuccess);
      if (confettiEnabled) confetti.play(button);
    });
  }

  // src/features/glass-theme.js
  function generateBaseCSS() {
    const isDark = isDarkModeActive();
    const glassRgb = isDark ? "14, 14, 14" : "255, 255, 255";
    const tabText = isDark ? "#eee" : "#444";
    return `
        :root {
            --znx-glass-rgb: ${glassRgb};
            --znx-tab-text: ${tabText};
        }

        /* 全局透明化 */
        #root, #root > div, #root > div > div { background: transparent !important; }
        body { background-color: transparent !important; }

        /* A. 顶部导航栏 (opacity: 0.35, blur: 10px) */
        html body #root .MuiAppBar-root {
            background: rgba(${glassRgb}, ${isDark ? "0.5" : "0.35"}) !important;
            backdrop-filter: blur(10px) saturate(140%) !important;
            -webkit-backdrop-filter: blur(10px) saturate(140%) !important;
            border: none !important;
            box-shadow: 0 2px 16px rgba(0,0,0,0.08) !important;
        }
        html body #root .MuiAppBar-root .MuiButton-label,
        html body #root .MuiAppBar-root .MuiTab-wrapper,
        html body #root .MuiAppBar-root .MuiToolbar-root span,
        html body #root .MuiAppBar-root .MuiToolbar-root a span {
            color: var(--znx-tab-text) !important;
        }

        /* 进度条最高优先级保真防护 (防止对话框/成就卡片内的等级进度条被毛玻璃规则覆盖) */
        .MuiLinearProgress-root,
        .MuiLinearProgress-bar,
        div[class*="MuiLinearProgress"],
        div[class*="LinearProgress"],
        div[class*="linearProgress"],
        div[class*="progressbar"],
        div[class*="progressBar"],
        div[class*="ProgressBar"],
        div[role="progressbar"],
        div[aria-valuenow],
        div[style*="height: 16px"], div[style*="height:16px"],
        div[style*="height: 14px"], div[style*="height:14px"],
        div[style*="height: 12px"], div[style*="height:12px"],
        div[style*="height: 10px"], div[style*="height:10px"],
        div[style*="height: 8px"],  div[style*="height:8px"] {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
        }

        /* 训练成果与阶段过渡卡片：按脚本标记恢复原生填充和分层毛玻璃 */
        [data-znx-training-progress-root] {
            background: rgba(0, 0, 0, 0.12) !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
            overflow: hidden !important;
        }
        [data-znx-training-progress-fill] {
            background: var(--znx-training-progress-fill) !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
        }
        [data-znx-training-transition-card] {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            border-radius: 12px !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06) !important;
        }
        /* 成功内容与底部操作栏共用外层毛玻璃，避免叠加底色。 */
        [data-znx-training-success-row],
        [data-znx-training-success-actions],
        [data-znx-training-overview-surface] {
            background: transparent !important;
        }

        .MuiLinearProgress-bar,
        div[class*="MuiLinearProgress"] > div,
        div[class*="LinearProgress"] > div,
        div[class*="progressBar"] > div,
        div[class*="ProgressBar"] > div,
        div[role="progressbar"] > div,
        div[aria-valuenow] > div,
        div[style*="height: 16px"] > div, div[style*="height:16px"] > div,
        div[style*="height: 14px"] > div, div[style*="height:14px"] > div,
        div[style*="height: 12px"] > div, div[style*="height:12px"] > div {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            opacity: 1 !important;
            visibility: visible !important;
        }

        /* F. 做题界面顶部工具栏 (opacity: 0.85, blur: 15px) */
        div[class*="_3WnwfR"],
        div[class*="_3r5idY"] {
            background: rgba(${isDark ? "14, 14, 14" : "255, 255, 255"}, ${isDark ? "0.5" : "0.85"}) !important;
            backdrop-filter: blur(${isDark ? "10px" : "15px"}) !important;
            -webkit-backdrop-filter: blur(${isDark ? "10px" : "15px"}) !important;
            border: none !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
        }

        /* 做题状态下淡隐底部蓝色导航条 */
        html.znx-doing-questions #navigation-pills,
        html.znx-doing-questions #moduleHeader,
        html.znx-doing-questions .MuiTabs-root {
            opacity: 0 !important;
            pointer-events: none !important;
            transition: opacity 0.2s ease !important;
        }

        /* GPU 硬件加速 */
        html body #root .MuiAppBar-root,
        .MuiPaper-root:not(.MuiAppBar-root):not(.MuiDialog-paper),
        .jumbotron,
        div[class*="_3WnwfR"],
        div[class*="_3r5idY"] {
            transform: translateZ(0);
            will-change: backdrop-filter, transform;
        }

        /* B. 全站内容卡片 Surface 统一毛玻璃 Token (透光度 0.5, 高斯模糊 10px) */
        html.znx-doing-questions label[name="choiceButton"][style*="background-color: rgb(255, 255, 255)"]:has(> input[name="choice"]:not(:checked)),
        .jumbotron,
        div[class*="jumbotron"],
        .MuiPaper-root:not(.MuiAppBar-root):not(.MuiDialog-paper):not(.MuiPopover-paper),
        div[id*="weaknessDisplayContainer"],
        div[id*="DisplayContainer"],
        div[id*="displayContainer"],
        div[style*="background-color: white"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]),
        div[style*="background-color: rgb(255, 255, 255)"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]),
        div[style*="background-color: antiquewhite"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]),
        div[style*="background: antiquewhite"]:not([style*="url"]):not([id^="znx-anime"]):not([id*="waifu"]):not([id*="live2d"]):not([style*="height: 16px"]):not([style*="height: 14px"]):not([style*="height: 12px"]):not([style*="height: 10px"]):not([style*="height: 8px"]) {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 12px !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
        }

        /* 判题锁定后，普通选项保留与题干一致的毛玻璃叠加效果。 */
        html.znx-doing-questions label.disabled[name="choiceButton"][style*="background-color: rgb(255, 255, 255)"]:has(> input[name="choice"]:not(:checked)) {
            opacity: 1 !important;
        }

        #navigation-pills[data-znx-account-settings-glass] {
            background: rgba(${glassRgb}, 0.72) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 12px;
        }

        /* C. 复习提要与弹窗内卡片/标题块专属 0.3 通透度 Token */
        div[class*="_1WPKAzobBNGZO4ntJOK2Fy"],
        .MuiDialogContent-root h2[style*="background-color"],
        .MuiDialogContent-root div[style*="background-color"],
        div[style*="background-color: rgb(235, 235, 235)"],
        div[style*="background-color: #ebebeb"],
        h2[style*="background-color: rgb(235, 235, 235)"],
        h2[style*="background-color: #ebebeb"] {
            background: rgba(${glassRgb}, 0.3) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 8px !important;
            border: 1px solid rgba(255, 255, 255, 0.25) !important;
        }

        /* D. 弹窗/对话框 (opacity: 0.8, blur: 20px) */
        .MuiDialog-paper {
            background: rgba(${glassRgb}, 0.8) !important;
            backdrop-filter: blur(20px) !important;
            -webkit-backdrop-filter: blur(20px) !important;
        }
        .MuiDialog-paper[data-znx-finish-test-dialog] {
            background: rgba(${glassRgb}, 0.65) !important;
        }

        /* 本轮训练归纳卡与成果/笔记弹窗：让壁纸透过指定表面。 */
        #root [data-znx-training-recap-shell],
        #root [data-znx-review-test-shell] {
            background: transparent !important;
        }
        #root [data-znx-review-test-shell] {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            transform: none !important;
        }
        #root [data-znx-training-recap-card],
        #root [data-znx-review-test-card],
        #root [data-znx-review-test-actions] {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            border-radius: 12px !important;
        }
        .MuiDialog-paper[data-znx-training-task-dialog] {
            background: rgba(${glassRgb}, 0.65) !important;
            backdrop-filter: blur(20px) !important;
            -webkit-backdrop-filter: blur(20px) !important;
        }
        .MuiDialog-paper[data-znx-training-task-dialog] > .MuiDialogTitle-root,
        .MuiDialog-paper[data-znx-training-task-dialog] > .MuiDialogContent-root,
        .MuiDialog-paper[data-znx-training-task-dialog] > .MuiDialogActions-root {
            background: transparent !important;
        }

        /* E. 做题面板 Bootstrap (opacity: 0.5, blur: 10px) */
        .jumbotron {
            background: rgba(${glassRgb}, 0.5) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 12px !important;
            border: 1px solid rgba(255, 255, 255, 0.3) !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important;
        }


        /* 按钮与其他例外 */
        .MuiButtonBase-root, .btn { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .MuiTabs-indicator { background-color: #1a73e8 !important; }
        footer { background: transparent !important; }


        /* G. 做题底栏做对/做错毛玻璃 (opacity: 0.4, blur: 8px) */
        html.znx-doing-questions [data-znx-result="correct"] {
            background: rgba(34, 197, 94, 0.4) !important;
            backdrop-filter: blur(8px) saturate(140%) !important;
            -webkit-backdrop-filter: blur(8px) saturate(140%) !important;
            border-top: 1.5px solid rgba(34, 197, 94, 0.8) !important;
            box-shadow: 0 -4px 20px rgba(34, 197, 94, 0.25), inset 0 0 15px rgba(255, 255, 255, 0.3) !important;
            transition: background 0.2s ease !important;
        }
        html.znx-doing-questions [data-znx-result="wrong"] {
            background: rgba(239, 68, 68, 0.4) !important;
            backdrop-filter: blur(8px) saturate(140%) !important;
            -webkit-backdrop-filter: blur(8px) saturate(140%) !important;
            border-top: 1.5px solid rgba(239, 68, 68, 0.8) !important;
            box-shadow: 0 -4px 20px rgba(239, 68, 68, 0.25), inset 0 0 15px rgba(255, 255, 255, 0.3) !important;
            transition: background 0.2s ease !important;
        }
        html.znx-doing-questions [data-znx-result] div {
            background: transparent !important;
            box-shadow: none !important;
        }
    `;
  }
  function mountGlassTheme() {
    const style = document.createElement("style");
    style.id = "znx-glass-style";
    document.head.appendChild(style);
    const updateStyle = () => {
      style.textContent = generateBaseCSS();
    };
    updateStyle();
    observeDarkMode(updateStyle);
    const processedClasses = /* @__PURE__ */ new Set();
    const excludedClasses = /* @__PURE__ */ new Set();
    let isProcessingScheduled = false;
    function processDynamicJssClasses() {
      isProcessingScheduled = false;
      const root = document.getElementById("root");
      if (!root) return;
      const appBar = document.querySelector(".MuiAppBar-root");
      const candidateDivs = root.querySelectorAll('div[class*="jss"]:not(.MuiPaper-root):not([data-znx-checked]), div[class^="_"]:not(.MuiPaper-root):not([data-znx-checked]), div[class*=" _"]:not(.MuiPaper-root):not([data-znx-checked])');
      const isDark = isDarkModeActive();
      const glassRgb = isDark ? "14, 14, 14" : "255, 255, 255";
      candidateDivs.forEach((el) => {
        el.setAttribute("data-znx-checked", "1");
        if (el.closest('[id*="waifu"], [id*="live2d"], [id*="landlord"], [class*="waifu"], [class*="live2d"]')) return;
        if (el.closest('.jumbotron, div[class*="jumbotron"], div[class*="_3o6JR"]')) return;
        const targetClasses = Array.from(el.classList).filter((c) => c.startsWith("jss") || c.startsWith("_"));
        if (targetClasses.length === 0) return;
        if (targetClasses.every((c) => processedClasses.has(c) || excludedClasses.has(c))) return;
        if (el.closest('.MuiLinearProgress-root, div[class*="LinearProgress"], div[class*="progressbar"], div[role="progressbar"], div[aria-valuenow]') || el.classList.contains("MuiLinearProgress-bar") || el.classList.contains("MuiLinearProgress-root") || el.style.height && ["16px", "14px", "12px", "10px", "8px"].some((h) => el.style.height.includes(h))) {
          targetClasses.forEach((c) => excludedClasses.add(c));
          return;
        }
        if (appBar && el.contains(appBar)) {
          targetClasses.forEach((c) => excludedClasses.add(c));
          return;
        }
        if (getComputedStyle(el).backgroundImage.includes("url") || el.clientWidth > window.innerWidth * 0.85 && el.clientHeight > window.innerHeight * 0.85) {
          targetClasses.forEach((c) => excludedClasses.add(c));
          return;
        }
        const bg = getComputedStyle(el).backgroundColor;
        if (bg === "rgb(255, 255, 255)" || bg === "rgb(250, 235, 215)" || bg === "rgb(235, 235, 235)" || bg === "#fff" || bg === "#ebebeb" || bg === "rgb(35, 38, 40)") {
          const targetClass = targetClasses.find((c) => !processedClasses.has(c) && !excludedClasses.has(c));
          if (targetClass) {
            processedClasses.add(targetClass);
            const text = el.innerText || "";
            const isHeaderBar = text.includes("反馈") || text.includes("退出") || text.includes("复习");
            const bgVal = isHeaderBar ? `rgba(${glassRgb}, 0.35)` : `rgba(${glassRgb}, 0.5)`;
            const blurVal = isHeaderBar ? "blur(10px) saturate(140%)" : "blur(10px)";
            const borderRadius = isHeaderBar ? "0" : "12px";
            const style2 = document.createElement("style");
            style2.className = "znx-dynamic-glass";
            style2.innerHTML = `.${targetClass} { background: ${bgVal} !important; backdrop-filter: ${blurVal} !important; -webkit-backdrop-filter: ${blurVal} !important; border-radius: ${borderRadius} !important; border: 1px solid rgba(255, 255, 255, 0.3) !important; box-shadow: 0 4px 20px rgba(0,0,0,0.06) !important; transform: translateZ(0); }`;
            document.head.appendChild(style2);
          }
        } else {
          targetClasses.forEach((c) => excludedClasses.add(c));
        }
      });
    }
    function markTrainingOverviewSurfaces() {
      const attribute = "data-znx-training-overview-surface";
      const surfaces = /* @__PURE__ */ new Set();
      document.querySelectorAll("#root button").forEach((button) => {
        const label = button.textContent.trim();
        const matchesContent = label === "返回主页" ? (row) => /^温故知新[！!]/.test(row.textContent.trim()) : label === "开始训练" ? (row) => !!row.querySelector("#weaknessDisplayContainer") : null;
        if (!matchesContent) return;
        for (let actions = button.parentElement; actions && actions.id !== "root"; actions = actions.parentElement) {
          if (getComputedStyle(actions).position !== "fixed") continue;
          const row = Array.from(actions.parentElement.children).find(
            (el) => getComputedStyle(el).display === "table-row" && matchesContent(el) && Array.from(el.children).some((child) => getComputedStyle(child).display === "table-cell")
          );
          if (row) {
            surfaces.add(row);
            surfaces.add(actions);
          }
          break;
        }
      });
      document.querySelectorAll(`[${attribute}]`).forEach((el) => {
        if (!surfaces.has(el)) el.removeAttribute(attribute);
      });
      surfaces.forEach((el) => el.setAttribute(attribute, "1"));
    }
    function restoreTrainingVisuals() {
      const textOf = (el) => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
      const trainingText = /训练成果|阶段|你已经初步掌握|有进步|成功！/;
      document.querySelectorAll("[data-znx-training-success-row]").forEach((row) => {
        if (!/成功[！!]/.test(textOf(row)) || !/训练|知识点/.test(textOf(row)) || !row.querySelector("button")) {
          row.removeAttribute("data-znx-training-success-row");
        }
      });
      document.querySelectorAll("#root button").forEach((button) => {
        for (let el = button.parentElement; el && el.id !== "root"; el = el.parentElement) {
          if (getComputedStyle(el).display === "table-row" && /成功[！!]/.test(textOf(el)) && /训练|知识点/.test(textOf(el)) && Array.from(el.children).some((child) => getComputedStyle(child).display === "table-cell")) {
            el.setAttribute("data-znx-training-success-row", "1");
            break;
          }
        }
      });
      document.querySelectorAll("[data-znx-training-success-actions]").forEach((el) => {
        const labels = Array.from(el.querySelectorAll("button"), (button) => textOf(button));
        if (!labels.includes("休息一下") || !labels.includes("继续") || !el.parentElement?.querySelector("[data-znx-training-success-row]")) {
          el.removeAttribute("data-znx-training-success-actions");
        }
      });
      document.querySelectorAll("#root button").forEach((button) => {
        if (textOf(button) !== "休息一下") return;
        for (let el = button.parentElement; el && el.id !== "root"; el = el.parentElement) {
          if (getComputedStyle(el).position === "fixed" && el.parentElement?.querySelector("[data-znx-training-success-row]") && Array.from(el.querySelectorAll("button")).some((other) => textOf(other) === "继续")) {
            el.setAttribute("data-znx-training-success-actions", "1");
            break;
          }
        }
      });
      const cards = Array.from(document.querySelectorAll("div")).filter(
        (el) => el.clientHeight >= 60 && el.clientHeight <= 300 && trainingText.test(textOf(el)) && el.querySelector("button")
      );
      cards.forEach((card) => {
        card.setAttribute("data-znx-training-transition-card", "1");
        card.querySelectorAll("div").forEach((el) => {
          const style2 = getComputedStyle(el);
          const parent = el.parentElement;
          if (!parent) return;
          const isProgressRoot = el.children.length === 1 && el.clientWidth > 0 && el.clientHeight > 0 && el.clientWidth >= el.firstElementChild.clientWidth && el.clientHeight <= 24 && style2.overflow === "hidden";
          const isProgressFill = parent.clientHeight > 0 && parent.clientHeight <= 24 && el.clientHeight >= parent.clientHeight * 0.7 && el.clientWidth <= parent.clientWidth && (el.getAttribute("style") || "").includes("%");
          if (isProgressRoot) el.setAttribute("data-znx-training-progress-root", "1");
          if (isProgressFill && !el.hasAttribute("data-znx-training-progress-fill")) {
            const background = style2.backgroundImage !== "none" ? style2.backgroundImage : style2.backgroundColor;
            el.style.setProperty("--znx-training-progress-fill", background);
            el.setAttribute("data-znx-training-progress-fill", "1");
          }
        });
      });
    }
    function markFinishTestDialog() {
      document.querySelectorAll('.MuiDialog-paper[role="dialog"]').forEach((dialog) => {
        const title = dialog.querySelector(".MuiDialogTitle-root h2");
        const message = dialog.querySelector(".MuiDialogContent-root");
        dialog.toggleAttribute(
          "data-znx-finish-test-dialog",
          title?.textContent.trim() === "完成测试" && message?.textContent.trim() === "请先完成测试，不要切换专题"
        );
      });
    }
    function markAccountSettingsSurface() {
      const panel = document.querySelector("#root #navigation-pills");
      const isSettingsPanel = /^\/accountsetting\/?$/.test(location.pathname) && !!panel?.querySelector('[role="tablist"]') && !!panel?.querySelector(".react-swipeable-view-container");
      panel?.toggleAttribute("data-znx-account-settings-glass", isSettingsPanel);
    }
    function scheduleProcessing() {
      if (isProcessingScheduled) return;
      isProcessingScheduled = true;
      const task = () => {
        processDynamicJssClasses();
        restoreTrainingVisuals();
        markTrainingOverviewSurfaces();
        markFinishTestDialog();
        markAccountSettingsSurface();
      };
      if (window.requestIdleCallback) {
        window.requestIdleCallback(task, { timeout: 150 });
      } else {
        requestAnimationFrame(task);
      }
    }
    const observer = new MutationObserver(scheduleProcessing);
    observer.observe(document.body, { childList: true, subtree: true });
    scheduleProcessing();
  }

  // src/features/wallpaper.js
  function mountWallpaper(settings) {
    const background = document.createElement("div");
    background.id = "znx-anime-bg";
    background.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:-999;pointer-events:none;background:center center/cover no-repeat fixed;";
    const overlay = document.createElement("div");
    overlay.id = "znx-anime-overlay";
    overlay.style.cssText = "position:absolute;top:0;left:0;width:100%;height:100%;background-color:#000 !important;pointer-events:none;transition:opacity 0.15s ease;";
    background.appendChild(overlay);
    document.body.appendChild(background);
    const updateOverlay = () => {
      overlay.style.opacity = isDarkModeActive() ? "0.5" : "0";
    };
    const applyWallpaper = (enabled = settings.get("showWallpaper")) => {
      background.style.display = enabled ? "block" : "none";
      background.style.backgroundImage = enabled ? 'url("https://t.alcy.cc/ycy")' : "none";
    };
    updateOverlay();
    observeDarkMode(updateOverlay);
    settings.subscribe("showWallpaper", applyWallpaper);
    return applyWallpaper;
  }

  // src/features/live2d/asset-cache.js
  var ZnxIndexedDBCache = {
    DB_NAME: "znx_waifu_cache",
    STORE_NAME: "assets",
    DB_VERSION: 1,
    openDB() {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
          reject(new Error("IndexedDB is not supported"));
          return;
        }
        const request = window.indexedDB.open(this.DB_NAME, this.DB_VERSION);
        request.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(this.STORE_NAME)) {
            db.createObjectStore(this.STORE_NAME);
          }
        };
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
      });
    },
    async getAsset(url) {
      try {
        const db = await this.openDB();
        return new Promise((resolve) => {
          const tx = db.transaction(this.STORE_NAME, "readonly");
          const store = tx.objectStore(this.STORE_NAME);
          const req = store.get(url);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
      } catch (e) {
        return null;
      }
    },
    async saveAsset(url, blob) {
      try {
        const db = await this.openDB();
        return new Promise((resolve) => {
          const tx = db.transaction(this.STORE_NAME, "readwrite");
          const store = tx.objectStore(this.STORE_NAME);
          store.put(blob, url);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        });
      } catch (e) {
        return false;
      }
    },
    async fetchAndCache(url) {
      const cachedBlob = await this.getAsset(url);
      if (cachedBlob && cachedBlob instanceof Blob) {
        console.log("⚡ [ZhiNengX Live2D] 从 IndexedDB 秒速加载离线资源:", url);
        return URL.createObjectURL(cachedBlob);
      }
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        await this.saveAsset(url, blob);
        console.log("✨ [ZhiNengX Live2D] 首次下载完成，已写入 IndexedDB 离线缓存:", url);
        return URL.createObjectURL(blob);
      } catch (e) {
        console.warn("⚠️ [ZhiNengX Live2D] 远程拉取失败，使用原始 URL:", url, e);
        return url;
      }
    }
  };

  // src/features/live2d.js
  var LIVE2D_STYLES = `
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
  function mountLive2D(settings) {
    const style = document.createElement("style");
    style.id = "znx-live2d-style";
    style.textContent = LIVE2D_STYLES;
    document.head.appendChild(style);
    let waifuSettingsApplied = false;
    let stopWaifuStartup = null;
    function applyWaifu() {
      waifuSettingsApplied = true;
      stopWaifuStartup?.();
      if (settings.get("showWaifu")) {
        triggerWaifuNativeSlideShow();
      } else {
        triggerWaifuNativeSlideHide();
      }
    }
    function triggerWaifuNativeSlideHide() {
      const waifu = document.getElementById("waifu");
      if (waifu) {
        waifu.style.bottom = "-1000px";
        setTimeout(() => {
          if (!settings.get("showWaifu")) {
            waifu.style.display = "none";
          }
        }, 500);
      }
      const toggle = document.getElementById("waifu-toggle");
      if (toggle) toggle.remove();
    }
    function triggerWaifuNativeSlideShow() {
      try {
        localStorage.removeItem("waifu-display");
        sessionStorage.removeItem("waifu-display");
      } catch (e) {
      }
      const toggle = document.getElementById("waifu-toggle");
      if (toggle) toggle.remove();
      let waifu = document.getElementById("waifu");
      if (!waifu) {
        injectLive2D();
        return;
      }
      waifu.style.display = "block";
      waifu.style.bottom = "-1000px";
      void waifu.offsetWidth;
      requestAnimationFrame(() => {
        waifu.style.bottom = "0";
      });
    }
    let isWaifuCloseListenerBound = false;
    function setupWaifuNativeCloseSync() {
      if (isWaifuCloseListenerBound) return;
      isWaifuCloseListenerBound = true;
      const toggleObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (node.nodeType === 1 && (node.id === "waifu-toggle" || node.querySelector?.("#waifu-toggle"))) {
              const el = node.id === "waifu-toggle" ? node : node.querySelector("#waifu-toggle");
              el?.remove();
            }
          }
        }
      });
      toggleObserver.observe(document.body, { childList: true, subtree: true });
      document.addEventListener("click", (e) => {
        const target = e.target;
        if (!target) return;
        const waifuTool = target.closest("#waifu-tool");
        if (!waifuTool) return;
        const isQuitBtn = target.closest('#waifu-tool-quit, .fa-times, .fa-close, [class*="times"], [class*="close"], [id*="quit"]') || target === waifuTool.lastElementChild || target.closest("span") === waifuTool.lastElementChild || target.closest("svg") === waifuTool.lastElementChild;
        if (isQuitBtn) {
          console.log("[ZhiNengX Live2D] 🖱️ 捕获看板娘原生 ✕ 关闭事件，调取原版 bottom 下沉退场");
          if (settings.get("showWaifu")) settings.set("showWaifu", false);
          else triggerWaifuNativeSlideHide();
          try {
            localStorage.setItem("waifu-display", Date.now().toString());
          } catch {
          }
        }
      }, true);
    }
    const LIVE2D_CDN_SOURCES = [
      "https://fastly.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/autoload.js",
      "https://cdn.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/autoload.js",
      "https://testingcf.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/autoload.js"
    ];
    const FA_CDN_SOURCES = [
      "https://fastly.jsdelivr.net/npm/font-awesome/css/font-awesome.min.css",
      "https://cdn.jsdelivr.net/npm/font-awesome/css/font-awesome.min.css",
      "https://testingcf.jsdelivr.net/npm/font-awesome/css/font-awesome.min.css"
    ];
    function showWaifuTip(text, timeout = 3e3) {
      if (typeof window.showMessage === "function") {
        window.showMessage(text, timeout, 5e3);
      } else {
        const tips = document.getElementById("waifu-tips");
        if (tips) {
          tips.innerHTML = text;
          tips.classList.add("waifu-tips-active");
          setTimeout(() => tips.classList.remove("waifu-tips-active"), timeout);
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
      const observer = new MutationObserver(() => {
        const tips = document.getElementById("waifu-tips");
        if (tips) {
          const text = (tips.innerText || tips.textContent || "").trim();
          if (text.includes("欢迎阅读") || text.includes("『』") || text.includes("（）") || text.includes("()") || text === "欢迎阅读『』" || text.endsWith("『』")) {
            tips.innerHTML = getRandomWelcome();
          }
        }
      });
      const checkTipsInterval = setInterval(() => {
        const tips = document.getElementById("waifu-tips");
        if (tips) {
          observer.observe(tips, { childList: true, characterData: true, subtree: true });
          showWaifuTip(getRandomWelcome(), 4e3);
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
      document.addEventListener("mouseover", (e) => {
        const target = e.target;
        if (!target) return;
        if (target.closest('input[type="text"], textarea')) {
          showWaifuTip("✍️ 用心计算，按回车（Enter）直接提交！", 2500);
        } else if (target.closest("#znx-time-manager, #znx-doing-countdown-btn")) {
          showWaifuTip("🔥 每一秒都在为高分加码！", 2500);
        } else if (target.closest("button, .btn, .MuiButtonBase-root")) {
          const text = (target.innerText || target.textContent || "").trim();
          if (text.includes("提交答案")) {
            showWaifuTip("🎯 准备好了吗？按回车提交答案！", 2e3);
          } else if (text.includes("查看题解")) {
            showWaifuTip("💡 搞懂错题逻辑就是进步！", 2e3);
          } else if (text.includes("继续") || text.includes("下一步")) {
            showWaifuTip("🚀 乘胜追击，下一题！", 2e3);
          }
        }
      });
      document.addEventListener("click", (e) => {
        if (e.target.closest("#waifu canvas, #live2d")) {
          const randomQuote = kaoyanQuotes[Math.floor(Math.random() * kaoyanQuotes.length)];
          showWaifuTip(randomQuote, 3e3);
        }
      });
    }
    function injectLive2D() {
      setupWaifuNativeCloseSync();
      if (!settings.get("showWaifu")) {
        console.log("[ZhiNengX Live2D] 用户配置隐藏 Live2D 看板娘，跳过载入与初始化");
        const waifu = document.getElementById("waifu");
        if (waifu) waifu.style.display = "none";
        const toggle = document.getElementById("waifu-toggle");
        if (toggle) toggle.remove();
        return;
      }
      setupKaoyanWaifuTips();
      const existingWaifu = document.getElementById("waifu");
      const existingCanvas = document.getElementById("live2d") || existingWaifu?.querySelector("canvas");
      if (existingWaifu && existingCanvas && (existingCanvas.offsetWidth > 0 || existingCanvas.offsetHeight > 0) || window.Live2D || window.loadlive2d) {
        if (existingWaifu && existingWaifu.style.display === "none") {
          existingWaifu.style.display = "";
        }
        return;
      }
      if (existingWaifu) {
        existingWaifu.remove();
      }
      const oldScript = document.getElementById("live2d-widget-script");
      if (oldScript) {
        oldScript.remove();
      }
      try {
        localStorage.removeItem("waifu-display");
        sessionStorage.removeItem("waifu-display");
      } catch (e) {
      }
      const faCdn = FA_CDN_SOURCES[0];
      if (!document.getElementById("live2d-fa-css")) {
        ZnxIndexedDBCache.fetchAndCache(faCdn).then((cssUrl) => {
          if (document.getElementById("live2d-fa-css")) return;
          const fa = document.createElement("link");
          fa.id = "live2d-fa-css";
          fa.rel = "stylesheet";
          fa.href = cssUrl;
          document.head.appendChild(fa);
        }).catch(() => {
          if (document.getElementById("live2d-fa-css")) return;
          const fa = document.createElement("link");
          fa.id = "live2d-fa-css";
          fa.rel = "stylesheet";
          fa.href = faCdn;
          document.head.appendChild(fa);
        });
      }
      const currentCdn = LIVE2D_CDN_SOURCES[0];
      console.log(`[ZhiNengX Live2D] 驱动 IndexedDB 离线缓存引擎挂载 Live2D 资源 (${currentCdn})`);
      ZnxIndexedDBCache.fetchAndCache(currentCdn).then((scriptUrl) => {
        const s = document.createElement("script");
        s.id = "live2d-widget-script";
        s.src = scriptUrl;
        s.onerror = () => {
          console.warn(`[ZhiNengX Live2D] ⚠️ 当前资源加载失败 (${currentCdn})，降级直接使用原始 CDN 挂载...`);
          s.remove();
          const fallbackScript = document.createElement("script");
          fallbackScript.id = "live2d-widget-script";
          fallbackScript.src = currentCdn;
          document.body.appendChild(fallbackScript);
        };
        s.onload = () => {
          console.log(`[ZhiNengX Live2D] ✅ Live2D 脚本装载完成 (${currentCdn})`);
        };
        document.body.appendChild(s);
      }).catch(() => {
        const s = document.createElement("script");
        s.id = "live2d-widget-script";
        s.src = currentCdn;
        document.body.appendChild(s);
      });
    }
    function startWaifuWhenTrainingIsReady() {
      if (waifuSettingsApplied) return;
      const isWaitingForTraining = () => isHomeTrainingRoute() && !document.querySelector('#root :is(#modulePageTabs进度, #modulePageTabs历史)[aria-selected="true"]');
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
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled", "aria-disabled", "aria-hidden", "aria-selected", "hidden", "inert", "class", "style"]
      });
      const readinessEvents = ["resize", "scroll", "popstate", "transitionend", "animationend"];
      readinessEvents.forEach((event) => window.addEventListener(event, scheduleCheck, { capture: true, passive: true }));
      stopWaifuStartup = () => {
        observer.disconnect();
        readinessEvents.forEach((event) => window.removeEventListener(event, scheduleCheck, true));
        if (frame !== null) cancelAnimationFrame(frame);
        if (task !== null) clearTimeout(task);
        stopWaifuStartup = null;
      };
      scheduleCheck();
    }
    setupWaifuNativeCloseSync();
    settings.subscribe("showWaifu", applyWaifu);
    if (!settings.get("showWaifu")) applyWaifu();
    return startWaifuWhenTrainingIsReady;
  }

  // src/features/settings-panel.js
  function mountSettingsPanel(settings) {
    function injectMainTabButton() {
      if (document.getElementById("modulePageTabs美化")) return;
      const mainNavTab = document.getElementById("modulePageTabs历史") || document.getElementById("modulePageTabs训练") || document.getElementById("modulePageTabs进度") || document.getElementById("modulePageTabs导出") || document.getElementById("modulePageTabs图表") || document.querySelector('.MuiAppBar-root button[id*="modulePageTabs"]');
      if (!mainNavTab) return;
      const tabContainer = mainNavTab.parentElement;
      if (!tabContainer) return;
      const beautifyBtn = document.createElement("button");
      beautifyBtn.className = mainNavTab.className.replace("Mui-selected", "").trim();
      beautifyBtn.tabIndex = 0;
      beautifyBtn.type = "button";
      beautifyBtn.role = "tab";
      beautifyBtn.setAttribute("aria-selected", "false");
      beautifyBtn.setAttribute("aria-haspopup", "dialog");
      beautifyBtn.id = "modulePageTabs美化";
      const mainWrapper = mainNavTab.querySelector(".MuiTab-wrapper");
      const wrapper = document.createElement("span");
      wrapper.className = mainWrapper ? mainWrapper.className : "MuiTab-wrapper";
      wrapper.innerHTML = `
            <svg class="MuiSvgIcon-root" focusable="false" viewBox="0 0 24 24" aria-hidden="true" id="beautifyIconSvg" style="font-size: 20px; margin-right: 4px;">
                <path fill="none" d="M0 0h24v24H0V0z"></path>
                <path fill="currentColor" d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61.43.53 1.03 1.39 1.03 2.39 0 .55.45 1 1 1h5.5c.55 0 1-.45 1-1v-.5c0-.55.45-1 1-1h.5c3.86 0 7-3.14 7-7 0-4.97-4.03-9-9-9zm-4 6c.83 0 1.5.67 1.5 1.5S8.83 12 8 12s-1.5-.67-1.5-1.5S7.17 9 8 9zm3-3c.83 0 1.5.67 1.5 1.5S11.83 9 11 9s-1.5-.67-1.5-1.5S10.17 6 11 6zm4 3c.83 0 1.5.67 1.5 1.5S15.83 12 15 12s-1.5-.67-1.5-1.5S14.17 9 15 9z"></path>
            </svg>
            <span id="beautifyTabText">美化面板</span>
        `;
      const ripple = document.createElement("span");
      ripple.className = "MuiTouchRipple-root";
      beautifyBtn.appendChild(wrapper);
      beautifyBtn.appendChild(ripple);
      beautifyBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        showSettingsModal(beautifyBtn);
      });
      tabContainer.appendChild(beautifyBtn);
    }
    function injectSettingsStyles() {
      if (document.getElementById("znx-settings-style")) return;
      const style = document.createElement("style");
      style.id = "znx-settings-style";
      style.textContent = `
            #znx-settings-modal {
                --znx-settings-surface: #f1f3f6;
                --znx-settings-group: #fff;
                --znx-settings-ink: #1b2029;
                --znx-settings-muted: #525d6e;
                --znx-settings-line: #dfe4eb;
                --znx-settings-off: #697485;
                --znx-settings-on: #167d58;
                --znx-settings-focus: #265fc6;
                box-sizing: border-box;
                width: min(392px, calc(100% - 32px));
                max-width: none;
                max-height: calc(100% - 32px);
                max-height: calc(100dvh - 32px);
                margin: auto;
                padding: 0;
                border: 1px solid var(--znx-settings-line);
                border-radius: 24px;
                overflow: auto;
                overscroll-behavior: contain;
                background: var(--znx-settings-surface);
                color: var(--znx-settings-ink);
                box-shadow: 0 20px 72px rgba(16, 24, 40, .25);
                font: 400 16px/1.35 system-ui, sans-serif;
                color-scheme: light;
            }
            html:is([data-darkreader-scheme], .darkreader, :has(meta[name="darkreader-theme"])) #znx-settings-modal {
                --znx-settings-surface: #1a2029;
                --znx-settings-group: #272f3b;
                --znx-settings-ink: #f4f7fb;
                --znx-settings-muted: #b5bfcd;
                --znx-settings-line: #414b5b;
                --znx-settings-off: #717d90;
                --znx-settings-on: #16855b;
                --znx-settings-focus: #9cc1ff;
                color-scheme: dark;
            }
            #znx-settings-modal::backdrop { background: rgba(16, 22, 33, .52); }
            #znx-settings-modal .znx-settings-panel { padding: clamp(16px, 5vw, 24px); }
            #znx-settings-modal header {
                display: flex; align-items: center; justify-content: space-between; gap: 12px;
            }
            #znx-settings-modal h2 { margin: 0; color: inherit; font: 700 24px/1.25 system-ui, sans-serif; }
            #znx-settings-close-btn {
                flex: none; min-height: 36px; padding: 6px 13px;
                border: 1px solid var(--znx-settings-line); border-radius: 99px;
                background: var(--znx-settings-group); color: var(--znx-settings-ink);
                font: 600 14px/1.25 system-ui, sans-serif; cursor: pointer;
            }
            #znx-settings-modal fieldset { min-inline-size: 0; margin: 18px 0 0; padding: 0; border: 0; }
            #znx-settings-modal legend {
                margin-bottom: 6px; padding: 0 12px;
                color: var(--znx-settings-muted); font-size: 13px; font-weight: 600;
            }
            #znx-settings-modal .znx-settings-group {
                border: 1px solid var(--znx-settings-line); border-radius: 15px;
                background: var(--znx-settings-group);
            }
            #znx-settings-modal .znx-settings-row {
                box-sizing: border-box; display: flex; align-items: center;
                justify-content: space-between; gap: 10px; min-height: 48px;
                margin: 0; padding: 8px 12px; color: inherit;
                font-weight: 500; cursor: pointer;
            }
            #znx-settings-modal .znx-settings-row + .znx-settings-row {
                border-block-start: 1px solid var(--znx-settings-line);
            }
            #znx-settings-modal input[role="switch"] {
                appearance: none; box-sizing: border-box; display: grid; align-items: center;
                flex: none; inline-size: 47px; block-size: 27px; margin: 0; padding: 3px; border: 0;
                border-radius: 99px; background: var(--znx-settings-off); cursor: pointer;
            }
            #znx-settings-modal input[role="switch"]:checked { background: var(--znx-settings-on); }
            #znx-settings-modal input[role="switch"]::before {
                content: ""; inline-size: 21px; block-size: 21px; border-radius: 50%;
                background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .24);
            }
            #znx-settings-modal input[role="switch"]:checked::before { transform: translateX(20px); }
            #znx-settings-modal :is(button, input):focus-visible {
                outline: 2px solid var(--znx-settings-focus); outline-offset: 3px;
            }
            @media (forced-colors: active) {
                #znx-settings-modal input[role="switch"] { appearance: auto; display: inline-block; }
                #znx-settings-modal input[role="switch"]::before { content: none; }
            }
        `;
      document.head.append(style);
    }
    function showSettingsModal(trigger) {
      if (document.getElementById("znx-settings-modal")) return;
      injectSettingsStyles();
      const groups = [
        { title: "外观", rows: [
          { id: "wallpaper", label: "壁纸", key: "showWallpaper" },
          { id: "waifu", label: "看板娘", key: "showWaifu" }
        ] },
        { title: "反馈", rows: [
          { id: "confetti", label: "彩带特效", key: "showConfetti" },
          { id: "sound", label: "操作音效", key: "playSound" }
        ] }
      ];
      const modal = document.createElement("dialog");
      modal.id = "znx-settings-modal";
      modal.setAttribute("aria-labelledby", "znx-settings-title");
      modal.innerHTML = `
            <div class="znx-settings-panel">
                <header>
                    <h2 id="znx-settings-title">美化设置</h2>
                    <button type="button" id="znx-settings-close-btn" autofocus>关闭</button>
                </header>
                ${groups.map(({ title, rows }) => `
                    <fieldset>
                        <legend>${title}</legend>
                        <div class="znx-settings-group">
                            ${rows.map(({ id, label, key }) => `
                                <label class="znx-settings-row">
                                    <span>${label}</span>
                                    <input type="checkbox" role="switch" id="znx-toggle-${id}"
                                        ${settings.get(key) ? "checked" : ""}>
                                </label>
                            `).join("")}
                        </div>
                    </fieldset>
                `).join("")}
            </div>
        `;
      const cleanup = groups.flatMap((group) => group.rows).map(({ id, key }) => {
        const checkbox = modal.querySelector("#znx-toggle-" + id);
        checkbox.addEventListener("change", () => settings.set(key, checkbox.checked));
        return settings.subscribe(key, (value) => {
          checkbox.checked = value;
        });
      });
      modal.querySelector("#znx-settings-close-btn").addEventListener("click", () => modal.close());
      const isBackdrop = (event) => {
        if (event.target !== modal) return false;
        const { left, right, top, bottom } = modal.getBoundingClientRect();
        return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
      };
      let pressedBackdrop = false;
      modal.addEventListener("pointerdown", (event) => {
        pressedBackdrop = isBackdrop(event);
      });
      modal.addEventListener("click", (event) => {
        if (pressedBackdrop && isBackdrop(event)) modal.close();
        pressedBackdrop = false;
      });
      modal.addEventListener("close", () => {
        cleanup.forEach((unsubscribe) => unsubscribe());
        modal.remove();
        if (trigger.isConnected) trigger.focus({ preventScroll: true });
      }, { once: true });
      document.body.append(modal);
      modal.showModal();
    }
    const observer = new MutationObserver(() => {
      if (!document.getElementById("modulePageTabs美化")) injectMainTabButton();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    injectMainTabButton();
  }

  // src/features/problem-copy.js
  var SOLUTION_COPY_STYLES = `
    [data-znx-copy-solution-control] {
        position: relative;
        display: inline-block;
        vertical-align: middle;
        margin-inline-end: 8px;
    }
    button[data-znx-copy-solution].btn-primary {
        background-color: #E58068 !important;
        border-color: #E58068 !important;
    }
    button[data-znx-copy-solution].btn-primary:hover,
    button[data-znx-copy-solution].btn-primary:focus-visible,
    button[data-znx-copy-solution].btn-primary:active {
        background-color: #D86B52 !important;
        border-color: #D86B52 !important;
    }
    .znx-copy-solution-tooltip {
        position: absolute;
        inset-block-end: calc(100% + 14px);
        inset-inline-start: 50%;
        transform: translateX(-50%) scale(0.75, 0.5625);
        transform-origin: center bottom;
        width: max-content;
        max-width: min(200px, 70vw);
        padding: 10px 15px;
        border-radius: 4px;
        background-color: #fff;
        color: #555;
        box-shadow: 0 8px 10px 1px rgba(0, 0, 0, 0.14), 0 3px 14px 2px rgba(0, 0, 0, 0.12), 0 5px 5px -3px rgba(0, 0, 0, 0.2);
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        font-size: 15px;
        font-weight: 500;
        line-height: 1.4;
        text-align: center;
        white-space: normal;
        opacity: 0;
        visibility: hidden;
        transition: opacity 200ms cubic-bezier(0.4, 0, 0.2, 1),
            transform 133ms cubic-bezier(0.4, 0, 0.2, 1),
            visibility 0s linear 200ms;
        pointer-events: none;
        z-index: 2;
    }
    button[data-znx-copy-solution]:hover + .znx-copy-solution-tooltip,
    button[data-znx-copy-solution]:focus-visible + .znx-copy-solution-tooltip {
        transform: translateX(-50%) scale(1);
        opacity: 1;
        visibility: visible;
        transition-delay: 0s;
    }
    @media (prefers-reduced-motion: reduce) {
        .znx-copy-solution-tooltip {
            transition: none;
        }
    }
`;
  function createProblemCopy() {
    if (!document.getElementById("znx-problem-copy-style")) {
      const style = document.createElement("style");
      style.id = "znx-problem-copy-style";
      style.textContent = SOLUTION_COPY_STYLES;
      document.head.appendChild(style);
    }
    const BUTTON_ID = "znx-copy-problem-btn";
    const OPTION_CONTENT_SELECTOR = "._1k3mGSmTcEeUJoNkx42TGU";
    const STEM_CONTENT_SELECTOR = "._2oaHGiIP00g_4hrsNR2dgf";
    const PROBLEM_FIGURE_SELECTOR = "img._3EMvmkiprk0UoW2U8dG3fS";
    const SOLUTION_FIGURE_SELECTOR = "img._3LMsr70yfivIOpoSftZdZM, img._1XNy9q34kL_KYN7_z2MPmp";
    const showToast = (message, isError = false) => {
      let toast = document.getElementById("znx-copy-toast");
      if (toast) toast.remove();
      const isDark = isDarkModeActive();
      toast = document.createElement("div");
      toast.id = "znx-copy-toast";
      const toastBg = isError ? isDark ? "linear-gradient(135deg, rgba(239, 68, 68, 0.88) 0%, rgba(185, 28, 28, 0.78) 100%)" : "linear-gradient(135deg, rgba(254, 226, 226, 0.95) 0%, rgba(252, 165, 165, 0.85) 100%)" : isDark ? "linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.72) 100%)" : "linear-gradient(135deg, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.35) 100%)";
      const toastBorder = isError ? isDark ? "rgba(252, 165, 165, 0.45)" : "rgba(239, 68, 68, 0.4)" : isDark ? "rgba(56, 189, 248, 0.45)" : "rgba(255, 255, 255, 0.6)";
      const toastColor = isError ? isDark ? "#ffffff" : "#991b1b" : isDark ? "#38bdf8" : "#1e293b";
      const toastShadow = isDark ? "0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25)" : "0 10px 30px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.8)";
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
            gap: 8px;
            letter-spacing: 0.3px;
        `;
      toast.innerHTML = message;
      document.body.appendChild(toast);
      requestAnimationFrame(() => {
        toast.style.opacity = "1";
        toast.style.transform = "translateX(-50%) translateY(0) scale(1)";
      });
      setTimeout(() => {
        if (toast && toast.parentNode) {
          toast.style.opacity = "0";
          toast.style.transform = "translateX(-50%) translateY(-12px) scale(0.95)";
          setTimeout(() => toast.remove(), 350);
        }
      }, 2e3);
    };
    const copyToClipboard = async (text, subject = "题目与 LaTeX 公式") => {
      if (!text || !text.trim()) {
        showToast("⚠️ 未能提取到有效题目内容", true);
        return;
      }
      if (await copyText(text, subject)) showToast(`${subject}已成功复制到剪贴板`);
    };
    const replaceMathJaxScripts = (clone) => {
      const mathjaxScripts = Array.from(clone.querySelectorAll('script[type^="math/"], script[type^="Math/"]'));
      mathjaxScripts.forEach((script) => {
        const rawFormula = (script.textContent || script.innerText || "").trim();
        const scriptType = (script.getAttribute("type") || "").toLowerCase();
        const scriptId = script.id || "";
        const frame = scriptId ? clone.querySelector(`#${CSS.escape(scriptId + "-Frame")}`) || Array.from(clone.querySelectorAll("[id]")).find((element) => element.id.startsWith(`${scriptId}-Frame`)) : null;
        const prev = script.previousElementSibling;
        if (!/^math\/tex(?:\s*;|\s*$)/.test(scriptType)) {
          const rendered = frame || prev;
          if (rawFormula && !rendered?.matches("[data-mathml], math") && !rendered?.querySelector("[data-mathml], math")) {
            throw new Error("非 TeX 公式尚未渲染");
          }
          script.remove();
          return;
        }
        if (rawFormula) {
          const displaySelector = ".MathJax_Display, .MathJax_SVG_Display";
          const isBlock = scriptType.includes("mode=display") || !!script.closest(displaySelector) || !!frame?.closest(displaySelector) || !!prev?.matches(displaySelector);
          const mathMd = isBlock ? `
$$
${rawFormula}
$$
` : ` $${rawFormula}$ `;
          if (frame && !frame.contains(script)) frame.remove();
          if (prev?.matches(".MathJax_Preview, .MathJax_SVG, .MathJax, .MathJax_SVG_Display, .MathJax_Display")) prev.remove();
          script.replaceWith(document.createTextNode(mathMd));
        } else {
          script.remove();
        }
      });
    };
    const normalizeExtractedText = (text) => text.replace(/[ \t]+/g, " ").split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
    const readMathJaxTex = () => {
      const sources = /* @__PURE__ */ new Map();
      try {
        for (const jax of window.MathJax?.Hub?.getAllJax?.() || []) {
          if (jax?.inputJax !== "TeX" || !jax.inputID) continue;
          const tex = jax.originalText?.trim();
          if (tex) sources.set(jax.inputID + "-Frame", tex);
        }
      } catch {
      }
      return sources;
    };
    const withSiblingFigures = (content, figureSelector) => {
      const group = document.createElement("div");
      const siblings = content.parentElement ? Array.from(content.parentElement.children) : [content];
      siblings.forEach((node) => {
        if (node === content || node.matches(figureSelector) && node.getAttribute("src")?.trim()) {
          group.appendChild(node.cloneNode(true));
        }
      });
      return group;
    };
    const getTrainingOptionContent = (label) => {
      const content = label.querySelector(OPTION_CONTENT_SELECTOR);
      if (!content) throw new Error("未找到选项正文");
      return withSiblingFigures(content, PROBLEM_FIGURE_SELECTOR);
    };
    const extractPureProblemMarkdown = (problemContainerEl) => {
      console.log("[ZhiNengX Copy] 🚀 开始正向靶向提取题目，目标容器:", problemContainerEl);
      if (!problemContainerEl) {
        console.warn("[ZhiNengX Copy] ⚠️ 未传入有效题目容器 DOM 节点！");
        return "";
      }
      const stemEl = problemContainerEl.querySelector(STEM_CONTENT_SELECTOR) || problemContainerEl.querySelector('div[name="ProblemItemElement"]') || problemContainerEl.querySelector('div[class*="_3saCwwTEZwjVS61OHwIkcP"]') || problemContainerEl.querySelector('div[class*="ProblemItem"]');
      const trainingOptions = { training: true, mathJaxTex: readMathJaxTex() };
      const stemContent = stemEl?.matches(STEM_CONTENT_SELECTOR) ? withSiblingFigures(stemEl, PROBLEM_FIGURE_SELECTOR) : stemEl || problemContainerEl;
      const stemText = extractContentMarkdown(stemContent, trainingOptions);
      const choiceLetters = ["A", "B", "C", "D", "E"];
      let optionEls = Array.from(problemContainerEl.querySelectorAll('label[id^="choiceButton"], label[name="choiceButton"], label[class*="choiceButton"], div[class*="choice"] label'));
      if (optionEls.length === 0) {
        optionEls = Array.from(problemContainerEl.querySelectorAll("label")).filter((l) => l.querySelector('input[type="radio"], input[type="checkbox"], input[name="choice"]'));
      }
      optionEls = optionEls.filter((label) => {
        const txt = (label.textContent || "").trim();
        return !txt.includes("我没有思路") && !txt.includes("显示有问题");
      });
      optionEls.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const optionTexts = optionEls.map((label, idx) => {
        const letter = choiceLetters[idx] || "";
        let txt = extractContentMarkdown(getTrainingOptionContent(label), trainingOptions);
        if (letter && !txt.startsWith(`${letter}.`) && !txt.startsWith(`${letter} `)) {
          txt = `${letter}. ${txt}`;
        }
        return txt;
      }).filter(Boolean);
      const parts = [];
      if (stemText) parts.push(stemText);
      if (optionTexts.length > 0) parts.push(optionTexts.join("\n"));
      const cleanedText = parts.join("\n\n").trim();
      console.log(`[ZhiNengX Copy] ✅ 正向靶向提纯题目完成，字符数: ${cleanedText.length}`);
      console.log("[ZhiNengX Copy] 📄 最终纯净 Markdown:\n" + cleanedText);
      return cleanedText;
    };
    const mathmlToLatex = (node) => {
      if (!node) throw new Error("公式结构不完整");
      if (node.nodeType === Node.TEXT_NODE) return node.textContent;
      const content = renderMathmlNode(node);
      const color = node.getAttribute("mathcolor")?.trim().toLowerCase();
      if (content && /^(?:black|blue|cyan|green|magenta|red|white|yellow)$/.test(color ?? "")) {
        return `\\textcolor{${color}}{${content}}`;
      }
      return content;
    };
    const renderMathmlNode = (node) => {
      const children = Array.from(node.children);
      const parts = () => children.map(mathmlToLatex).join("");
      const symbols = { "{": "\\{", "}": "\\}", "%": "\\%", "&": "\\&", "#": "\\#", "$": "\\$", "_": "\\_", "\\": "\\backslash ", "−": "-", "×": "\\times ", "÷": "\\div ", "≤": "\\leq ", "≥": "\\geq ", "≠": "\\neq ", "∞": "\\infty ", "∑": "\\sum ", "∏": "\\prod ", "∫": "\\int ", "∂": "\\partial ", "∈": "\\in ", "→": "\\to ", "α": "\\alpha ", "β": "\\beta ", "θ": "\\theta ", "π": "\\pi ", "λ": "\\lambda " };
      const operators = { "⋅": "\\cdot ", "∣": "\\vert ", "′": "\\prime ", "″": "\\prime\\prime " };
      const identifier = node.textContent.trim();
      if ((node.localName === "mi" || node.localName === "mo") && /^(?:ln|log|exp|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|lim|liminf|limsup|min|max|inf|sup)$/.test(identifier)) {
        return `\\${identifier} `;
      }
      switch (node.localName) {
        case "mi":
        case "mn":
        case "mo":
          return Array.from(node.textContent).map((char) => operators[char] || symbols[char] || char).join("");
        case "mtext":
          return `\\text{${node.textContent.replace(/[\\{}%$&#_]/g, (char) => `\\${char}`)}}`;
        case "mspace":
          return " ";
        case "mfrac":
          return `\\frac{${mathmlToLatex(children[0])}}{${mathmlToLatex(children[1])}}`;
        case "msup":
          return `{${mathmlToLatex(children[0])}}^{${mathmlToLatex(children[1])}}`;
        case "msub":
          return `{${mathmlToLatex(children[0])}}_{${mathmlToLatex(children[1])}}`;
        case "msubsup":
          return `{${mathmlToLatex(children[0])}}_{${mathmlToLatex(children[1])}}^{${mathmlToLatex(children[2])}}`;
        case "mover":
          return `\\overset{${mathmlToLatex(children[1])}}{${mathmlToLatex(children[0])}}`;
        case "munder": {
          const base = mathmlToLatex(children[0]);
          const below = mathmlToLatex(children[1]);
          return /^\\(?:lim|liminf|limsup|min|max|inf|sup|sum|prod) *$/.test(base) ? `${base.trimEnd()}\\limits_{${below}}` : `\\underset{${below}}{${base}}`;
        }
        case "munderover":
          return `\\overset{${mathmlToLatex(children[2])}}{\\underset{${mathmlToLatex(children[1])}}{${mathmlToLatex(children[0])}}}`;
        case "msqrt":
          return `\\sqrt{${parts()}}`;
        case "mroot":
          return `\\sqrt[${mathmlToLatex(children[1])}]{${mathmlToLatex(children[0])}}`;
        case "semantics":
          return mathmlToLatex(children[0]);
        case "mfenced": {
          const separators = Array.from((node.getAttribute("separators") ?? ",").replace(/\s/g, ""));
          const fence = (value) => Array.from(value).map((char) => symbols[char] || char).join("");
          return fence(node.getAttribute("open") ?? "(") + children.map(
            (child, index) => (index && separators.length ? fence(separators[Math.min(index - 1, separators.length - 1)]) : "") + mathmlToLatex(child)
          ).join("") + fence(node.getAttribute("close") ?? ")");
        }
        case "mtable": {
          const rows = children.filter((child) => child.localName === "mtr");
          const columns = Math.max(1, ...rows.map((row) => row.children.length));
          return `\\begin{array}{${"c".repeat(columns)}}${rows.map((row) => Array.from(row.children).map(mathmlToLatex).join(" & ")).join(" \\\\ ")}\\end{array}`;
        }
        case "math":
        case "mrow":
        case "mstyle":
        case "mpadded":
        case "mtd":
        case "mtr":
          return parts();
        default:
          throw new Error(`暂不支持的公式结构：${node.localName}`);
      }
    };
    const extractContentMarkdown = (node, { training = false, mathJaxTex } = {}) => {
      const clone = node.cloneNode(true);
      replaceMathJaxScripts(clone);
      clone.querySelectorAll(".katex, mjx-container, .MathJax_SVG[data-mathml], .MathJax[data-mathml], math").forEach((math) => {
        if (!clone.contains(math)) return;
        const annotation = math.querySelector('annotation[encoding="application/x-tex"]');
        const source = annotation?.textContent.trim() || mathJaxTex?.get(math.id);
        let mathml = math.matches("math") ? math : math.querySelector("math");
        const serialized = math.getAttribute("data-mathml");
        if (!source && !mathml && serialized) {
          const root = new DOMParser().parseFromString(serialized, "application/xml").documentElement;
          if (root.localName === "math") mathml = root;
        }
        let latex = source || mathml && mathmlToLatex(mathml).trim();
        if (!latex && training && math.matches(".katex")) {
          const plain = math.querySelector(".katex-mathml");
          if (plain && !plain.childElementCount) latex = plain.textContent.trim();
        }
        if (!latex && !mathml) throw new Error("未找到公式源码");
        const display = math.closest('.katex-display, mjx-container[display="true"], .MathJax_SVG_Display, .MathJax_Display');
        const visual = math.closest(".MathJax_SVG, .MathJax") || math.closest(".MJX_Assistive_MathML");
        const isBlock = !!display || mathml?.getAttribute("display") === "block";
        const markdown = latex ? isBlock ? `
$$
${latex}
$$
` : ` $${latex}$ ` : "";
        (display || visual || math).replaceWith(document.createTextNode(markdown));
      });
      clone.querySelectorAll("img").forEach((image) => {
        const source = image.getAttribute("src")?.trim();
        if (!source) throw new Error("题图尚未加载，请稍后重试");
        const url = new URL(source, document.baseURI);
        if (!["https:", "http:", "data:"].includes(url.protocol) || url.protocol === "data:" && !url.href.startsWith("data:image/")) {
          throw new Error("题图链接暂不支持导出");
        }
        const alt = (image.getAttribute("alt") || "题图").replace(/[\[\]\\\r\n]/g, " ");
        image.replaceWith(document.createTextNode(`
![${alt}](${url.href.replace(/\(/g, "%28").replace(/\)/g, "%29")})
`));
      });
      clone.querySelectorAll("br").forEach((br) => br.replaceWith(document.createTextNode("\n")));
      clone.querySelectorAll("p, div, li, h1, h2, h3, h4, h5, h6, tr").forEach((block) => {
        block.prepend(document.createTextNode("\n"));
        block.append(document.createTextNode("\n"));
      });
      clone.querySelectorAll(".MathJax_SVG, .MathJax_Preview, .MathJax, .MathJax_Display, .MJX_Assistive_MathML, script, style, button, .znx-ignored, #znx-problem-tools-bar").forEach((el) => el.remove());
      const rawText = clone.innerText || clone.textContent || "";
      return rawText.split(/(^[ \t]*\$\$[ \t]*\r?\n[\s\S]*?^[ \t]*\$\$[ \t]*(?=\r?\n|$))/gm).map((part, index) => index % 2 ? part.trim() : normalizeExtractedText(part)).filter(Boolean).join("\n\n");
    };
    const getOriginalProblemDialogs = () => {
      const dialogs = /* @__PURE__ */ new Set();
      document.querySelectorAll("h2, h3, .MuiDialogTitle-root").forEach((title) => {
        const titleText = title.textContent.trim();
        if (titleText !== "查看原题" && titleText !== "题目解析") return;
        const dialog = title.closest('[role="dialog"], .MuiDialog-paper');
        if (dialog && !title.closest(".MuiDialogContent-root") && dialog.getClientRects().length && !dialog.closest('[aria-hidden="true"]') && getComputedStyle(dialog).visibility === "visible") dialogs.add(dialog);
      });
      return Array.from(dialogs);
    };
    let nextSolutionTooltipId = 0;
    const updateSolutionCopyButtons = () => {
      const dialogs = getOriginalProblemDialogs();
      document.querySelectorAll("[data-znx-copy-solution-control]").forEach((control) => {
        if (!dialogs.includes(control.closest('[role="dialog"], .MuiDialog-paper'))) control.remove();
      });
      dialogs.forEach((dialog) => {
        if (dialog.querySelector("[data-znx-copy-solution]")) return;
        const actions = dialog.querySelector(".MuiDialogActions-root");
        const close = actions?.querySelector("button#closeSolutionModalButton");
        const host = actions || dialog.querySelector(".MuiDialogContent-root");
        if (!host) return;
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.znxCopySolution = "";
        button.textContent = "复制题目及解析";
        button.className = "btn btn-primary";
        const tooltip = document.createElement("span");
        tooltip.id = `znx-copy-solution-tooltip-${++nextSolutionTooltipId}`;
        tooltip.className = "znx-copy-solution-tooltip";
        tooltip.setAttribute("role", "tooltip");
        tooltip.textContent = "复制到剪贴板，请粘贴到支持 Markdown 和 LaTeX 的笔记应用。";
        button.setAttribute("aria-describedby", tooltip.id);
        button.onclick = (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!getOriginalProblemDialogs().includes(dialog)) return;
          const question = dialog.querySelector(".MuiExpansionPanelDetails-root, .MuiAccordionDetails-root");
          const solution = dialog.querySelector("#solution");
          const questionPanel = question?.closest(".MuiExpansionPanel-root, .MuiAccordion-root");
          const questionToggle = questionPanel?.querySelector(".MuiExpansionPanelSummary-root, .MuiAccordionSummary-root");
          if (questionToggle?.getAttribute("aria-expanded") === "false") {
            showToast("请先展开「查看原题」，等待公式显示后再复制", true);
            return;
          }
          if (!question || !solution) {
            showToast("未找到完整题目和解析，请先展开原题与题解", true);
            return;
          }
          try {
            const questionText = extractContentMarkdown(question);
            const solutionText = extractContentMarkdown(withSiblingFigures(solution, SOLUTION_FIGURE_SELECTOR));
            if (!questionText || !solutionText) {
              showToast("题目或解析内容为空，请等待加载完成", true);
              return;
            }
            copyToClipboard(`## 题目

${questionText}

## 解析

${solutionText}`, "题目及解析");
          } catch (error) {
            showToast("题目和解析提取失败，请检查公式或题图是否完整", true);
          }
        };
        const control = document.createElement("span");
        control.dataset.znxCopySolutionControl = "";
        control.append(button, tooltip);
        if (close) close.before(control);
        else host.appendChild(control);
      });
    };
    function createCopyButton(problemCard) {
      const copyBtn = document.createElement("button");
      copyBtn.id = BUTTON_ID;
      copyBtn.type = "button";
      copyBtn.title = "一键纯净提取当前题目与 LaTeX 公式";
      copyBtn.innerHTML = "📋 复制题目";
      copyBtn.style.cssText = getQuestionToolCapsuleStyle() + "gap: 5px !important; align-items: center !important; height: 32px !important;";
      copyBtn.onmouseover = () => {
        const dark = isDarkModeActive();
        copyBtn.style.setProperty("transform", "translateY(-1px)", "important");
        copyBtn.style.setProperty("border-color", dark ? "rgba(56, 189, 248, 0.8)" : "rgba(56, 189, 248, 0.6)", "important");
      };
      copyBtn.onmouseout = () => {
        copyBtn.style.setProperty("transform", "none", "important");
        copyBtn.style.setProperty("border-color", isDarkModeActive() ? "rgba(56, 189, 248, 0.45)" : "rgba(255, 255, 255, 0.75)", "important");
      };
      copyBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        console.log("[ZhiNengX Copy] 🖱️ 用户点击了 📋 复制题目 按钮");
        const currentCard = document.querySelector('div[name="ProblemItemElement"]') || document.querySelector('div[class*="_3saCwwTEZwjVS61OHwIkcP"]') || copyBtn.closest(".jumbotron") || copyBtn.closest('div[class*="jumbotron"]') || copyBtn.closest('div[class*="_3WnwfR"]') || document.querySelector(".jumbotron") || problemCard;
        try {
          const pureText = extractPureProblemMarkdown(currentCard);
          if (pureText) copyToClipboard(pureText);
          else showToast("未提取到题目内容", true);
        } catch (error) {
          showToast("题目提取失败，请检查公式或题图是否完整", true);
        }
      };
      return copyBtn;
    }
    return { createCopyButton, updateSolutionCopyButtons };
  }

  // src/features/shortcuts.js
  var TRAINING_START_SELECTOR = "#root button._3PKnc6pEGu7N8s8HYfTF2G";
  var TRAINING_CONTINUE_SELECTOR = "#root ._1OqlLiE-C2ze43rNGNzdNy button";
  var REVIEW_TEST_ACTIONS_SELECTOR = "#root [data-znx-review-test-actions]";
  var DIALOG_SELECTOR = 'dialog[open], [role="dialog"], [role="alertdialog"], .MuiDialog-root, .modal-dialog';
  var DIALOG_BUTTON_SELECTOR = 'button, [role="button"], input[type="button"], input[type="submit"]';
  var DIALOG_HEADER_SELECTOR = ".MuiDialogTitle-root, .modal-header, header";
  var DIALOG_FOOTER_SELECTOR = ".MuiDialogActions-root, .modal-footer, footer";
  var SITE_CLOSE_ICON = "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z".replace(/\s/g, "");
  var LEGACY_DIALOG_CLOSE_SELECTOR = "button#closeBasicKnowledgeModal, button#badgePageCloseIcon";
  function getOpenDialogs() {
    return Array.from(document.querySelectorAll(DIALOG_SELECTOR)).filter((dialog) => !dialog.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(dialog));
  }
  function getForegroundDialog(dialogs) {
    const candidates = dialogs.filter((dialog) => !dialogs.some((other) => other !== dialog && dialog.contains(other)));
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
    const hasCloseIcon = /^[×✕✖]$/.test(label) || Array.from(button.querySelectorAll('svg[viewBox="0 0 24 24"] path[d]')).some((path) => path.getAttribute("d").replace(/\s/g, "") === SITE_CLOSE_ICON);
    if (!hasCloseIcon) return false;
    const panel = dialog.getBoundingClientRect();
    const bounds = header.getBoundingClientRect();
    const titleInset = Math.max(24, Math.min(72, panel.height / 3));
    if (bounds.top < panel.top - 8 || bounds.top > panel.top + titleInset) return false;
    if (getComputedStyle(button).cssFloat === "right") return true;
    const iconBounds = button.getBoundingClientRect();
    return iconBounds.left + iconBounds.width / 2 >= bounds.left + bounds.width * 0.7 && iconBounds.right <= bounds.right + 8;
  }
  function isQuestionSolutionDialog(dialog) {
    const solution = dialog?.querySelector("#solution");
    return isVisibleElement(solution) && !solution.closest(INACTIVE_SCOPE_SELECTOR);
  }
  function findDialogDismissAction(dialog) {
    if (dialog.closest('[role="alertdialog"]') || Array.from(dialog.querySelectorAll('form, input:not([type="hidden"], [type="button"], [type="submit"], [type="reset"]), textarea, select, [contenteditable="true"]')).some((control) => !control.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(control))) return null;
    const visibleButtons = Array.from(dialog.querySelectorAll(DIALOG_BUTTON_SELECTOR)).filter((button) => !button.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(button));
    if (visibleButtons.some((button) => button.matches('button[type="submit"], input[type="submit"]') || hasDecisionLabel(getActionLabel(button)) || hasDecisionLabel(button.textContent.trim()))) return null;
    const buttons = visibleButtons.filter(isAvailableAction);
    const explicit = buttons.filter((button) => hasCloseLabel(getActionLabel(button)));
    if (explicit.length === 1 && isQuestionSolutionDialog(dialog)) return explicit[0];
    const dismiss = explicit.length ? explicit : buttons.filter((button) => {
      const label = getActionLabel(button);
      return !label && button.matches('[data-dismiss="modal"], [data-bs-dismiss="modal"]');
    });
    const icons = buttons.filter((button) => isHeaderCloseIcon(button, dialog, getActionLabel(button)));
    const legacy = buttons.filter((button) => button.matches(LEGACY_DIALOG_CLOSE_SELECTOR) && (!getActionLabel(button) || /^[×✕✖]$/.test(getActionLabel(button))));
    const candidates = [dismiss, icons, legacy].find((group) => group.length);
    if (candidates?.length !== 1) return null;
    const competingActions = visibleButtons.filter((button) => button !== candidates[0] && (button.parentElement === dialog || button.closest(DIALOG_FOOTER_SELECTOR)) && !dismiss.includes(button) && !icons.includes(button) && !legacy.includes(button));
    if (!competingActions.length) return candidates[0];
    const footerButtons = visibleButtons.filter((button) => button.closest(DIALOG_FOOTER_SELECTOR));
    const [footerButton] = footerButtons;
    const plainFooterButton = footerButton?.matches('button[type="button"], button:not([type]), input[type="button"]') && !footerButton.form && isAvailableAction(footerButton);
    return icons.length === 1 && competingActions.length === 1 && footerButtons.length === 1 && footerButton === competingActions[0] && plainFooterButton ? icons[0] : null;
  }
  function findTrainingPageAction() {
    const candidates = (selector, label) => Array.from(document.querySelectorAll(selector)).filter((button) => getActionLabel(button) === label && isAvailableAction(button));
    const review = Array.from(document.querySelectorAll(REVIEW_TEST_ACTIONS_SELECTOR)).filter((bar) => !bar.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(bar));
    if (review.length) {
      const actions2 = candidates(REVIEW_TEST_ACTIONS_SELECTOR + " button", "元气满满");
      return review.length === 1 && actions2.length === 1 ? actions2[0] : null;
    }
    const anchor = document.querySelector("#root #weaknessDisplayContainer");
    const start = anchor && !anchor.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(anchor) ? candidates(TRAINING_START_SELECTOR, "开始训练") : [];
    const actions = start.length ? start : candidates(TRAINING_CONTINUE_SELECTOR, "继续");
    if (!actions.length) return findHomeTrainingAction();
    return actions.length === 1 ? actions[0] : null;
  }
  function getEnterQuestionPanels() {
    const stems = Array.from(document.querySelectorAll(QUESTION_STEM_SELECTOR)).filter((stem) => !stem.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(stem));
    const panels = Array.from(new Set(stems.map((stem) => stem.closest(QUESTION_CARD_SELECTOR) || stem)));
    if (panels.length) return panels.filter((panel) => !panels.some((other) => other !== panel && panel.contains(other)));
    const context = findQuestionInteractionContext();
    return context && !context.closest(INACTIVE_SCOPE_SELECTOR) ? [context] : [];
  }
  function getQuestionActionScopes(panel, panels) {
    for (let parent = panel; parent; parent = parent.parentElement) {
      if (panels.some((other) => other !== panel && parent.contains(other))) break;
      const footers = Array.from(parent.querySelectorAll(QUESTION_FOOTER_SELECTOR)).filter((footer) => !footer.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(footer));
      if (footers.length) return footers.length === 1 ? footers : [];
      if (parent.id === "root" || parent === document.body) break;
    }
    return [];
  }
  function getQuestionButtons(scopes) {
    return Array.from(new Set(scopes.flatMap((scope) => Array.from(scope.querySelectorAll(DIALOG_BUTTON_SELECTOR))))).filter((button) => !button.closest(INACTIVE_SCOPE_SELECTOR) && isVisibleElement(button));
  }
  var submittedQuestions = /* @__PURE__ */ new WeakMap();
  var solutionOpener = null;
  var solutionEnterHandoff = null;
  function matchesQuestionStep(button, step) {
    return step.ids.has(button.id) || step.labels.has(getActionLabel(button));
  }
  function rememberQuestionSubmission(event) {
    const button = event.target instanceof Element && event.target.closest(DIALOG_BUTTON_SELECTOR);
    if (!button || !matchesQuestionStep(button, QUESTION_STEPS[0]) || !isAvailableAction(button) || getOpenDialogs().length) return;
    const panels = getEnterQuestionPanels();
    const owners = panels.map((panel2) => [panel2, getQuestionActionScopes(panel2, panels)]).filter(([panel2, scopes2]) => panel2.contains(button) || scopes2.some((scope) => scope.contains(button)));
    if (owners.length !== 1) return;
    const [[panel, scopes]] = owners;
    const staleActions = getQuestionButtons([panel, ...scopes]).filter((candidate) => isAvailableAction(candidate) && QUESTION_STEPS.slice(1).some((step) => matchesQuestionStep(candidate, step)));
    submittedQuestions.set(panel, new Set(staleActions));
  }
  function findQuestionStepAction(panel, scopes) {
    const owned = getQuestionButtons([panel]);
    const footer = getQuestionButtons(scopes);
    const [submit, advance, solution] = QUESTION_STEPS;
    const choices = [
      [owned, submit],
      [owned, advance],
      [footer, submit],
      [footer, advance],
      [owned, solution],
      [footer, solution]
    ];
    const stale = submittedQuestions.get(panel);
    for (const [buttons, step] of choices) {
      const matching = buttons.filter((button) => matchesQuestionStep(button, step));
      if (!matching.length) continue;
      const available = matching.filter((button) => isAvailableAction(button) && (step === submit || !stale?.has(button)));
      return available.length === 1 ? available[0] : null;
    }
    return null;
  }
  function trackSolutionClick(event) {
    const button = event.target instanceof Element && event.target.closest(DIALOG_BUTTON_SELECTOR);
    if (!button) return;
    if (solutionOpener && (button.id === "closeSolutionModalIcon" || hasCloseLabel(getActionLabel(button)))) {
      solutionOpener = null;
    }
    if (!button.matches("button#solutionButton") || !isAvailableAction(button) || getOpenDialogs().length) return;
    solutionOpener = null;
    const panels = getEnterQuestionPanels();
    if (panels.length !== 1) return;
    const [panel] = panels;
    const scopes = getQuestionActionScopes(panel, panels);
    if (!panel.contains(button) && !scopes.some((scope) => scope.contains(button))) return;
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
      'button, input, textarea, select, a[href], summary, [role="button"], [role="link"], [role="textbox"], [role="combobox"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="radio"]'
    ));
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
    const focused = panels.filter((panel2) => panel2.contains(active));
    const current = focused.length ? focused : panels;
    if (current.length !== 1) return null;
    const panel = current[0];
    const scopes = getQuestionActionScopes(panel, panels);
    const focusIsScoped = panel.contains(active) || scopes.some((scope) => scope.contains(active));
    const answerField = focusIsScoped && active?.matches("input#answer, textarea#answer") && !active.form;
    if (event.shiftKey && !(answerField && active.tagName === "TEXTAREA")) return null;
    if (nativeFocus) {
      const answerShortcut = answerField && (active.tagName === "INPUT" || event.shiftKey);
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
  function getSortedChoiceOptions(questionContext) {
    const choiceSelector = [
      'label[id^="choiceButton"]',
      'label[name="choiceButton"]',
      'label[class*="choiceButton"]',
      'button[id^="choiceButton"]',
      'button[name="choiceButton"]',
      'button[class*="choiceButton"]',
      'div[id^="choiceButton"]',
      '[role="radio"]',
      '[role="checkbox"]'
    ].join(", ");
    const options = new Set(questionContext.querySelectorAll(choiceSelector));
    for (const input of questionContext.querySelectorAll(CHOICE_INPUT_SELECTOR)) {
      options.add(input.closest(choiceSelector) || input.closest("label") || input.parentElement);
    }
    const visibleOptions = [];
    for (const el of options) {
      if (!isVisibleElement(el) || el.closest(INACTIVE_SCOPE_SELECTOR) || options.has(el.parentElement?.closest(choiceSelector))) continue;
      const { top, left } = el.getBoundingClientRect();
      visibleOptions.push({ el, top, left });
    }
    visibleOptions.sort((a, b) => Math.abs(a.top - b.top) > 10 ? a.top - b.top : a.left - b.left);
    return visibleOptions.map((option) => option.el);
  }
  function editableFocus(element) {
    return !!element && (element.isContentEditable || element.matches('textarea, select, [role="textbox"], [role="combobox"]') || element.tagName === "INPUT" && !["radio", "checkbox", "button", "submit", "hidden"].includes(element.type));
  }
  function findTypingAnswer(context, active) {
    if (active !== document.body && active !== document.documentElement) return null;
    const answer = context.querySelector("input#answer:not(:disabled):not([readonly]), textarea#answer:not(:disabled):not([readonly])");
    return isAvailableAction(answer) ? answer : null;
  }
  function getChoiceShortcuts(context, active) {
    if (!context || editableFocus(active) || findTypingAnswer(context, active)) return [];
    return getSortedChoiceOptions(context).map((option) => {
      const target = option.querySelector('input[type="radio"], input[type="checkbox"]') || option;
      return isAvailableAction(option) && !target.matches(':disabled, [aria-disabled="true"], .disabled') && !target.closest(INACTIVE_SCOPE_SELECTOR) ? { option, target } : null;
    });
  }
  function setupKeyboardHints() {
    const desktop = window.matchMedia("(hover: hover) and (pointer: fine)");
    const enterHintAttr = "data-znx-enter-hint";
    const style = document.createElement("style");
    style.id = "znx-key-hints-style";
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
    const layer = document.createElement("div");
    layer.id = "znx-key-hints";
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "position:fixed;inset:0;z-index:2147483640;pointer-events:none;overflow:hidden";
    const size = 24;
    const gap = 8;
    const hints = [];
    const createHint = (key) => {
      const badge = document.createElement("kbd");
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
    let observed = /* @__PURE__ */ new Set();
    let enterTarget = null;
    const moveEnterHint = (target) => {
      if (enterTarget === target) return;
      enterTarget?.removeAttribute(enterHintAttr);
      enterTarget = target;
      enterTarget?.setAttribute(enterHintAttr, "");
    };
    const render = () => {
      frame = null;
      const dialogs = getOpenDialogs();
      const choices = dialogs.length ? [] : getChoiceShortcuts(findQuestionInteractionContext(), document.activeElement);
      const action = resolveEnterHintAction(dialogs);
      moveEnterHint(getUncoveredControlRect(action) ? action : null);
      const targets = choices.map((choice) => choice?.option);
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
        badge.hidden = !rect || rect.right <= 0 || rect.right + gap + width > viewportWidth || y - size / 2 < 0 || y + size / 2 > viewportHeight;
        if (badge.hidden) return;
        badge.style.left = rect.right + gap + "px";
        badge.style.top = y - size / 2 + "px";
      });
    };
    const schedule = () => {
      if (desktop.matches && frame === null) frame = requestAnimationFrame(render);
    };
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
    const mutations = new MutationObserver((records) => {
      if (records.some((record) => !layer.contains(record.target))) schedule();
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
      mutations.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          "aria-hidden",
          "hidden",
          "inert",
          "aria-disabled",
          "disabled",
          "class",
          "style",
          "open",
          "type",
          "aria-label",
          "aria-labelledby",
          "aria-selected",
          "id",
          "name",
          "readonly",
          "data-znx-review-test-actions"
        ]
      });
      schedule();
    };
    desktop.addEventListener("change", syncDesktop);
    window.addEventListener("resize", schedule);
    window.addEventListener("popstate", schedule);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    for (const event of ["focusin", "focusout", "input", "change", "transitionend", "animationend"]) {
      document.addEventListener(event, schedule, true);
    }
    syncDesktop();
    return schedule;
  }
  var KeyboardManager = {
    isBound: false,
    enterClaimed: false,
    nativeEnterActivation: false,
    resetEnter() {
      this.enterClaimed = false;
      this.nativeEnterActivation = false;
    },
    handleEnter(e, dialogs) {
      if (this.enterClaimed || e.repeat && this.nativeEnterActivation) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (e.repeat) return;
      const action = resolveEnterAction(e, dialogs);
      if (!action?.isConnected) {
        const focused = document.activeElement;
        if (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && focused?.matches(DIALOG_BUTTON_SELECTOR + ", a[href], summary")) {
          this.nativeEnterActivation = dialogs.length ? dialogs.some((dialog) => dialog.contains(focused)) : !!focused.closest(QUESTION_CARD_SELECTOR + ", " + QUESTION_STEM_SELECTOR + ", " + QUESTION_FOOTER_SELECTOR) || focused === findTrainingPageAction();
        }
        this.trace("enter-no-target");
        return;
      }
      this.enterClaimed = true;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.trace("enter-target-found", { buttonId: action.id, buttonText: getActionLabel(action) });
      const handoff = getSolutionDismissHandoff(action, dialogs);
      action.click();
      solutionEnterHandoff = handoff;
    },
    trace(stage, details = {}) {
      console.log("[ZNX-KBD]", stage, {
        ...details,
        activeElement: document.activeElement?.id || document.activeElement?.tagName || null,
        answerDisabled: document.querySelector("#answer")?.disabled ?? null,
        doingClass: document.documentElement.classList.contains("znx-doing-questions"),
        contextCount: document.querySelectorAll('div[name="ProblemItemElement"], div[class*="ProblemItem"], .jumbotron, div[class*="_3WnwfR"]').length,
        actionButtons: ["checkAnswerButton", "continueButton", "retryButton"].map((id) => ({
          id,
          present: !!document.getElementById(id),
          disabled: document.getElementById(id)?.disabled ?? null
        }))
      });
    },
    init() {
      if (this.isBound) {
        this.trace("listener-already-bound");
        return;
      }
      this.isBound = true;
      this.trace("listener-registering", { target: "window", capture: true });
      const scheduleHints = setupKeyboardHints();
      let extendedChoice = null;
      const clearExtendedChoice = () => {
        extendedChoice = null;
      };
      const clearSolutionHandoff = () => {
        if (!solutionEnterHandoff) return;
        solutionEnterHandoff = null;
        scheduleHints();
      };
      window.addEventListener("keyup", (e) => {
        if (e.key === "Enter" || e.keyCode === 13) this.resetEnter();
      }, true);
      window.addEventListener("blur", () => {
        this.resetEnter();
        clearExtendedChoice();
      });
      window.addEventListener("pointerdown", clearExtendedChoice, true);
      window.addEventListener("focusin", clearExtendedChoice, true);
      window.addEventListener("popstate", clearExtendedChoice);
      window.addEventListener("click", rememberQuestionSubmission, true);
      window.addEventListener("click", (event) => {
        clearSolutionHandoff();
        trackSolutionClick(event);
      }, true);
      window.addEventListener("pointerdown", clearSolutionHandoff, true);
      window.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.keyCode !== 13) clearSolutionHandoff();
        const isDigit = /^[0-9]$/.test(e.key);
        const isDiagnosticKey = e.key === "Enter" || isDigit;
        if (isDiagnosticKey) this.trace("keydown-received", {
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
        const dialogs = getOpenDialogs();
        if (extendedChoice) {
          const pending = extendedChoice;
          clearExtendedChoice();
          const context = findQuestionInteractionContext();
          const choices = getChoiceShortcuts(context, document.activeElement);
          if (!dialogs.length && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && context === pending.context && e.timeStamp <= pending.expiresAt && choices.length === pending.options.length && choices.every((choice, index) => choice?.option === pending.options[index]?.option)) {
            if (isDigit || e.key === "Enter" || e.key === "Escape") {
              e.preventDefault();
              e.stopImmediatePropagation();
              if (e.repeat) {
                extendedChoice = pending;
              } else if (isDigit && pending.digits.length < String(choices.length).length) {
                pending.digits += e.key;
                pending.expiresAt = e.timeStamp + 3e3;
                extendedChoice = pending;
              } else if (e.key === "Enter" && Number(pending.digits) >= 10) {
                choices[Number(pending.digits) - 1]?.target.click();
              }
              return;
            }
          }
        }
        if (e.key === "Enter" || e.keyCode === 13) {
          this.handleEnter(e, dialogs);
          return;
        }
        if (dialogs.length) return;
        const questionContext = findQuestionInteractionContext();
        if (!questionContext) {
          if (isDiagnosticKey) this.trace("ignored-no-question-context", { key: e.key });
          return;
        }
        if (e.ctrlKey || e.altKey || e.metaKey) {
          if (isDiagnosticKey) this.trace("ignored-modifier", { key: e.key });
          return;
        }
        const ignoreKeys = ["Control", "Alt", "Meta", "Shift", "CapsLock", "Tab", "Escape", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"];
        if (ignoreKeys.includes(e.key)) {
          if (isDiagnosticKey) this.trace("ignored-function-key", { key: e.key });
          return;
        }
        const activeEl = document.activeElement;
        if (editableFocus(activeEl)) {
          if (isDiagnosticKey) this.trace("ignored-editable-input", { key: e.key });
          return;
        }
        if (e.key.length === 1 && e.key.trim()) {
          const answer = findTypingAnswer(questionContext, activeEl);
          if (answer) {
            answer.focus();
            if (document.activeElement === answer) return;
          }
        }
        if (isDigit && !e.shiftKey) {
          const choices = getChoiceShortcuts(questionContext, activeEl);
          if (e.key === "0" && !e.repeat && choices.length > 9) {
            e.preventDefault();
            extendedChoice = { context: questionContext, options: choices, digits: "", expiresAt: e.timeStamp + 3e3 };
            return;
          }
          const choice = choices[Number(e.key) - 1];
          if (choice?.target.isConnected) {
            e.preventDefault();
            choice.target.click();
            return;
          }
          this.trace("choice-no-target", { key: e.key });
        }
      }, true);
    }
  };
  function setupKeyboardShortcutsHandler() {
    KeyboardManager.init();
  }

  // src/features/exam-countdown.js
  function getCountdownInfo() {
    const targetDate = (/* @__PURE__ */ new Date("2026-12-19T00:00:00")).getTime();
    const now = /* @__PURE__ */ new Date();
    const diffMs = targetDate - now.getTime();
    const daysLeft = Math.ceil(diffMs / (1e3 * 60 * 60 * 24));
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const todayMs = Math.max(0, endOfDay - now);
    const h = Math.floor(todayMs / (1e3 * 60 * 60)).toString().padStart(2, "0");
    const m = Math.floor(todayMs / (1e3 * 60) % 60).toString().padStart(2, "0");
    const s = Math.floor(todayMs / 1e3 % 60).toString().padStart(2, "0");
    const todayRemainingRatio = Math.max(0, Math.min(100, todayMs / (24 * 60 * 60 * 1e3) * 100));
    let dow = now.getDay();
    if (dow === 0) dow = 7;
    const weekLeft = 7 - dow;
    const weekExactDays = (weekLeft + todayMs / (24 * 60 * 60 * 1e3)).toFixed(1);
    const weekRemainingRatio = Math.max(0, Math.min(100, (weekLeft + todayMs / (24 * 60 * 60 * 1e3)) / 7 * 100));
    const eom = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const monthTotal = eom.getDate();
    const monthLeft = monthTotal - now.getDate();
    const monthExactDays = (monthLeft + todayMs / (24 * 60 * 60 * 1e3)).toFixed(1);
    const monthRemainingRatio = Math.max(0, Math.min(100, (monthLeft + todayMs / (24 * 60 * 60 * 1e3)) / monthTotal * 100));
    const weekDays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
    const todayDateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${weekDays[now.getDay()]}`;
    return { daysLeft, h, m, s, todayRemainingRatio, weekExactDays, weekRemainingRatio, monthExactDays, monthRemainingRatio, todayDateStr };
  }
  function injectTimeManager() {
    if (document.getElementById("znx-time-manager")) return;
    let expandTimer = null;
    let isTempExpanded = false;
    const widget = document.createElement("div");
    widget.id = "znx-time-manager";
    widget.title = "27考研倒计时";
    const CARD_POS_KEY = "znx_countdown_card_pos";
    let hasCustomPos = false;
    try {
      const savedPos = localStorage.getItem(CARD_POS_KEY);
      if (savedPos) {
        const pos = JSON.parse(savedPos);
        if (Number.isFinite(pos.top) && Number.isFinite(pos.left)) {
          widget.style.top = `${pos.top}px`;
          widget.style.left = `${pos.left}px`;
          widget.style.right = "auto";
          widget.style.transform = "none";
          hasCustomPos = true;
        }
      }
    } catch (e) {
    }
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
    widget.style.touchAction = "none";
    let drag = null;
    function placeCard(left, top) {
      const maxLeft = Math.max(10, window.innerWidth - widget.offsetWidth - 10);
      const maxTop = Math.max(10, window.innerHeight - widget.offsetHeight - 10);
      widget.style.left = `${Math.max(10, Math.min(maxLeft, left))}px`;
      widget.style.top = `${Math.max(10, Math.min(maxTop, top))}px`;
      widget.style.right = "auto";
      widget.style.transform = "none";
    }
    function keepCardInViewport() {
      if (!hasCustomPos || !widget.offsetWidth) return;
      placeCard(widget.offsetLeft, widget.offsetTop);
    }
    window.addEventListener("resize", keepCardInViewport);
    widget.addEventListener("pointerdown", (event) => {
      if (drag || !event.isPrimary || event.button !== 0 || event.target.closest("button, a")) return;
      const { left, top } = widget.getBoundingClientRect();
      widget.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top, moved: false };
    });
    widget.addEventListener("pointermove", (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) <= 3 && Math.abs(dy) <= 3) return;
      drag.moved = true;
      hasCustomPos = true;
      widget.style.cursor = "grabbing";
      placeCard(drag.left + dx, drag.top + dy);
    });
    function finishCardDrag(event) {
      if (drag?.id !== event.pointerId) return;
      const { moved } = drag;
      drag = null;
      widget.style.cursor = "grab";
      if (moved) {
        try {
          localStorage.setItem(CARD_POS_KEY, JSON.stringify({
            top: widget.offsetTop,
            left: widget.offsetLeft
          }));
        } catch (err) {
        }
      }
    }
    widget.addEventListener("pointerup", finishCardDrag);
    widget.addEventListener("pointercancel", finishCardDrag);
    widget.addEventListener("lostpointercapture", finishCardDrag);
    window.showFullCountdownCard = (durationMs = 5e3) => {
      isTempExpanded = true;
      widget.style.display = "block";
      keepCardInViewport();
      requestAnimationFrame(() => {
        widget.style.opacity = "1";
        if (!hasCustomPos) {
          widget.style.transform = "translateY(-50%) scale(1)";
        } else {
          widget.style.transform = "none";
        }
      });
      if (expandTimer) clearTimeout(expandTimer);
      expandTimer = setTimeout(() => {
        const isDoing = document.documentElement.classList.contains("znx-doing-questions");
        if (isDoing) {
          isTempExpanded = false;
          widget.style.opacity = "0";
          if (!hasCustomPos) {
            widget.style.transform = "translateY(-50%) scale(0.95)";
          } else {
            widget.style.transform = "none";
          }
          setTimeout(() => {
            if (!isTempExpanded && document.documentElement.classList.contains("znx-doing-questions")) {
              widget.style.display = "none";
            }
          }, 300);
        }
      }, durationMs);
    };
    widget.onmouseenter = () => {
      if (expandTimer) clearTimeout(expandTimer);
    };
    widget.onmouseleave = () => {
      const isDoing = document.documentElement.classList.contains("znx-doing-questions");
      if (isDoing && isTempExpanded) {
        window.showFullCountdownCard(3e3);
      }
    };
    document.body.appendChild(widget);
    let countdownValues;
    let countdownBars;
    let countdownDark;
    function renderWidget() {
      const isDark = isDarkModeActive();
      const isDoing = document.documentElement.classList.contains("znx-doing-questions");
      if (isDoing && !isTempExpanded) {
        widget.style.display = "none";
        return;
      } else {
        widget.style.display = "block";
        widget.style.opacity = "1";
      }
      const {
        daysLeft,
        h,
        m,
        s,
        todayRemainingRatio,
        weekExactDays,
        weekRemainingRatio,
        monthExactDays,
        monthRemainingRatio,
        todayDateStr
      } = getCountdownInfo();
      if (countdownDark !== isDark) {
        countdownDark = isDark;
        mountCountdownContent(isDark);
      }
      const values = [
        String(Math.max(daysLeft, 0)),
        todayDateStr,
        `${h}时 ${m}分 ${s}秒`,
        `${weekExactDays} 天`,
        `${monthExactDays} 天`
      ];
      values.forEach((value, index) => {
        const text = countdownValues[index];
        if (text.data !== value) text.data = value;
      });
      [todayRemainingRatio, weekRemainingRatio, monthRemainingRatio].forEach((ratio, index) => {
        const bar = countdownBars[index];
        const width = ratio.toFixed(1) + "%";
        if (bar.style.width !== width) bar.style.width = width;
      });
    }
    function mountCountdownContent(isDark) {
      widget.style.padding = "20px";
      widget.style.borderRadius = "20px";
      widget.style.background = isDark ? "rgba(14, 14, 14, 0.6)" : "rgba(255, 255, 255, 0.85)";
      widget.style.backdropFilter = "blur(20px) saturate(180%)";
      widget.style.webkitBackdropFilter = "blur(20px)";
      widget.style.border = isDark ? "1px solid rgba(255, 255, 255, 0.3)" : "1px solid rgba(255, 255, 255, 0.7)";
      widget.style.boxShadow = isDark ? "0 12px 36px rgba(0, 0, 0, 0.45)" : "0 12px 36px rgba(0, 0, 0, 0.12)";
      const bar = (label, color) => `
            <div style="margin-top:14px">
                <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:4px;color:${isDark ? "#e2e8f0" : "#334155"}">
                    <span>${label}</span>
                    <span data-znx-countdown-value style="color:${color};font-weight:800;"> </span>
                </div>
                <div style="width:100%;height:8px;background:rgba(0,0,0,0.12);border-radius:4px;overflow:hidden">
                    <div data-znx-countdown-bar style="height:100%;background:${color};transition:width 1s"></div>
                </div>
            </div>`;
      widget.innerHTML = `
            <div style="text-align:left">
                <h3 style="margin:0;font-size:16px;color:${isDark ? "#38bdf8" : "#1e3a8a"};font-weight:900;display:flex;align-items:center;gap:4px;">🔥 27考研倒计时</h3>
                <div style="font-size:36px;font-weight:900;color:#e11d48;line-height:1.1;margin-top:2px;text-shadow:0 2px 8px rgba(225,29,72,0.15)"><span data-znx-countdown-value> </span> <span style="font-size:15px;color:${isDark ? "#94a3b8" : "#64748b"};font-weight:700">天</span></div>
            </div>
            <div style="font-size:12px;color:${isDark ? "#cbd5e1" : "#475569"};font-weight:700;margin-top:6px;margin-bottom:8px;">📅 <span data-znx-countdown-value> </span></div>
            <hr style="border:none;border-top:1px dashed ${isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)"};margin:10px 0">
            ${bar("今日剩余", "#3b82f6")}
            ${bar("本周剩余", "#10b981")}
            ${bar("本月剩余", "#8b5cf6")}
        `;
      countdownValues = Array.from(widget.querySelectorAll("[data-znx-countdown-value]"), (element) => element.firstChild);
      countdownBars = Array.from(widget.querySelectorAll("[data-znx-countdown-bar]"));
    }
    renderWidget();
    keepCardInViewport();
    setInterval(renderWidget, 1e3);
  }
  function createCountdownCapsule() {
    let isCapsuleExpanded = false;
    let capsuleTimer = null;
    function updateTimerCapsuleHTML() {
      const info = getCountdownInfo();
      const dark = isDarkModeActive();
      const renderKey = `${info.daysLeft}-${info.h}:${info.m}-${dark}-${isCapsuleExpanded}`;
      if (capsuleEl.getAttribute("data-znx-render-key") === renderKey) return;
      capsuleEl.setAttribute("data-znx-render-key", renderKey);
      if (!isCapsuleExpanded) {
        capsuleEl.style.setProperty("position", "absolute", "important");
        capsuleEl.style.setProperty("top", "0", "important");
        capsuleEl.style.setProperty("left", "0", "important");
        capsuleEl.style.setProperty("z-index", "99", "important");
        capsuleEl.style.setProperty("transform-origin", "top left", "important");
        capsuleEl.style.setProperty("width", "176px", "important");
        capsuleEl.style.setProperty("height", "32px", "important");
        capsuleEl.style.setProperty("min-height", "32px", "important");
        capsuleEl.style.setProperty("padding", "4px 10px", "important");
        capsuleEl.style.setProperty("border-radius", "12px", "important");
        capsuleEl.style.setProperty("box-shadow", dark ? "0 4px 12px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)" : "0 4px 12px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8)", "important");
        const labelColor = dark ? "#e2e8f0" : "#0f172a";
        const numColor = dark ? "#38bdf8" : "#3b82f6";
        const remainingHours = parseInt(info.h, 10);
        capsuleEl.innerHTML = `
                <div style="display:flex;flex-direction:column;justify-content:space-between;width:100%;height:100%;box-sizing:border-box;">
                    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;width:100%;line-height:1.2;margin-top:1px;">
                        <span style="font-weight:900;color:#e11d48;font-size:12px;display:inline-flex;align-items:baseline;gap:2px;white-space:nowrap;font-variant-numeric:tabular-nums;">🔥 ${info.daysLeft > 0 ? info.daysLeft : 0} <span style="font-size:12px;color:${dark ? "#cbd5e1" : "#475569"};font-weight:700">天</span></span>
                        <span style="font-size:12px;font-weight:700;color:${labelColor};display:inline-flex;align-items:baseline;gap:2px;white-space:nowrap;">今日剩余 <span style="font-size:12px;font-weight:900;color:${numColor};font-variant-numeric:tabular-nums;">${remainingHours}h${info.m}m</span></span>
                    </div>
                    <div style="width:100%;height:3px;background:${dark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)"};border-radius:2px;overflow:hidden;margin-bottom:1px;">
                        <div style="width:${info.todayRemainingRatio.toFixed(1)}%;height:100%;background:linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%);border-radius:2px;transition:width 0.8s ease-in-out;"></div>
                    </div>
                </div>
            `;
      } else {
        capsuleEl.style.setProperty("position", "absolute", "important");
        capsuleEl.style.setProperty("top", "0", "important");
        capsuleEl.style.setProperty("left", "0", "important");
        capsuleEl.style.setProperty("z-index", "99999", "important");
        capsuleEl.style.setProperty("transform-origin", "top left", "important");
        capsuleEl.style.setProperty("width", "250px", "important");
        capsuleEl.style.setProperty("min-height", "215px", "important");
        capsuleEl.style.setProperty("height", "auto", "important");
        capsuleEl.style.setProperty("padding", "16px", "important");
        capsuleEl.style.setProperty("border-radius", "16px", "important");
        capsuleEl.style.setProperty("box-shadow", dark ? "0 16px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3)" : "0 16px 40px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.9)", "important");
        const bar = (label, value, ratio, color) => `
                <div style="margin-top:10px">
                    <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-bottom:3px;color:${dark ? "#e2e8f0" : "#334155"}">
                        <span>${label}</span>
                        <span style="color:${color};font-weight:800;">${value}</span>
                    </div>
                    <div style="width:100%;height:6px;background:rgba(0,0,0,0.12);border-radius:3px;overflow:hidden">
                        <div style="width:${ratio.toFixed(1)}%;height:100%;background:${color};transition:width 1s"></div>
                    </div>
                </div>`;
        capsuleEl.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;width:100%;">
                    <h4 style="margin:0;font-size:14px;color:${dark ? "#38bdf8" : "#1e3a8a"};font-weight:900;">🔥 27考研倒计时</h4>
                    <span id="znx-close-capsule-btn" style="font-size:11px;color:${dark ? "#94a3b8" : "#64748b"};cursor:pointer;padding:2px 6px;border-radius:8px;background:rgba(0,0,0,0.06)">收起 ➖</span>
                </div>
                <div style="font-size:28px;font-weight:900;color:#e11d48;line-height:1;margin-bottom:4px;">${info.daysLeft > 0 ? info.daysLeft : 0} <span style="font-size:13px;color:${dark ? "#94a3b8" : "#64748b"};font-weight:700">天</span></div>
                <div style="font-size:11px;color:${dark ? "#cbd5e1" : "#475569"};font-weight:700;">📅 ${info.todayDateStr}</div>
                <hr style="border:none;border-top:1px dashed ${dark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)"};margin:8px 0;width:100%;">
                ${bar("今日剩余", info.h + "时 " + info.m + "分 " + info.s + "秒", info.todayRemainingRatio, "#3b82f6")}
                ${bar("本周剩余", info.weekExactDays + " 天", info.weekRemainingRatio, "#10b981")}
                ${bar("本月剩余", info.monthExactDays + " 天", info.monthRemainingRatio, "#8b5cf6")}
            `;
        const closeBtn = capsuleEl.querySelector("#znx-close-capsule-btn");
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
      document.addEventListener("pointerdown", closeCapsuleOnOutsidePress, true);
      updateTimerCapsuleHTML();
      clearTimeout(capsuleTimer);
      capsuleTimer = setTimeout(collapseCapsule, 5e3);
    }
    function dispose() {
      document.removeEventListener("pointerdown", closeCapsuleOnOutsidePress, true);
      clearTimeout(capsuleTimer);
    }
    function collapseCapsule() {
      isCapsuleExpanded = false;
      dispose();
      updateTimerCapsuleHTML();
    }
    const timerWrapper = document.createElement("div");
    timerWrapper.id = "znx-doing-countdown-wrapper";
    timerWrapper.style.cssText = `
        position: relative !important;
        min-width: 168px !important;
        height: 32px !important;
        flex: 1 1 auto !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
    `;
    const capsuleEl = document.createElement("div");
    capsuleEl.id = "znx-doing-countdown-btn";
    capsuleEl.title = "点击展开/收起考研倒计时卡片 (闲置5秒自动收回)";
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
        capsuleEl.style.setProperty("transform", "translateY(-1px)", "important");
        capsuleEl.style.setProperty("border-color", dark ? "rgba(56, 189, 248, 0.8)" : "rgba(56, 189, 248, 0.6)", "important");
      }
    };
    capsuleEl.onmouseout = () => {
      if (isCapsuleExpanded) {
        if (capsuleTimer) clearTimeout(capsuleTimer);
        capsuleTimer = setTimeout(() => collapseCapsule(), 3e3);
      } else {
        capsuleEl.style.setProperty("transform", "none", "important");
        capsuleEl.style.setProperty("border-color", isDarkModeActive() ? "rgba(56, 189, 248, 0.45)" : "rgba(255, 255, 255, 0.75)", "important");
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

  // src/features/question-timer.js
  function setupTopBarTimerEnhancer() {
    const style = document.createElement("style");
    style.id = "znx-question-timer-style";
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
    let timer = null;
    const updateTimer = () => {
      if (!timer) return;
      const match = /^(\d+):([0-5]\d)$/.exec(timer.textContent.trim());
      timer.classList.toggle("znx-topbar-timer", Boolean(match));
      timer.classList.toggle("znx-timer-warning-glow", !!match && Number(match[1]) * 60 + Number(match[2]) < 180);
    };
    const observer = new MutationObserver(updateTimer);
    return (isDoing) => {
      const nextTimer = isDoing ? document.querySelector("#root #timer") : null;
      if (nextTimer === timer) return;
      observer.disconnect();
      timer?.classList.remove("znx-topbar-timer", "znx-timer-warning-glow");
      timer = nextTimer;
      if (timer) observer.observe(timer, { childList: true, subtree: true, characterData: true });
      updateTimer();
    };
  }

  // src/features/question-result.js
  function setupJumbotronFeedbackObserver() {
    const footerSelector = QUESTION_FOOTER_SELECTOR;
    const markerSelector = "#FootcontentYes, #FootcontentNo, #FootcontentWrong";
    const actionLabels = QUESTION_ACTION_LABELS;
    let activeFooter = null;
    const findFooter = () => {
      const controls = document.querySelectorAll(`#root button, #root #FootcontentYes, #root #FootcontentNo, #root #FootcontentWrong`);
      for (const control of controls) {
        if (!control.matches(markerSelector) && !actionLabels.has(control.textContent.trim())) continue;
        if (!isVisibleElement(control)) continue;
        const footer = control.closest(footerSelector);
        if (footer) return footer;
      }
      return null;
    };
    const updateStatus = () => {
      const footer = document.documentElement.classList.contains("znx-doing-questions") ? findFooter() : null;
      if (activeFooter !== footer) {
        activeFooter?.removeAttribute("data-znx-result");
        activeFooter = footer;
      }
      if (!footer) return;
      const text = footer.innerText;
      const isWrong = /答案错误|再试一次|超时|做不出来|换个简单/.test(text) || Array.from(footer.querySelectorAll("#FootcontentNo, #FootcontentWrong")).some(isVisibleElement);
      const isCorrect = text.includes("答案正确") || isVisibleElement(footer.querySelector("#FootcontentYes"));
      if (isWrong || isCorrect) footer.dataset.znxResult = isWrong ? "wrong" : "correct";
      else footer.removeAttribute("data-znx-result");
    };
    new MutationObserver(updateStatus).observe(document.body, { childList: true, subtree: true, characterData: true });
    updateStatus();
  }

  // src/features/learning-progress/model.js
  var TOPIC_ORDER = [
    "limit-compute",
    "func-basic",
    "series-limit",
    "func-deri",
    "mean-value",
    "der-application",
    "der-proof",
    "int-compute",
    "def-int-comp",
    "int-application",
    "2d-der",
    "2der-compute",
    "2d-int",
    "diff-equation",
    // 数一/数三 专属高数模块
    "curve-int",
    "surface-int",
    "series-sum",
    "power-series",
    "fourier-series",
    "eco-app",
    // 线代模块
    "det-compute",
    "vector-rank",
    "linear-eqn",
    "eigen",
    "quad-form",
    // 概率论模块
    "prob",
    "probability"
  ];
  var TOPIC_NAMES = {
    "limit-compute": "函数极限",
    "func-basic": "函数•微专题",
    "series-limit": "数列极限",
    "func-deri": "连续、间断与导数",
    "mean-value": "中值定理",
    "der-application": "导数应用",
    "der-proof": "导数证明",
    "int-compute": "积分1",
    "def-int-comp": "积分2",
    "int-application": "定积分应用",
    "2d-der": "多元微分概念",
    "2der-compute": "多元微分计算",
    "2d-int": "重积分",
    "diff-equation": "微分方程",
    // 数一/数三专属模块
    "curve-int": "曲线积分",
    "surface-int": "曲面积分",
    "series-sum": "级数求和",
    "power-series": "幂级数",
    "fourier-series": "傅里叶级数",
    "eco-app": "微积分在经济中的应用",
    // 线代模块
    "det-compute": "行列式与矩阵",
    "vector-rank": "秩与向量",
    "linear-eqn": "线性方程组",
    "eigen": "特征值",
    "quad-form": "二次型",
    // 概率论模块
    "prob": "概率论与数理统计",
    "probability": "概率论与数理统计"
  };
  var LINEAR_START = TOPIC_ORDER.indexOf("det-compute");
  var PROBABILITY_START = TOPIC_ORDER.indexOf("prob");
  var SUBJECTS = [
    { id: "calculus", module: "calc", nativeName: "高数", name: "高数", topics: TOPIC_ORDER.slice(0, LINEAR_START) },
    { id: "linear", module: "la", nativeName: "线代", name: "线代", topics: TOPIC_ORDER.slice(LINEAR_START, PROBABILITY_START) },
    { id: "probability", module: "prob", nativeName: "概统", name: "概率论", topics: TOPIC_ORDER.slice(PROBABILITY_START) }
  ];
  var RADAR_METRICS = [
    ["CONCEPTS", "概念掌握"],
    ["SIMPLE_APPLICATION", "简单应用"],
    ["COMBO_SKILL", "综合技巧"]
  ];
  var EXCLUDE_KEYS_BY_EXAM = {
    1: /* @__PURE__ */ new Set([]),
    // 数学一：全考纲，不过滤任何章节
    2: /* @__PURE__ */ new Set([
      // 数学二：过滤 曲线/曲面积分、级数、傅里叶、经济应用、概率论
      "curve-int",
      "curve-int-11-1",
      "curve-int-11-2",
      "curve-int-11-3",
      "surface-int",
      "surface-int-11-4",
      "surface-int-11-5",
      "surface-int-11-6",
      "surface-int-11-7",
      "series-sum",
      "series-sum-12-1",
      "series-sum-12-2-1",
      "series-sum-12-2-2",
      "power-series",
      "power-series-12-3",
      "power-series-12-4",
      "fourier-12-8",
      "fourier-series",
      "fourier-12-7-2",
      "fourier-12-7-3",
      "fourier-dirichlet-12-7-2",
      "fourier-extend-12-7-3",
      "eco-app",
      "prob",
      "probability",
      "probability_396"
    ]),
    3: /* @__PURE__ */ new Set([
      // 数学三：过滤 曲线/曲面积分、傅里叶级数
      "curve-int",
      "curve-int-11-1",
      "curve-int-11-2",
      "curve-int-11-3",
      "surface-int",
      "surface-int-11-4",
      "surface-int-11-5",
      "surface-int-11-6",
      "surface-int-11-7",
      "fourier-12-8",
      "fourier-series",
      "fourier-12-7-2",
      "fourier-12-7-3",
      "fourier-dirichlet-12-7-2",
      "fourier-extend-12-7-3"
    ])
  };
  function getExcludeKeys(examType) {
    return EXCLUDE_KEYS_BY_EXAM[examType] || EXCLUDE_KEYS_BY_EXAM[2];
  }
  var EXAM_ABILITY_LABEL = "12月20日";
  function orderedTopics(keys, excludeKeys) {
    const remaining = new Set(keys.filter((key) => !excludeKeys.has(key)));
    const ordered = TOPIC_ORDER.filter((key) => remaining.delete(key));
    return [...ordered, ...remaining];
  }
  function getExamAbility(status, key) {
    const verified = status.topic_to_final_progress?.[key];
    if (!Number.isFinite(verified) || verified < 0 || verified > 1) return null;
    const base = Math.ceil(verified * 1e3);
    const selfCheck = Math.ceil((status.topic_to_final_progress_with_self_check_obs?.[key] || 0) * 1e3);
    const shortTerm = Math.ceil((status.topic_to_shortTermMem_final_progress_with_self_check_obs?.[key] || 0) * 1e3);
    const displayed = shortTerm - Math.max(base, selfCheck) > 1 ? shortTerm : selfCheck - base > 1 ? selfCheck : base;
    return displayed / 10 + "%";
  }
  function getLevelsData(status) {
    const reportLevels = status.progress_report_info?.progress_info_per_topic_all_module;
    const annualModules = status.extra_info_for_annual_plan?.module_to_topic_to_progress_per_level;
    if (reportLevels) return reportLevels;
    if (annualModules) return Object.assign({}, ...Object.values(annualModules));
    return status.topic_to_level_to_progress_with_self_check_obs || {};
  }
  function getProgressRows(status, excludeKeys) {
    const levelsData = getLevelsData(status);
    const rows = [];
    for (const key of orderedTopics([...Object.keys(levelsData), ...Object.keys(status.topic_to_final_progress || {})], excludeKeys)) {
      const levels = Array.isArray(levelsData[key]) ? levelsData[key] : [];
      const score = status.topic?.[key];
      const noRustyScore = status.topic_without_rusty?.[key];
      const examAbility = getExamAbility(status, key);
      if (examAbility !== null || levels.some((rate) => rate > 0) || score > 0 || noRustyScore > 0) {
        rows.push({ key, levels, score, noRustyScore, examAbility });
      }
    }
    return rows;
  }
  function getObservedSubjects(status) {
    const levels = getLevelsData(status);
    return SUBJECTS.filter(({ topics }) => topics.some(
      (key) => Array.isArray(levels[key]) && levels[key].some(Number.isFinite) || ["topic", "topic_without_rusty", "topic_to_final_progress"].some((field) => Number.isFinite(status[field]?.[key])) || RADAR_METRICS.some(([field]) => Number.isFinite(status.topic_to_detailedProgress?.[key]?.[field]))
    ));
  }
  function getRadarTopics(status, excludeKeys, receivedAt) {
    const detailed = status.topic_to_detailedProgress || {};
    return TOPIC_ORDER.filter((key) => !excludeKeys.has(key) && key !== "probability").map((key) => {
      const keys = key === "prob" ? ["prob", "probability"].sort((a, b) => (receivedAt?.[b] || 0) - (receivedAt?.[a] || 0)) : [key];
      const values = RADAR_METRICS.map(([metric]) => {
        const value = keys.map((source) => detailed[source]?.[metric]).find(Number.isFinite);
        return value === void 0 ? null : Number((value * 100).toFixed(1));
      });
      return { name: TOPIC_NAMES[key], values };
    });
  }
  function formatCaptureTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString("sv-SE", { hour12: false });
  }
  function mergeAvailable(previous, incoming) {
    if (incoming == null || incoming === "" || Array.isArray(incoming) && !incoming.length) return previous;
    if (typeof incoming !== "object" || Array.isArray(incoming)) return incoming;
    const fields = previous && typeof previous === "object" ? previous : {};
    return Object.fromEntries([.../* @__PURE__ */ new Set([...Object.keys(fields), ...Object.keys(incoming)])].flatMap((key) => {
      const value = mergeAvailable(
        Object.hasOwn(fields, key) ? fields[key] : void 0,
        Object.hasOwn(incoming, key) ? incoming[key] : void 0
      );
      return value === void 0 ? [] : [[key, value]];
    }));
  }
  function progressPeriodStart(timestamp, period) {
    const date = new Date(timestamp);
    date.setHours(0, 0, 0, 0);
    if (period !== "today") {
      date.setDate(date.getDate() - (date.getDay() + 6) % 7 - (period === "last_week" ? 7 : 0));
    }
    return date.getTime();
  }
  function mergeProgressPeriods(previous, incoming, previousAt, capturedAt) {
    const noProgressFlags = { today: "did_make_progress_today", last_week: "did_make_progress_last_week" };
    const periods = {};
    for (const [key] of PROGRESS_PERIODS) {
      const next = incoming?.[key];
      const changes = next?.progress_improvement_info_per_topic;
      const explicitlyEmpty = Array.isArray(next?.sorted_topics) && next.sorted_topics.length === 0 && changes && !Object.keys(changes).length;
      if (explicitlyEmpty || incoming?.[noProgressFlags[key]] === false && !Object.values(changes || {}).some((topic) => PROGRESS_METRICS.some((metric) => {
        const delta = getProgressDelta(topic?.[metric]);
        return delta !== null && delta !== 0;
      }))) {
        continue;
      }
      const samePeriod = progressPeriodStart(previousAt, key) === progressPeriodStart(capturedAt, key);
      const merged = mergeAvailable(samePeriod ? previous?.[key] : void 0, next);
      if (merged) periods[key] = merged;
    }
    return periods;
  }
  function getProgressAccount(response) {
    return response?.profile?.email || response?.profile?.username;
  }
  function getReportTopicName(key) {
    return Object.hasOwn(TOPIC_NAMES, key) ? TOPIC_NAMES[key] : "未命名章节";
  }
  var PROGRESS_PERIODS = [["today", "今天"], ["cur_week", "本周"], ["last_week", "上周"]];
  var PROGRESS_METRICS = ["0", "1", "2", "3", "4", "Dec25"];
  var PROGRESS_HEADERS = ["章节", "等级 1", "等级 2", "等级 3", "等级 4", "等级 5", EXAM_ABILITY_LABEL];
  function getDailyPractice(mockExam) {
    const result = (correct, wrong) => {
      const total = Number.isFinite(correct) && Number.isFinite(wrong) ? correct + wrong : null;
      const accuracy = total > 0 ? Number((correct / total * 100).toFixed(1)) : null;
      return { correct, wrong, total, accuracy };
    };
    return (mockExam?.correctness_info_per_day || []).map((day) => ({
      date: day.date,
      all: result(day.num_correct_all_stages, day.num_wrong_all_stages),
      mock: result(day.num_correct_mock_exam_only, day.num_wrong_mock_exam_only),
      tutor: Number.isFinite(day.num_tutor_all_stages) ? day.num_tutor_all_stages : null
    }));
  }
  function getProgressDelta(change) {
    const { old_progress: previous, new_progress: current } = change || {};
    return Number.isFinite(previous) && Number.isFinite(current) ? (current - previous) * 100 : null;
  }
  function getChapterChanges(period, excludeKeys) {
    const topics = period?.progress_improvement_info_per_topic || {};
    const keys = [.../* @__PURE__ */ new Set([...period?.sorted_topics || [], ...orderedTopics(Object.keys(topics), excludeKeys)])];
    return keys.filter((key) => !excludeKeys.has(key)).flatMap((key) => {
      const deltas = PROGRESS_METRICS.map((metric) => {
        const delta = getProgressDelta(topics[key]?.[metric]);
        return delta === null ? null : Number(delta.toFixed(2));
      });
      return deltas.some((value) => value !== null) ? [[getReportTopicName(key), ...deltas]] : [];
    });
  }
  function formatProgressDelta(value) {
    return value === null ? "—" : `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
  }

  // src/features/learning-progress/report-format.js
  function buildPureMarkdownReport(json, capturedAt, asOf) {
    if (!json || !json.status) return null;
    const status = json.status || {};
    const profile = json.profile || {};
    const survey = profile.surveyContent || {};
    const reportInfo = status.progress_report_info || {};
    const mockExam = reportInfo.mock_exam_correct_rate_info || {};
    const wrongInfo = reportInfo.wrong_problem_reason_info || {};
    const changeInfo = asOf === void 0 ? reportInfo.period_to_progress_change_info || {} : mergeProgressPeriods(reportInfo.period_to_progress_change_info, null, capturedAt, asOf);
    const detailed = status.topic_to_detailedProgress || {};
    const compSkillInfo = status.computational_skill_info_all_topic || {};
    const yellowDots = status.topics_with_yellowDot || [];
    const inApp = profile.inAppMessageInfo || {};
    const excludeKeys = getExcludeKeys(profile.examType);
    const examName = profile.examType === 1 ? "数学一 (数一)" : profile.examType === 2 ? "数学二 (数二)" : profile.examType === 3 ? "数学三 (数三)" : "考研数学";
    let md = `## 1. 考生档案与学习概况

`;
    md += `- **学员昵称**：${profile.nickname || "考研学员"}
`;
    md += `- **报考科目**：**${examName}**
`;
    md += `- **目标年份**：${survey.examYear || "2027"} 年 | **目标分数**：${survey.targetScore || "105-120"} 分
`;
    md += `- **参考教材与视频**：${survey.usingTextBookcalc || "未指定"} / ${survey.usingVideocalc || "未指定"}
`;
    md += `- **累计刷题时长**：${inApp.totalTimeSpent ? (inApp.totalTimeSpent / 36e5).toFixed(1) + " 小时" : "未知"}
`;
    md += `- **完成辅导 Session**：${inApp.numFinishedTutorSession || 0} 次
`;
    if (yellowDots.length > 0) {
      const yellowNames = orderedTopics(yellowDots, excludeKeys).map(getReportTopicName).join("、");
      if (yellowNames) {
        md += `- ⚠️ **须优先消灭小黄点章节**：${yellowNames}
`;
      }
    }
    md += `
`;
    md += `## 2. 核心章节熟练度分布 (Level 1 ~ Level 5)

`;
    const rows = getProgressRows(status, excludeKeys);
    const showExamAbility = rows.some((row) => row.examAbility !== null);
    const dateHeader = showExamAbility ? ` ${EXAM_ABILITY_LABEL} |` : "";
    md += `| 章节名称 | 综合熟练度 | 抗生锈熟练度 | L1 (基础%) | L2 (进阶%) | L3 (熟练%) | L4 (拔高%) | L5 (通精%) |${dateHeader}
`;
    md += `|${" :--- |".repeat(showExamAbility ? 9 : 8)}
`;
    for (const { key, levels, score, noRustyScore, examAbility } of rows) {
      const topicName = getReportTopicName(key);
      const rawScore = Number.isFinite(score) ? (score * 100).toFixed(1) + "%" : "—";
      const noRusty = Number.isFinite(noRustyScore) ? (noRustyScore * 100).toFixed(1) + "%" : "—";
      const levelCells = Array.from({ length: 5 }, (_, index) => ` ${Number.isFinite(levels[index]) ? (levels[index] * 100).toFixed(1) + "%" : "—"} |`).join("");
      const dateCell = showExamAbility ? ` ${examAbility ?? "—"} |` : "";
      md += `| **${topicName}** | **${rawScore}** | ${noRusty} |${levelCells}${dateCell}
`;
    }
    md += `
## 3. 知识点三维能力拆解 (概念 / 简单应用 / 综合技巧)

`;
    md += `| 章节名称 | 💡 概念掌握 (CONCEPTS) | 🛠️ 简单应用 (APPLICATION) | ⚡ 综合技巧 (COMBO) |
`;
    md += `| :--- | :--- | :--- | :--- |
`;
    for (const key of orderedTopics(Object.keys(detailed), excludeKeys)) {
      const dims = detailed[key];
      if (dims && (dims.CONCEPTS > 0 || dims.SIMPLE_APPLICATION > 0 || dims.COMBO_SKILL > 0)) {
        const topicName = getReportTopicName(key);
        const concepts = Number.isFinite(dims.CONCEPTS) ? (dims.CONCEPTS * 100).toFixed(1) + "%" : "—";
        const app = Number.isFinite(dims.SIMPLE_APPLICATION) ? (dims.SIMPLE_APPLICATION * 100).toFixed(1) + "%" : "—";
        const combo = Number.isFinite(dims.COMBO_SKILL) ? (dims.COMBO_SKILL * 100).toFixed(1) + "%" : "—";
        md += `| **${topicName}** | ${concepts} | ${app} | ${combo} |
`;
      }
    }
    md += `
## 4. 重计算题硬核能力明细

`;
    md += `| 章节名称 | 重计算题接触数 | 独立做对率 | 二次尝试修正次数 |
`;
    md += `| :--- | :--- | :--- | :--- |
`;
    for (const key of orderedTopics(Object.keys(compSkillInfo), excludeKeys)) {
      const info = compSkillInfo[key];
      if (info && info.num_seen_computational_heavy_problems > 0) {
        const name = getReportTopicName(key);
        const ratio = Number.isFinite(info.correct_ratio) ? (info.correct_ratio * 100).toFixed(1) + "%" : "—";
        md += `| **${name}** | ${info.num_seen_computational_heavy_problems} 题 | **${ratio}** | ${info.num_2nd_attempt_numerical_problems} 次 |
`;
      }
    }
    const daily = getDailyPractice(mockExam);
    if (daily.length) {
      md += `
## 5. 每日综合刷题与纯综测

`;
      md += `| 日期 | 综合题量 | 综合做对 | 综合做错 | 综合正确率 | 纯综测题量 | 纯综测正确率 | 辅导题量 |
`;
      md += `|${" :--- |".repeat(8)}
`;
      const accuracy = (value) => value === null ? "—" : value.toFixed(1) + "%";
      for (const { date, all, mock, tutor } of daily) {
        md += `| ${date} | ${all.total ?? "—"} | ${all.correct ?? "—"} | ${all.wrong ?? "—"} | ${accuracy(all.accuracy)} | ${mock.total ?? "—"} | ${accuracy(mock.accuracy)} | ${tutor ?? "—"} |
`;
      }
    }
    if (wrongInfo && wrongInfo.total_num_wrong > 0) {
      md += `
## 6. 做错原因归因与诊断

`;
      md += `- **记录错题总数**：${wrongInfo.total_num_wrong} 题
`;
      md += `- **因做题速度过快粗心导致错题**：${wrongInfo.total_num_wrong_due_to_answer_too_fast || 0} 题
`;
      md += `- **成功通过 Tutor 辅导阶段**：${wrongInfo.total_num_success_tutor_session || 0} 次
`;
      md += `- **未成功通过 Tutor 辅导阶段**：${wrongInfo.total_num_failed_tutor_session || 0} 次
`;
    }
    const periods = PROGRESS_PERIODS.map(([key, label]) => [label, getChapterChanges(changeInfo[key], excludeKeys)]).filter(([, rows2]) => rows2.length);
    if (periods.length) {
      md += `
## 7. 章节进步幅度（百分点）

`;
      for (const [label, rows2] of periods) {
        md += `### ${label}

| ${PROGRESS_HEADERS.join(" | ")} |
`;
        md += `|${" :--- |".repeat(PROGRESS_HEADERS.length)}
`;
        for (const [chapter, ...deltas] of rows2) {
          md += `| ${chapter} | ${deltas.map(formatProgressDelta).join(" | ")} |
`;
        }
        md += "\n";
      }
    }
    return md;
  }

  // src/features/learning-progress/index.js
  var CACHE_KEY = "znx-exporter-session";
  var PROGRESS_TIMEOUT = 1e4;
  var TOPIC_DETAIL_FIELDS = [
    "topic",
    "topic_without_rusty",
    "topic_to_final_progress",
    "topic_to_final_progress_with_self_check_obs",
    "topic_to_shortTermMem_final_progress_with_self_check_obs",
    "topic_to_detailedProgress",
    "computational_skill_info_all_topic"
  ];
  function startLearningProgress() {
    const win = window;
    const pageLoad = performance.timeOrigin;
    let progressSnapshot = null;
    let pendingProgress = Promise.resolve();
    const observedThisPage = /* @__PURE__ */ new Set();
    const snapshotListeners = /* @__PURE__ */ new Set();
    function mergeLevelProgress(previous, incoming) {
      return Object.fromEntries(Object.entries(incoming).flatMap(([key, rates]) => {
        if (!Array.isArray(rates) || !rates.some(Number.isFinite)) return [];
        const prior = previous[key] || [];
        const merged = Array.from({ length: Math.max(rates.length, prior.length) }, (_, index) => Number.isFinite(rates[index]) ? rates[index] : prior[index]);
        return [[key, merged]];
      }));
    }
    function hasValue(value) {
      if (value == null || value === "") return false;
      return typeof value === "object" ? Object.values(value).some(hasValue) : true;
    }
    function readSessionSnapshot() {
      try {
        return JSON.parse(sessionStorage.getItem(CACHE_KEY));
      } catch {
        return null;
      }
    }
    function saveSessionSnapshot() {
      if (!progressSnapshot?.account) return;
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(progressSnapshot));
      } catch {
      }
    }
    function captureProgress(response) {
      const previousSnapshot = progressSnapshot;
      const profile = response?.profile;
      const account = getProgressAccount(response) || previousSnapshot?.account;
      if (account !== progressSnapshot?.account || profile?.examType && profile.examType !== progressSnapshot?.data.profile?.examType) observedThisPage.clear();
      const stored = progressSnapshot || account && readSessionSnapshot();
      const previous = stored?.account === account && (!profile?.examType || profile.examType === stored?.data?.profile?.examType) ? stored : null;
      const status = response?.status;
      const levels = status ? getLevelsData(status) : {};
      const topicMaps = Object.fromEntries(TOPIC_DETAIL_FIELDS.map((field) => [field, status?.[field]]));
      if (!hasValue(levels) && !hasValue(topicMaps)) {
        progressSnapshot = previous || null;
        notifySnapshot({ previousSnapshot, snapshot: progressSnapshot, subjects: [] });
        return progressSnapshot;
      }
      const info = status.progress_report_info || {};
      const capturedAt = Date.now();
      const receivedAt = {};
      for (const [field, topics] of Object.entries(topicMaps)) {
        receivedAt[field] = Object.fromEntries(Object.entries(topics || {}).filter(([, value]) => hasValue(value)).map(([key]) => [key, capturedAt]));
      }
      const data = mergeAvailable(previous?.data, {
        profile: profile && {
          examType: profile.examType,
          nickname: profile.nickname,
          surveyContent: profile.surveyContent && {
            examYear: profile.surveyContent.examYear,
            targetScore: profile.surveyContent.targetScore,
            usingTextBookcalc: profile.surveyContent.usingTextBookcalc,
            usingVideocalc: profile.surveyContent.usingVideocalc
          },
          inAppMessageInfo: profile.inAppMessageInfo && {
            totalTimeSpent: profile.inAppMessageInfo.totalTimeSpent,
            numFinishedTutorSession: profile.inAppMessageInfo.numFinishedTutorSession
          }
        },
        status: {
          ...topicMaps,
          progress_report_info: {
            progress_info_per_topic_all_module: mergeLevelProgress(getLevelsData(previous?.data?.status || {}), levels),
            mock_exam_correct_rate_info: info.mock_exam_correct_rate_info,
            wrong_problem_reason_info: info.wrong_problem_reason_info
          }
        }
      });
      if (Array.isArray(status.topics_with_yellowDot)) data.status.topics_with_yellowDot = status.topics_with_yellowDot;
      const previousPeriods = previous?.data.status.progress_report_info?.period_to_progress_change_info;
      data.status.progress_report_info.period_to_progress_change_info = mergeProgressPeriods(
        previousPeriods,
        info.period_to_progress_change_info,
        previous?.capturedAt,
        capturedAt
      );
      const unchanged = previous && buildPureMarkdownReport(previous.data) === buildPureMarkdownReport(data);
      const unchangedRefreshes = unchanged ? (previous.unchangedRefreshes || 0) + (previous.pageLoad !== pageLoad ? 1 : 0) : 0;
      const observed = getObservedSubjects(status);
      observed.forEach((subject) => observedThisPage.add(subject.id));
      progressSnapshot = {
        account,
        data,
        capturedAt,
        pageLoad,
        unchangedRefreshes,
        receivedAt: mergeAvailable(previous?.receivedAt, receivedAt),
        subjectAt: { ...previous?.subjectAt, ...Object.fromEntries(observed.map((subject) => [subject.id, capturedAt])) },
        lastCopy: previous?.lastCopy
      };
      saveSessionSnapshot();
      notifySnapshot({ previousSnapshot, snapshot: progressSnapshot, subjects: observed });
      return progressSnapshot;
    }
    function isProgressRequest(input) {
      const url = typeof input === "string" ? input : input?.url || input?.href;
      return typeof url === "string" && /^(?:[^?#]*\/)?getUserProfile(?:Diagram(?:Last)?)?\/?(?:[?#]|$)/.test(url);
    }
    function queueProgressCapture(read, background = true) {
      const deadline = Date.now() + PROGRESS_TIMEOUT;
      const capture = pendingProgress.then(async () => {
        if (Date.now() >= deadline) return null;
        if (background) {
          await new Promise((resolve) => {
            if (win.requestIdleCallback) win.requestIdleCallback(resolve, { timeout: 1e3 });
            else win.setTimeout(resolve, 0);
          });
        }
        const remaining = deadline - Date.now();
        if (remaining <= 0) return null;
        let timer;
        try {
          const timeout = new Promise((resolve) => {
            timer = win.setTimeout(resolve, remaining);
          });
          const data = await Promise.race([read(), timeout]);
          return data ? { data, snapshot: captureProgress(data) } : null;
        } finally {
          win.clearTimeout(timer);
        }
      }).catch(() => null);
      pendingProgress = capture;
      return capture;
    }
    function waitForProgress(task, signal) {
      if (signal.aborted) return Promise.resolve(null);
      return new Promise((resolve) => {
        const finish = (value) => {
          signal.removeEventListener("abort", abort);
          resolve(value);
        };
        const abort = () => finish(null);
        signal.addEventListener("abort", abort, { once: true });
        task.then(finish);
      });
    }
    try {
      const XHR = win.XMLHttpRequest.prototype;
      const originalOpen = XHR.open;
      const originalSend = XHR.send;
      const progressRequests = /* @__PURE__ */ new WeakSet();
      XHR.open = function(method, url) {
        const result = originalOpen.apply(this, arguments);
        if (isProgressRequest(url)) progressRequests.add(this);
        else progressRequests.delete(this);
        return result;
      };
      XHR.send = function() {
        if (!progressRequests.has(this)) return originalSend.apply(this, arguments);
        const collect = () => {
          if (!this.status) return;
          try {
            const text = this.responseText;
            queueProgressCapture(() => JSON.parse(text));
          } catch {
          }
        };
        this.addEventListener("loadend", collect, { once: true });
        try {
          return originalSend.apply(this, arguments);
        } catch (error) {
          this.removeEventListener("loadend", collect);
          throw error;
        }
      };
    } catch (e) {
    }
    const originalFetch = win.fetch;
    try {
      win.fetch = function(...args) {
        const request = originalFetch.apply(this, args);
        if (isProgressRequest(args[0])) {
          request.then((response) => {
            const clone = response.clone();
            queueProgressCapture(() => clone.json());
          }).catch(() => {
          });
        }
        return request;
      };
    } catch (e) {
    }
    async function fetchFullJsonActively(accept, signal = AbortSignal.timeout(PROGRESS_TIMEOUT)) {
      const candidateUrls = [
        "/getUserProfileDiagramLast",
        "/getUserProfile",
        "/getUserProfileDiagram",
        "https://app.bestzixue.com/getUserProfileDiagramLast",
        "https://app.bestzixue.com/getUserProfile",
        "https://app.zhinengxing.com/getUserProfileDiagramLast",
        "https://app.zhinengxing.com/getUserProfile"
      ];
      for (const url of candidateUrls) {
        if (signal?.aborted) break;
        if (accept && new URL(url, location.href).origin !== location.origin) continue;
        try {
          const res = await originalFetch.call(win, url, { credentials: "include", cache: "no-store", signal });
          if (res.ok) {
            const capture = queueProgressCapture(async () => {
              if (signal.aborted) return null;
              const data = await res.json();
              return !signal.aborted && (!accept || accept(data)) ? data : null;
            }, false);
            const { snapshot } = await waitForProgress(capture, signal) || {};
            if (snapshot) return snapshot;
          }
        } catch (e) {
        }
      }
      return null;
    }
    function notifySnapshot(update) {
      for (const listener of snapshotListeners) listener(update);
    }
    function saveCopy(snapshot, fingerprint) {
      if (progressSnapshot && progressSnapshot.account === snapshot.account) {
        progressSnapshot.lastCopy = { fingerprint, pageLoad: snapshot.pageLoad };
        saveSessionSnapshot();
      }
    }
    return {
      pageLoad,
      readSnapshot: () => progressSnapshot,
      hasObservedSubject: (subject) => observedThisPage.has(subject.id),
      waitForPending: (signal) => waitForProgress(pendingProgress, signal),
      fetchSnapshot: fetchFullJsonActively,
      saveCopy,
      subscribe(listener) {
        snapshotListeners.add(listener);
      }
    };
  }

  // src/features/learning-progress/controls.js
  var registeredTabs = /* @__PURE__ */ new Map();
  var tabObserver;
  function syncLearningTabs() {
    const historyTab = document.getElementById("modulePageTabs历史");
    const tabContainer = historyTab?.closest(".MuiTabs-flexContainer");
    if (!tabContainer) return;
    for (const [id, createTab] of registeredTabs) {
      if (document.getElementById(id)) continue;
      const button = document.createElement("button");
      button.id = id;
      button.className = historyTab.className.replace("Mui-selected", "").trim();
      button.tabIndex = -1;
      button.type = "button";
      button.role = "tab";
      button.setAttribute("aria-selected", "false");
      const wrapper = document.createElement("span");
      wrapper.className = historyTab.querySelector(".MuiTab-wrapper")?.className || "MuiTab-wrapper";
      const ripple = document.createElement("span");
      ripple.className = "MuiTouchRipple-root";
      button.append(wrapper, ripple);
      createTab(button, wrapper);
      tabContainer.appendChild(button);
    }
  }
  function registerLearningTab(id, createTab) {
    registeredTabs.set(id, createTab);
    if (!tabObserver) {
      tabObserver = new MutationObserver(syncLearningTabs);
      tabObserver.observe(document.body, { childList: true, subtree: true });
    }
    syncLearningTabs();
  }
  function showLearningNotice(message, isError = false) {
    let toast = document.getElementById("znx-export-copy-notice");
    if (toast) toast.remove();
    const scheme = document.documentElement.getAttribute("data-darkreader-scheme");
    const isDark = scheme ? scheme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    toast = document.createElement("div");
    toast.id = "znx-export-copy-notice";
    const toastBg = isError ? isDark ? "linear-gradient(135deg, rgba(239, 68, 68, 0.88) 0%, rgba(185, 28, 28, 0.78) 100%)" : "linear-gradient(135deg, rgba(254, 226, 226, 0.95) 0%, rgba(252, 165, 165, 0.85) 100%)" : isDark ? "linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(30, 41, 59, 0.72) 100%)" : "linear-gradient(135deg, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.35) 100%)";
    const toastBorder = isError ? isDark ? "rgba(252, 165, 165, 0.45)" : "rgba(239, 68, 68, 0.4)" : isDark ? "rgba(56, 189, 248, 0.45)" : "rgba(255, 255, 255, 0.6)";
    const toastColor = isError ? isDark ? "#ffffff" : "#991b1b" : isDark ? "#38bdf8" : "#1e293b";
    const toastShadow = isDark ? "0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25)" : "0 10px 30px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.8)";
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
    toast.setAttribute("role", isError ? "alert" : "status");
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateX(-50%) translateY(0) scale(1)";
    });
    setTimeout(() => {
      if (toast && toast.parentNode) {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(-50%) translateY(-12px) scale(0.95)";
        setTimeout(() => toast.remove(), 350);
      }
    }, 6500);
  }

  // src/features/report-export.js
  function getSectionCoverage(snapshot) {
    const { status, profile } = snapshot.data;
    const levels = getLevelsData(status);
    const excludeKeys = getExcludeKeys(profile?.examType);
    const hasCoreDetail = (key) => ["topic", "topic_without_rusty", "topic_to_final_progress"].some((field) => Number.isFinite(status[field]?.[key]));
    return SUBJECTS.flatMap(({ name, topics }) => {
      const keys = topics.filter((key) => !excludeKeys.has(key));
      const reportedKeys = keys.filter((key) => Array.isArray(levels[key]) && levels[key].some((rate) => rate > 0) || hasCoreDetail(key));
      if (!keys.length || name === "概率论" && !reportedKeys.length) return [];
      const times = Object.values(snapshot.receivedAt || {}).flatMap((topicTimes) => keys.map((key) => topicTimes?.[key]).filter(Number.isFinite));
      const incomplete = !keys.some(hasCoreDetail) || reportedKeys.some((key) => !hasCoreDetail(key));
      return [{ name, times, incomplete }];
    });
  }
  function buildSourceNotes(snapshot, sections) {
    return sections.map(({ name, times, incomplete }) => {
      if (!times.length) return name + "明细尚未获取";
      const oldest = Math.min(...times);
      const latest = Math.max(...times);
      return name + " " + formatCaptureTime(oldest) + (latest !== oldest ? " 至 " + formatCaptureTime(latest) : "") + (oldest < snapshot.capturedAt ? "（含缓存）" : "") + (incomplete ? "（明细不全）" : "");
    }).join("；");
  }
  async function fingerprintReport(report) {
    try {
      const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(report));
      return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
    } catch {
      return report;
    }
  }
  function recordSuccessfulCopy(progress2, snapshot, fingerprint) {
    const prior = snapshot.lastCopy;
    const same = prior?.fingerprint === fingerprint;
    const refreshed = snapshot.pageLoad === progress2.pageLoad && prior?.pageLoad !== progress2.pageLoad;
    progress2.saveCopy(snapshot, fingerprint);
    const captured = formatCaptureTime(snapshot.capturedAt);
    const source = snapshot.pageLoad !== progress2.pageLoad ? "本次未取得新的有效数据，正在使用 " + captured + " 的缓存。" : "数据获取于 " + captured + "。";
    if (!same) return "已复制。" + source;
    if (snapshot.pageLoad !== progress2.pageLoad) return "已复制，内容与上次一致。" + source;
    if (refreshed && snapshot.unchangedRefreshes >= 2) return "已于 " + captured + " 重新获取，数据暂无变化。完成新的练习或测试后，可以再导出看看。";
    if (refreshed) return "已于 " + captured + " 重新获取，内容与上次相同。";
    if (snapshot.unchangedRefreshes > 0) return "已复制，内容与上次一致。" + source;
    return "已复制，内容与上次相同。可刷新网页重新获取。" + source;
  }
  function mountLearningReport(progress2) {
    registerLearningTab("modulePageTabs导出", (exportBtn, wrapper) => {
      wrapper.innerHTML = `
            <svg class="MuiSvgIcon-root" focusable="false" viewBox="0 0 24 24" aria-hidden="true" id="exportIconSvg">
                <path fill="none" d="M0 0h24v24H0V0z"></path>
                <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"></path>
            </svg>
            <span id="exportTabText">导出报告</span>
        `;
      exportBtn.addEventListener("click", async () => {
        if (exportBtn.disabled) return;
        exportBtn.disabled = true;
        const textSpan = exportBtn.querySelector("#exportTabText");
        const iconSvg = exportBtn.querySelector("#exportIconSvg");
        const originalText = "导出报告";
        try {
          textSpan.innerText = "生成中...";
          const signal = AbortSignal.timeout(PROGRESS_TIMEOUT);
          await progress2.waitForPending(signal);
          const snapshot = progress2.readSnapshot() || await progress2.fetchSnapshot(void 0, signal);
          if (!snapshot) {
            showLearningNotice("尚未获取进度数据。请确认已登录，再刷新网页。", true);
            return;
          }
          const reportContent = buildPureMarkdownReport(snapshot.data, snapshot.capturedAt, Date.now());
          if (!reportContent) {
            showLearningNotice("进度数据不完整，请刷新网页后再导出。", true);
            return;
          }
          const captured = formatCaptureTime(snapshot.capturedAt);
          const date = captured.slice(0, 10).replaceAll("-", "/");
          const sections = getSectionCoverage(snapshot);
          const sources = buildSourceNotes(snapshot, sections);
          const missing = sections.filter((section) => section.incomplete).map((section) => section.name).join("、");
          const warning = missing ? missing + "明细不全。请切换到对应科目并刷新，再导出完整报告。" : "";
          if (warning) showLearningNotice(warning, true);
          const reportMarkdown = `# 知能行${date}导出报告

- **数据获取时间**：${captured}
` + (sources ? `- **各科明细**：${sources}
` : "") + `
${reportContent}`;
          const copySuccess = await copyText(reportMarkdown, "诊断报告");
          if (copySuccess) {
            const fingerprint = await fingerprintReport(reportContent);
            const feedback = recordSuccessfulCopy(progress2, snapshot, fingerprint);
            showLearningNotice(warning ? warning + "\n" + feedback : feedback, Boolean(warning));
            textSpan.innerText = "复制成功!";
            textSpan.style.color = "#4ade80";
            if (iconSvg) iconSvg.style.color = "#4ade80";
            setTimeout(() => {
              textSpan.innerText = originalText;
              textSpan.style.color = "";
              if (iconSvg) iconSvg.style.color = "";
            }, 2500);
          }
        } catch (err) {
          console.error("【知能行 AI 导出器】导出报告运行时异常:", err);
          showLearningNotice("导出报告失败：" + (err.message || err), true);
        } finally {
          exportBtn.disabled = false;
          if (textSpan && textSpan.innerText === "生成中...") {
            textSpan.innerText = originalText;
          }
        }
      });
    });
  }

  // src/features/dashboard.js
  var REFRESH_KEY = "znx-dashboard-subject-refresh";
  function mountLearningDashboard(progress2) {
    let echartsLoad = null;
    function loadECharts() {
      if (echartsLoad) return echartsLoad;
      echartsLoad = new Promise((resolve) => {
        const script = document.createElement("script");
        script.id = "echarts-lib";
        script.src = "https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js";
        const finish = (loaded) => {
          if (!loaded) {
            script.remove();
            echartsLoad = null;
          }
          resolve(loaded);
        };
        script.onload = () => finish(typeof window.echarts?.init === "function");
        script.onerror = () => finish(false);
        document.head.appendChild(script);
      });
      return echartsLoad;
    }
    let refreshingSubject = null;
    let dashboardRefreshMessage = "";
    let dashboardCachedSubject = null;
    let dashboardRenderPending = false;
    function scheduleDashboardRender() {
      const isOpen = () => document.getElementById("znx-dashboard-modal")?.style.display === "block";
      if (dashboardRenderPending || refreshingSubject || !isOpen()) return;
      dashboardRenderPending = true;
      requestAnimationFrame(() => {
        dashboardRenderPending = false;
        if (!refreshingSubject && isOpen()) renderCharts();
      });
    }
    function getCurrentSubject() {
      const titles = Array.from(document.querySelectorAll(".MuiAppBar-root button"), (button) => button.textContent.trim());
      const fromTitle = SUBJECTS.find((subject) => titles.some((title) => title.endsWith("-" + subject.nativeName)));
      if (fromTitle) return fromTitle;
      try {
        const active = localStorage.getItem("activeModule");
        return SUBJECTS.find((subject) => subject.module === active);
      } catch {
        return null;
      }
    }
    function renderDashboardCoverage() {
      const panel = document.getElementById("znx-dashboard-coverage");
      if (!panel) return;
      const snapshot = progress2.readSnapshot();
      const profile = snapshot?.data.profile;
      const observed = getObservedSubjects(snapshot?.data.status || {});
      const excluded = profile?.examType ? getExcludeKeys(profile.examType) : /* @__PURE__ */ new Set();
      const current = getCurrentSubject();
      const focused = panel.contains(document.activeElement) && document.activeElement.dataset.znxRefreshSubject;
      panel.innerHTML = `<div style="display:flex;gap:12px;flex-wrap:wrap">
            ${SUBJECTS.map((subject) => {
        const applicable = subject.topics.some((topic) => !excluded.has(topic));
        const acquired = observed.includes(subject);
        const time = snapshot?.subjectAt?.[subject.id];
        const cached = acquired && dashboardCachedSubject === subject;
        const status = !applicable ? "不在考纲" : cached ? "缓存数据" : acquired ? "已获取" : "待获取";
        const color = !applicable ? "#475569" : acquired && !cached ? "#166534" : "#92400e";
        const action = refreshingSubject === subject ? "刷新中…" : current === subject ? "刷新数据" : "跳转并刷新";
        return `<div data-znx-subject="${subject.id}" style="flex:1 1 210px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:#f8fafc;border:1px solid #dbe4ef;border-radius:8px">
                    <div><strong>${subject.name}</strong> <span style="color:${color}">${status}</span>
                    ${applicable && acquired && Number.isFinite(time) ? `<small style="display:block;color:#475569">${formatCaptureTime(time)}</small>` : ""}</div>
                    ${applicable ? `<button type="button" data-znx-refresh-subject="${subject.id}"
                        aria-label="${subject.name} ${action}" ${refreshingSubject ? "disabled" : ""}
                        style="padding:6px 10px;color:#1e3a8a;background:white;border:1px solid #a5b4c8;border-radius:6px">${action}</button>` : ""}
                </div>`;
      }).join("")}
        </div><p role="status" style="color:#374151;margin:8px 0 0"></p>`;
      panel.querySelector('[role="status"]').textContent = dashboardRefreshMessage || (snapshot ? "" : "尚未收到进度数据，可以选择科目刷新。");
      panel.querySelectorAll("[data-znx-refresh-subject]").forEach((button) => {
        const subject = SUBJECTS.find((item) => item.id === button.dataset.znxRefreshSubject);
        button.onclick = () => refreshDashboardSubject(subject);
        if (focused === subject.id) button.focus({ preventScroll: true });
      });
    }
    async function waitForSubjectUi(find) {
      const deadline = performance.now() + 4e3;
      do {
        const result = find();
        if (result) return result;
        await new Promise((resolve) => setTimeout(resolve, 80));
      } while (performance.now() < deadline);
      return null;
    }
    function getSubjectDialog() {
      return Array.from(document.querySelectorAll('.MuiDialog-paper[role="dialog"]')).find((dialog) => dialog.querySelector(".MuiDialogTitle-root h2")?.textContent.trim() === "切换到其他科目" && !dialog.closest('[aria-hidden="true"]') && dialog.getClientRects().length);
    }
    async function collectDashboardSubject(subject, account, afterNavigation = false) {
      const signal = AbortSignal.timeout(PROGRESS_TIMEOUT);
      await progress2.waitForPending(signal);
      const acceptedAccount = (snapshot2) => !!snapshot2 && (!account || snapshot2.account === account);
      const receivedOnPage = () => acceptedAccount(progress2.readSnapshot()) && progress2.hasObservedSubject(subject);
      let acquired = afterNavigation && receivedOnPage();
      if (!acquired) {
        const response = await progress2.fetchSnapshot((data) => (!account || getProgressAccount(data) === account) && getObservedSubjects(data.status || {}).includes(subject), signal);
        acquired = !!response || afterNavigation && receivedOnPage();
      }
      if (acquired) {
        finishDashboardRefresh(subject.name + "数据已刷新。");
        return;
      }
      const snapshot = progress2.readSnapshot();
      const hasCache = acceptedAccount(snapshot) && getObservedSubjects(snapshot.data.status).includes(subject);
      const time = snapshot?.subjectAt?.[subject.id];
      const cacheNote = hasCache ? "仍显示" + (Number.isFinite(time) ? " " + formatCaptureTime(time) + " 的" : "上次获取的") + "缓存。" : "";
      finishDashboardRefresh("本次未收到" + subject.name + "数据。" + cacheNote + "可在对应科目页面重试。", hasCache ? subject : null);
    }
    function finishDashboardRefresh(message, cachedSubject = null) {
      refreshingSubject = null;
      dashboardRefreshMessage = message;
      dashboardCachedSubject = cachedSubject;
      if (document.getElementById("znx-dashboard-modal")?.style.display === "block") renderCharts();
    }
    async function refreshDashboardSubject(subject) {
      if (refreshingSubject) return;
      refreshingSubject = subject;
      dashboardRefreshMessage = "正在获取" + subject.name + "数据…";
      dashboardCachedSubject = null;
      renderDashboardCoverage();
      const account = progress2.readSnapshot()?.account;
      if (getCurrentSubject() === subject) {
        await collectDashboardSubject(subject, account);
        return;
      }
      const switchLink = Array.from(document.querySelectorAll('.MuiAppBar-root a[href="#"]')).find((link) => link.textContent.trim() === "切换至其他科目");
      if (!switchLink) {
        finishDashboardRefresh("当前页面没有科目切换入口，请回到训练或进度页再试。");
        return;
      }
      const modal = document.getElementById("znx-dashboard-modal");
      modal.style.display = "none";
      switchLink.click();
      const dialog = await waitForSubjectUi(getSubjectDialog);
      const action = dialog && await waitForSubjectUi(() => Array.from(dialog.querySelectorAll("button")).find((button) => button.textContent.trim() === "切换到" + subject.nativeName));
      if (!action || action.disabled) {
        if (!dialog) modal.style.display = "block";
        finishDashboardRefresh("站点当前无法切换到" + subject.name + "，请查看原生科目切换提示。");
        if (dialog) showLearningNotice(dashboardRefreshMessage, true);
        return;
      }
      const intent = JSON.stringify({ subject: subject.id, account, pageLoad: progress2.pageLoad, expiresAt: Date.now() + 6e4 });
      try {
        sessionStorage.setItem(REFRESH_KEY, intent);
      } catch {
        showLearningNotice("切换后请手动打开数据图表。");
      }
      action.click();
      setTimeout(() => {
        if (refreshingSubject !== subject) return;
        try {
          if (sessionStorage.getItem(REFRESH_KEY) === intent) sessionStorage.removeItem(REFRESH_KEY);
        } catch {
        }
        finishDashboardRefresh("站点尚未完成切换。可在当前页面重新打开数据图表。");
        showLearningNotice(dashboardRefreshMessage, true);
      }, 12e3);
    }
    async function resumeDashboardRefresh() {
      let pending;
      try {
        pending = JSON.parse(sessionStorage.getItem(REFRESH_KEY));
        if (!pending || pending.pageLoad === progress2.pageLoad) return;
        sessionStorage.removeItem(REFRESH_KEY);
      } catch {
        return;
      }
      const subject = SUBJECTS.find((item) => item.id === pending.subject);
      if (!subject || !(pending.expiresAt > Date.now())) return;
      if (!await waitForSubjectUi(() => getCurrentSubject() === subject)) return;
      refreshingSubject = subject;
      dashboardRefreshMessage = "正在获取" + subject.name + "数据…";
      createDashboardModal();
      loadECharts().then((loaded) => {
        if (loaded) scheduleDashboardRender();
        else showLearningNotice("图表加载失败，点击「数据图表」可重试。", true);
      });
      await collectDashboardSubject(subject, pending.account, true);
    }
    function createDashboardModal() {
      const existingModal = document.getElementById("znx-dashboard-modal");
      if (existingModal) {
        existingModal.style.display = "block";
        renderCharts();
        return;
      }
      const modal = document.createElement("div");
      modal.id = "znx-dashboard-modal";
      modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(245, 247, 250, 0.95); z-index: 9999999;
            overflow-y: auto; display: block; padding: 40px; box-sizing: border-box;
            backdrop-filter: blur(10px);
        `;
      const closeBtn = document.createElement("button");
      closeBtn.innerHTML = "✖ 关闭大屏";
      closeBtn.style.cssText = `
            position: fixed; top: 20px; right: 40px; padding: 10px 20px;
            background: #ffffff; border: 1px solid #d1d5db; border-radius: 8px;
            cursor: pointer; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            color: #374151; z-index: 10; transition: all 0.2s;
        `;
      closeBtn.onmouseover = () => {
        closeBtn.style.background = "#f3f4f6";
      };
      closeBtn.onmouseout = () => {
        closeBtn.style.background = "#ffffff";
      };
      closeBtn.onclick = () => {
        modal.style.display = "none";
      };
      const title = document.createElement("h1");
      title.innerHTML = "📊 知能行数据全景图";
      title.style.cssText = "text-align: center; color: #1e3a8a; margin-bottom: 30px; font-size: 32px; font-weight: bold;";
      const chartsContainer = document.createElement("div");
      chartsContainer.id = "znx-dashboard-charts";
      chartsContainer.style.cssText = `
            display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(430px, calc((100% - 30px) / 2))), 1fr)); gap: 30px; max-width: 1400px; margin: 0 auto;
        `;
      const chart1 = document.createElement("div");
      chart1.id = "znx-chart-bar";
      chart1.style.cssText = "background: #fff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); padding: 30px; grid-column: 1 / -1; overflow-x: auto;";
      const chart2 = document.createElement("div");
      chart2.id = "znx-chart-radar";
      chart2.style.cssText = "height: 560px; min-width: 0; background: #fff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); padding: 20px;";
      const chart3 = document.createElement("div");
      chart3.id = "znx-chart-line";
      chart3.style.cssText = "height: 560px; min-width: 0; background: #fff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); padding: 20px;";
      chartsContainer.appendChild(chart1);
      chartsContainer.appendChild(chart2);
      chartsContainer.appendChild(chart3);
      const changes = document.createElement("section");
      changes.id = "znx-chart-progress-changes";
      changes.style.cssText = chart1.style.cssText;
      chartsContainer.appendChild(changes);
      modal.appendChild(closeBtn);
      modal.appendChild(title);
      const coverage = document.createElement("section");
      coverage.id = "znx-dashboard-coverage";
      coverage.setAttribute("aria-label", "科目数据采集状态");
      coverage.style.cssText = "max-width:1400px;margin:0 auto 18px;color:#1f2937";
      modal.appendChild(coverage);
      modal.appendChild(chartsContainer);
      document.body.appendChild(modal);
      renderCharts();
    }
    const PROGRESS_SERIES_STYLES = [
      { color: "#ffffff", borderColor: "#64748b", borderWidth: 1 },
      { color: "#16a34a" },
      { color: "#2563eb" },
      { color: "#9333ea" },
      { color: "#ea580c" },
      { color: "#dc2626" }
    ];
    function formatProgressTooltip(points) {
      const content = document.createElement("div");
      content.style.cssText = "display:grid;grid-template-columns:max-content max-content;gap:3px 20px;";
      const title = document.createElement("div");
      title.style.gridColumn = "1 / -1";
      title.textContent = points[0]?.axisValueLabel || "";
      content.append(title);
      for (const { seriesName, seriesIndex, value } of points) {
        const label = document.createElement("span");
        const dot = document.createElement("span");
        const style = PROGRESS_SERIES_STYLES[seriesIndex];
        dot.style.cssText = "display:inline-block;width:10px;height:10px;box-sizing:border-box;border-radius:50%;margin-right:6px";
        dot.style.backgroundColor = style.color;
        if (style.borderWidth) dot.style.border = style.borderWidth + "px solid " + style.borderColor;
        label.append(dot, seriesName);
        const amount = document.createElement("span");
        amount.style.cssText = "text-align:right;font-variant-numeric:tabular-nums;";
        amount.textContent = Number.isFinite(value) ? formatProgressDelta(value) + " 个百分点" : "—";
        content.append(label, amount);
      }
      return content.outerHTML;
    }
    function renderProgressChanges(changeInfo, excludeKeys) {
      const panel = document.getElementById("znx-chart-progress-changes");
      const openDetails = new Set([...panel.querySelectorAll("details[open]")].map((details) => details.dataset.period));
      for (const plot of panel.querySelectorAll("[data-znx-progress-plot]")) {
        echarts.getInstanceByDom(plot)?.dispose();
      }
      const periods = PROGRESS_PERIODS.map(([key, label]) => ({ key, label, rows: getChapterChanges(changeInfo?.[key], excludeKeys) }));
      const values = periods.flatMap(({ rows }) => rows.flatMap(([, ...deltas]) => deltas.filter((value) => value !== null)));
      const min = Math.min(0, Math.floor(Math.min(0, ...values) * 1.1));
      const max = Math.max(1, Math.ceil(Math.max(0, ...values) * 1.1));
      panel.innerHTML = `<h2 style="font-size:20px;margin:0 0 18px">章节进步幅度（百分点）</h2>` + periods.map(({ key, label, rows }) => `
                <section style="padding:16px 0;border-top:1px solid #e5e7eb">
                    <h3 style="font-size:16px;margin:0 0 8px">${label}</h3>
                    ${rows.length ? `
                        <div data-znx-progress-plot="${key}" style="height:${Math.max(210, rows.length * 72 + 90)}px"></div>
                        <details data-period="${key}"${openDetails.has(key) ? " open" : ""}>
                            <summary style="cursor:pointer;width:fit-content;padding:8px 12px;border:1px solid #93c5fd;border-radius:8px;background:#eff6ff;color:#1e40af;font-size:15px;font-weight:700">查看明细</summary>
                            <div style="overflow-x:auto">
                                <table style="width:100%;min-width:620px;margin-top:12px;border-collapse:collapse;text-align:center;font-size:15px;line-height:1.5">
                                    <thead><tr>${PROGRESS_HEADERS.map((name) => `<th scope="col" style="padding:10px">${name}</th>`).join("")}</tr></thead>
                                    <tbody>${rows.map(([chapter, ...deltas]) => `<tr style="border-top:1px solid #e5e7eb">
                                        ${[chapter, ...deltas.map(formatProgressDelta)].map((value) => `<td style="padding:10px">${value}</td>`).join("")}
                                    </tr>`).join("")}</tbody>
                                </table>
                            </div>
                        </details>` : "<p>这个时段暂无章节进步明细。</p>"}
                </section>`).join("");
      for (const { key, rows } of periods) {
        if (!rows.length) continue;
        const plot = panel.querySelector(`[data-znx-progress-plot="${key}"]`);
        const names = PROGRESS_HEADERS.slice(1);
        echarts.init(plot).setOption({
          grid: { left: 8, right: 20, top: 38, bottom: 18, containLabel: true },
          legend: { type: "scroll", top: 0, data: names, icon: "rect" },
          tooltip: { trigger: "axis", formatter: formatProgressTooltip },
          xAxis: { type: "value", min, max },
          yAxis: {
            type: "category",
            inverse: true,
            data: rows.map(([chapter]) => chapter),
            axisLabel: { fontSize: 16, fontWeight: "bold", width: 165, overflow: "truncate" },
            axisLine: { onZero: false },
            splitLine: { show: true, interval: 0, lineStyle: { color: "#cbd5e1", width: 1.25 } }
          },
          series: names.map((name, index) => ({
            name,
            type: "bar",
            barMaxWidth: 7,
            data: rows.map((row) => row[index + 1]),
            itemStyle: PROGRESS_SERIES_STYLES[index],
            markLine: {
              silent: true,
              symbol: "none",
              label: { show: false },
              lineStyle: { type: "solid", color: "#64748b" },
              data: [{ xAxis: 0 }]
            }
          }))
        });
      }
    }
    function getDashboardChart(id) {
      const container = document.getElementById(id);
      return echarts.getInstanceByDom(container) || echarts.init(container);
    }
    function renderMatrixProgressCell(percent, label) {
      return `
            <td style="padding: 15px 10px;">
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center;">
                    <div style="border: 1px solid rgb(69, 101, 155); background: linear-gradient(to right, rgb(121, 179, 82) ${percent}%, white ${percent}%); height: 16px; width: 90%; border-radius: 2px;"></div>
                    <div style="color: #4b5563; font-size: 13px; font-weight: bold; margin-top: 6px;">${label}</div>
                </div>
            </td>
        `;
    }
    function renderCharts() {
      renderDashboardCoverage();
      const snapshot = progress2.readSnapshot();
      const showCharts = !!snapshot && typeof window.echarts?.init === "function";
      document.getElementById("znx-dashboard-charts").style.display = showCharts ? "grid" : "none";
      if (!showCharts) return;
      const { status, profile = {} } = snapshot.data;
      const excludeKeys = getExcludeKeys(profile.examType);
      const rows = getProgressRows(status, excludeKeys);
      const showExamAbility = rows.some((row) => row.examAbility !== null);
      const matrixContainer = document.getElementById("znx-chart-bar");
      let matrixHtml = `
            <div style="font-size: 22px; font-weight: bold; text-align: center; color: #1f2937; margin-bottom: 25px;">各章节熟练度分布 (Level 1 - Level 5)</div>
            <table style="width: 100%; border-collapse: collapse; text-align: center; min-width: 800px;">
                <thead>
                    <tr style="border-bottom: 2px solid #e5e7eb; color: #4b5563; font-size: 15px;">
                        <th style="padding: 15px 10px; text-align: left; width: 20%;">章节名称</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 1 (基础)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 2 (进阶)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 3 (熟练)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 4 (拔高)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 5 (通精)</th>
                        ${showExamAbility ? `<th style="padding: 15px 10px; white-space: nowrap;">${EXAM_ABILITY_LABEL}</th>` : ""}
                    </tr>
                </thead>
                <tbody>
        `;
      for (const { key, levels: rates, examAbility } of rows) {
        matrixHtml += `<tr style="border-bottom: 1px solid #f3f4f6;">`;
        matrixHtml += `<td style="padding: 18px 10px; text-align: left; font-weight: bold; color: #111827; font-size: 16px;">${TOPIC_NAMES[key] || key.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</td>`;
        for (let i = 0; i < 5; i++) {
          const percent = Number.isFinite(rates[i]) ? rates[i] * 100 : null;
          if (percent > 0) {
            matrixHtml += renderMatrixProgressCell(percent, percent.toFixed(1) + "%");
          } else {
            matrixHtml += `
                        <td style="padding: 15px 10px;">
                            <div style="color: #d1d5db; font-size: 13px; font-weight: 500;">${percent === null ? "—" : "0.0%"}</div>
                        </td>
                    `;
          }
        }
        if (showExamAbility) {
          matrixHtml += examAbility === null ? '<td style="padding: 15px 10px;">—</td>' : renderMatrixProgressCell(Number.parseFloat(examAbility), examAbility);
        }
        matrixHtml += `</tr>`;
      }
      matrixHtml += `</tbody></table>`;
      matrixContainer.innerHTML = matrixHtml;
      const radarTopics = getRadarTopics(status, excludeKeys, snapshot.receivedAt?.topic_to_detailedProgress);
      const missingAxes = new Set(radarTopics.filter((topic) => topic.values.every((value) => value === null)).map((topic) => topic.name));
      const radarSeries = RADAR_METRICS.map(([, name], index) => {
        const value = radarTopics.map((topic) => topic.values[index]);
        const partial = value.includes(null);
        return { name, value, symbol: partial ? "none" : "circle", lineStyle: { type: partial ? "dashed" : "solid" } };
      }).filter((series) => series.value.some(Number.isFinite));
      const radarNotes = [
        missingAxes.size ? "* 暂无数据" : "",
        radarSeries.some((series) => series.value.includes(null)) ? "虚线表示该项指标有缺失" : ""
      ].filter(Boolean).join("　");
      const radarChart = getDashboardChart("znx-chart-radar");
      const radarWidth = radarChart.getWidth();
      const radarRadius = Math.max(24, Math.min(radarWidth * 0.34, (radarWidth - 250) / 2, radarChart.getHeight() * 0.43));
      radarChart.setOption({
        title: {
          text: "知识点三维能力雷达",
          left: "center",
          subtext: radarNotes
        },
        tooltip: { formatter: ({ name, value }) => [name, ...radarTopics.map((topic, i) => topic.name + "：" + (Number.isFinite(value?.[i]) ? value[i].toFixed(1) + "%" : "暂无数据"))].join("<br>") },
        legend: { top: "bottom" },
        radar: {
          indicator: radarTopics.map((topic) => ({ name: topic.name, max: 100 })),
          radius: radarRadius,
          axisNameGap: 8,
          axisName: {
            fontSize: 12,
            width: 80,
            overflow: "breakAll",
            formatter: (name) => missingAxes.has(name) ? name + " *" : name
          }
        },
        series: [{ type: "radar", data: radarSeries }]
      });
      const daily = getDailyPractice(status.progress_report_info?.mock_exam_correct_rate_info);
      getDashboardChart("znx-chart-line").setOption({
        title: { text: "每日刷题与综测", left: "center" },
        tooltip: { trigger: "axis" },
        legend: { type: "scroll", bottom: 0 },
        grid: { bottom: 55, containLabel: true },
        xAxis: { type: "category", data: daily.map((day) => day.date) },
        yAxis: [
          { type: "value", name: "正确率 (%)", max: 100 },
          { type: "value", name: "题量", position: "right" }
        ],
        series: [
          { name: "综合正确率", type: "line", data: daily.map((day) => day.all.accuracy), itemStyle: { color: "#047857" } },
          { name: "纯综测正确率", type: "line", data: daily.map((day) => day.mock.accuracy), itemStyle: { color: "#7c3aed" } },
          { name: "综合题量", type: "bar", yAxisIndex: 1, data: daily.map((day) => day.all.total), itemStyle: { color: "#93c5fd" } },
          { name: "纯综测题量", type: "bar", yAxisIndex: 1, data: daily.map((day) => day.mock.total), itemStyle: { color: "#a78bfa" } },
          { name: "辅导题量", type: "bar", yAxisIndex: 1, data: daily.map((day) => day.tutor), itemStyle: { color: "#fbbf24" } }
        ]
      });
      const changeInfo = mergeProgressPeriods(
        status.progress_report_info?.period_to_progress_change_info,
        null,
        snapshot.capturedAt,
        Date.now()
      );
      renderProgressChanges(changeInfo, excludeKeys);
    }
    progress2.subscribe(({ previousSnapshot, snapshot, subjects }) => {
      if (!refreshingSubject && dashboardCachedSubject && (!snapshot || snapshot.account !== previousSnapshot?.account || subjects.includes(dashboardCachedSubject))) {
        dashboardCachedSubject = null;
        dashboardRefreshMessage = "";
      }
      scheduleDashboardRender();
    });
    registerLearningTab("modulePageTabs图表", (chartBtn, wrapper) => {
      wrapper.innerHTML = `
            <svg class="MuiSvgIcon-root" focusable="false" viewBox="0 0 24 24" aria-hidden="true" id="chartIconSvg">
                <path fill="none" d="M0 0h24v24H0V0z"></path>
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"></path>
            </svg>
            <span id="chartTabText">数据图表</span>
        `;
      const label = wrapper.querySelector("#chartTabText");
      label.setAttribute("aria-live", "polite");
      chartBtn.addEventListener("click", async () => {
        if (chartBtn.hasAttribute("aria-busy")) return;
        chartBtn.setAttribute("aria-busy", "true");
        label.textContent = "图表加载中…";
        const loaded = await loadECharts();
        if (!chartBtn.isConnected) return;
        chartBtn.removeAttribute("aria-busy");
        label.textContent = loaded ? "数据图表" : "重试图表";
        if (!loaded) {
          showLearningNotice("图表加载失败，点击「重试图表」再试。", true);
          return;
        }
        createDashboardModal();
        const signal = AbortSignal.timeout(PROGRESS_TIMEOUT);
        await progress2.waitForPending(signal);
        if (!progress2.readSnapshot() && !refreshingSubject) {
          await progress2.fetchSnapshot(() => true, signal);
        }
      });
    });
    resumeDashboardRefresh();
  }

  // src/index.js
  var progress = location.protocol === "https:" ? startLearningProgress() : null;
  onDomReady(() => {
    if (progress) {
      mountLearningReport(progress);
      mountLearningDashboard(progress);
    }
    const settings = createSettings();
    const loadWallpaper = mountWallpaper(settings);
    mountGlassTheme();
    setupTrainingSurfaceObserver();
    const startLive2D = mountLive2D(settings);
    const confetti = mountConfetti(settings);
    mountFeedback(settings, { audio: createAudioFeedback(), confetti });
    const loadDecorations = () => requestAnimationFrame(() => setTimeout(() => {
      loadWallpaper();
      confetti.load();
      startLive2D();
    }, 0));
    if (document.readyState === "complete") loadDecorations();
    else window.addEventListener("load", loadDecorations, { once: true });
    mountSettingsPanel(settings);
    injectTimeManager();
    setupKeyboardShortcutsHandler();
    setupQuestionModeObserver(setupTopBarTimerEnhancer());
    setupJumbotronFeedbackObserver();
    setupQuestionTools({ ...createProblemCopy(), createCountdownCapsule });
    const installedScript = typeof GM_info === "undefined" ? void 0 : GM_info?.script;
    if (znx_build_default && /^\[DEV\](?:\s|$)/i.test(installedScript?.name || "")) {
      injectDevVersionBadge(znx_build_default);
    }
  });
})();
