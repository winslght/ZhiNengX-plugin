export function mountSettingsPanel(settings) {
    function injectMainTabButton() {
        if (document.getElementById('modulePageTabs美化')) return;

        const mainNavTab = document.getElementById('modulePageTabs历史') ||
                           document.getElementById('modulePageTabs训练') ||
                           document.getElementById('modulePageTabs进度') ||
                           document.getElementById('modulePageTabs导出') ||
                           document.getElementById('modulePageTabs图表') ||
                           document.querySelector('.MuiAppBar-root button[id*="modulePageTabs"]');

        if (!mainNavTab) return;
        const tabContainer = mainNavTab.parentElement;
        if (!tabContainer) return;

        const beautifyBtn = document.createElement('button');
        beautifyBtn.className = mainNavTab.className.replace('Mui-selected', '').trim();
        beautifyBtn.tabIndex = 0;
        beautifyBtn.type = 'button';
        beautifyBtn.role = 'tab';
        beautifyBtn.setAttribute('aria-selected', 'false');
        beautifyBtn.setAttribute('aria-haspopup', 'dialog');
        beautifyBtn.id = 'modulePageTabs美化';

        const mainWrapper = mainNavTab.querySelector('.MuiTab-wrapper');
        const wrapper = document.createElement('span');
        wrapper.className = mainWrapper ? mainWrapper.className : 'MuiTab-wrapper';

        wrapper.innerHTML = `
            <svg class="MuiSvgIcon-root" focusable="false" viewBox="0 0 24 24" aria-hidden="true" id="beautifyIconSvg" style="font-size: 20px; margin-right: 4px;">
                <path fill="none" d="M0 0h24v24H0V0z"></path>
                <path fill="currentColor" d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61.43.53 1.03 1.39 1.03 2.39 0 .55.45 1 1 1h5.5c.55 0 1-.45 1-1v-.5c0-.55.45-1 1-1h.5c3.86 0 7-3.14 7-7 0-4.97-4.03-9-9-9zm-4 6c.83 0 1.5.67 1.5 1.5S8.83 12 8 12s-1.5-.67-1.5-1.5S7.17 9 8 9zm3-3c.83 0 1.5.67 1.5 1.5S11.83 9 11 9s-1.5-.67-1.5-1.5S10.17 6 11 6zm4 3c.83 0 1.5.67 1.5 1.5S15.83 12 15 12s-1.5-.67-1.5-1.5S14.17 9 15 9z"></path>
            </svg>
            <span id="beautifyTabText">美化面板</span>
        `;

        const ripple = document.createElement('span');
        ripple.className = 'MuiTouchRipple-root';
        beautifyBtn.appendChild(wrapper);
        beautifyBtn.appendChild(ripple);

        beautifyBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            showSettingsModal(beautifyBtn);
        });

        tabContainer.appendChild(beautifyBtn);
    }

    function injectSettingsStyles() {
        if (document.getElementById('znx-settings-style')) return;
        const style = document.createElement('style');
        style.id = 'znx-settings-style';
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
        if (document.getElementById('znx-settings-modal')) return;
        injectSettingsStyles();
        const groups = [
            { title: '外观', rows: [
                { id: 'wallpaper', label: '壁纸', key: 'showWallpaper' },
                { id: 'waifu', label: '看板娘', key: 'showWaifu' }
            ] },
            { title: '反馈', rows: [
                { id: 'confetti', label: '彩带特效', key: 'showConfetti' },
                { id: 'sound', label: '操作音效', key: 'playSound' }
            ] }
        ];
        const modal = document.createElement('dialog');
        modal.id = 'znx-settings-modal';
        modal.setAttribute('aria-labelledby', 'znx-settings-title');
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
                                        ${settings.get(key) ? 'checked' : ''}>
                                </label>
                            `).join('')}
                        </div>
                    </fieldset>
                `).join('')}
            </div>
        `;
        const cleanup = groups.flatMap(group => group.rows).map(({ id, key }) => {
            const checkbox = modal.querySelector('#znx-toggle-' + id);
            checkbox.addEventListener('change', () => settings.set(key, checkbox.checked));
            return settings.subscribe(key, value => { checkbox.checked = value; });
        });
        modal.querySelector('#znx-settings-close-btn').addEventListener('click', () => modal.close());
        const isBackdrop = event => {
            if (event.target !== modal) return false;
            const { left, right, top, bottom } = modal.getBoundingClientRect();
            return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
        };
        let pressedBackdrop = false;
        modal.addEventListener('pointerdown', event => { pressedBackdrop = isBackdrop(event); });
        modal.addEventListener('click', event => {
            if (pressedBackdrop && isBackdrop(event)) modal.close();
            pressedBackdrop = false;
        });
        modal.addEventListener('close', () => {
            cleanup.forEach(unsubscribe => unsubscribe());
            modal.remove();
            if (trigger.isConnected) trigger.focus({ preventScroll: true });
        }, { once: true });
        document.body.append(modal);
        modal.showModal();
    }

    const observer = new MutationObserver(() => {
        if (!document.getElementById('modulePageTabs\u7f8e\u5316')) injectMainTabButton();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    injectMainTabButton();
}
