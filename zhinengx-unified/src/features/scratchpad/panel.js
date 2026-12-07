const STYLES = `
    #znx-scratchpad {
        --scratchpad-chrome: #f0f4fa;
        --scratchpad-control: #fff;
        --scratchpad-text: #17243b;
        --scratchpad-edge: #d3ddeb;
        --scratchpad-accent: #2164bf;
        position: fixed;
        z-index: 1250;
        inset: auto 0 0;
        height: 50vh;
        height: 50dvh;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        min-width: 0;
        padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
        background: var(--scratchpad-chrome);
        color: var(--scratchpad-text);
        border: 1px solid var(--scratchpad-edge);
        border-bottom: 0;
        border-radius: 16px 16px 0 0;
        box-shadow: 0 -10px 36px rgba(23, 36, 59, .2);
        overflow: hidden;
        transform: translateY(0);
        transition: transform 240ms ease, height 240ms ease, visibility 0s;
    }
    #znx-scratchpad[data-size="full"] {
        height: 100vh;
        height: 100dvh;
        padding-top: env(safe-area-inset-top);
        border-radius: 0;
    }
    #znx-scratchpad[data-mode="closed"] {
        visibility: hidden;
        pointer-events: none;
        transform: translateY(calc(100% + 38px));
        transition-delay: 0s, 0s, 240ms;
    }
    html[data-darkreader-scheme] #znx-scratchpad,
    html.darkreader #znx-scratchpad {
        --scratchpad-chrome: #151e30;
        --scratchpad-control: #233149;
        --scratchpad-text: #edf5ff;
        --scratchpad-edge: #394963;
        --scratchpad-accent: #91c6ff;
    }
    #znx-scratchpad .znx-scratchpad-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px 12px;
        padding: 7px clamp(6px, 2vw, 20px);
        border-bottom: 1px solid var(--scratchpad-edge);
    }
    #znx-scratchpad .znx-scratchpad-controls {
        display: flex;
        align-items: center;
        gap: 4px;
    }
    #znx-scratchpad button, #znx-scratchpad-color {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        min-width: 40px;
        min-height: 40px;
        margin: 0;
        padding: 0 8px;
        appearance: none;
        background: var(--scratchpad-control);
        color: var(--scratchpad-text);
        border: 1px solid var(--scratchpad-edge);
        border-radius: 8px;
        font: inherit;
        font-size: 13px;
        font-weight: 650;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
    }
    #znx-scratchpad button:focus-visible, #znx-scratchpad-color:focus-visible {
        outline: 2px solid var(--scratchpad-accent);
        outline-offset: 1px;
    }
    #znx-scratchpad button:disabled {
        cursor: default;
        opacity: .5;
    }
    #znx-scratchpad [aria-pressed="true"] {
        border-color: var(--scratchpad-accent);
        box-shadow: inset 0 0 0 1px var(--scratchpad-accent);
    }
    #znx-scratchpad [data-znx-scratchpad-color-slot]::before {
        content: '';
        display: block;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--scratchpad-swatch);
        border: 1px solid var(--scratchpad-edge);
    }
    #znx-scratchpad-color {
        box-sizing: border-box;
        width: 40px;
        padding: 8px;
    }
    #znx-scratchpad-color::-webkit-color-swatch-wrapper { padding: 0; }
    #znx-scratchpad-color::-webkit-color-swatch {
        border: 1px solid var(--scratchpad-edge);
        border-radius: 4px;
    }
    #znx-scratchpad-stem {
        position: relative;
        display: none;
        flex: 0 1 auto;
        box-sizing: border-box;
        max-height: 26vh;
        max-height: 26dvh;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        padding: 10px clamp(10px, 3vw, 30px);
        border-bottom: 1px solid var(--scratchpad-edge);
        background: var(--scratchpad-control);
    }
    #znx-scratchpad[data-size="full"] #znx-scratchpad-stem:not([hidden]) { display: block; }
    #znx-scratchpad:not([data-size="full"]) #znx-scratchpad-question-toggle { display: none; }
    #znx-scratchpad-stem img { max-width: 100%; height: auto; }
    #znx-scratchpad-width { accent-color: var(--scratchpad-accent); width: clamp(60px, 14vw, 110px); }
    #znx-scratchpad .znx-scratchpad-width-preview {
        display: block;
        width: 16px;
        min-height: 1px;
        border-radius: 4px;
        background: currentColor;
    }
    #znx-scratchpad .znx-scratchpad-paper-area {
        position: relative;
        flex: 1 1 0;
        min-height: 0;
    }
    #znx-scratchpad-paper-scroll {
        position: absolute;
        inset: 0;
        overflow: hidden auto;
        overscroll-behavior: contain;
        touch-action: pan-y;
        background: var(--scratchpad-chrome);
    }
    #znx-scratchpad .znx-scratchpad-scroll-hint {
        position: absolute;
        inset-inline-end: 9px;
        top: 50%;
        translate: 0 -50%;
        pointer-events: none;
        color: var(--scratchpad-text);
        font-size: 15px;
        opacity: .65;
    }
    #znx-scratchpad-canvas {
        display: block;
        position: sticky;
        top: 0;
        width: calc(100% - 32px);
        min-height: 0;
        min-width: 0;
        background: #fff;
        touch-action: none;
        cursor: crosshair;
        user-select: none;
        -webkit-user-select: none;
    }
    @media (max-width: 400px) {
        #znx-scratchpad .znx-scratchpad-toolbar { gap: 4px; }
        #znx-scratchpad .znx-scratchpad-controls { gap: 3px; }
        #znx-scratchpad button, #znx-scratchpad-color { min-width: 36px; padding: 0 4px; }
        #znx-scratchpad-color { width: 36px; padding: 8px; }
    }
    @media (max-height: 450px) {
        #znx-scratchpad .znx-scratchpad-toolbar { padding-block: 3px; }
        #znx-scratchpad button, #znx-scratchpad-color { min-height: 36px; }
    }
    @media (prefers-reduced-motion: reduce) {
        #znx-scratchpad, #znx-scratchpad[data-mode="closed"] { transition: none; }
    }
`;

function installStyles() {
    if (document.getElementById('znx-scratchpad-style')) return;
    const style = document.createElement('style');
    style.id = 'znx-scratchpad-style';
    style.textContent = STYLES;
    document.head.append(style);
}

function createButton(id, label, onClick) {
    const button = document.createElement('button');
    if (id) button.id = id;
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
}

function createControlGroup(label) {
    const group = document.createElement('div');
    group.className = 'znx-scratchpad-controls';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', label);
    return group;
}

function createPalette(onSelectColor, onChangeColor) {
    const group = createControlGroup('画笔颜色');
    let activeIndex = 0;
    const slots = Array.from({ length: 3 }, (_, index) => {
        const button = createButton(null, '', () => onSelectColor(index));
        button.dataset.znxScratchpadColorSlot = index;
        button.setAttribute('aria-label', `画笔 ${index + 1}`);
        button.title = `画笔 ${index + 1}`;
        return button;
    });
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.id = 'znx-scratchpad-color';
    picker.setAttribute('aria-label', '修改当前画笔颜色');
    picker.title = '修改当前画笔颜色';
    picker.addEventListener('change', () => onChangeColor(activeIndex, picker.value));
    group.append(...slots, picker);

    function setColors(colors, selectedIndex) {
        activeIndex = selectedIndex;
        picker.value = colors[selectedIndex];
        slots.forEach((slot, index) => {
            slot.style.setProperty('--scratchpad-swatch', colors[index]);
            slot.setAttribute('aria-pressed', String(index === selectedIndex));
        });
    }

    return { group, setColors };
}

function createWidthControl(onChange) {
    const group = createControlGroup('画笔粗细');
    const slider = document.createElement('input');
    slider.id = 'znx-scratchpad-width';
    slider.type = 'range';
    Object.assign(slider, { min: '1', max: '6', step: '0.25' });
    slider.setAttribute('aria-label', '笔迹粗细');
    const sample = document.createElement('span');
    sample.className = 'znx-scratchpad-width-preview';
    sample.setAttribute('aria-hidden', 'true');
    const setWidth = value => {
        slider.value = value;
        sample.style.height = value + 'px';
        slider.setAttribute('aria-valuetext', value + ' 像素');
    };
    slider.addEventListener('input', () => {
        setWidth(slider.valueAsNumber);
        onChange(slider.valueAsNumber);
    });
    group.append(sample, slider);
    return { group, setWidth };
}

export function createScratchpadPanel({
    onModeChange, onClose, onSelectColor, onChangeColor, onUndo, onClear, onWidth, onEraser, onQuestionToggle
}) {
    installStyles();
    const element = document.createElement('section');
    element.id = 'znx-scratchpad';
    element.setAttribute('aria-label', '草稿纸');
    element.dataset.mode = 'closed';
    element.dataset.size = 'half';
    element.inert = true;

    const bar = document.createElement('div');
    bar.className = 'znx-scratchpad-toolbar';
    const palette = createPalette(onSelectColor, onChangeColor);
    const width = createWidthControl(onWidth);
    const eraser = createButton('znx-scratchpad-eraser', '橡皮', onEraser);
    palette.group.append(eraser);
    const actions = createControlGroup('草稿纸操作');
    const undo = createButton('znx-scratchpad-undo', '撤销', onUndo);
    const clear = createButton('znx-scratchpad-clear', '清空', onClear);
    const mode = createButton('znx-scratchpad-mode', '全屏', () =>
        onModeChange(element.dataset.mode === 'full' ? 'half' : 'full'));
    const close = createButton('znx-scratchpad-close', '收起', onClose);
    const questionToggle = createButton('znx-scratchpad-question-toggle', '折叠题目', () => onQuestionToggle(stem.hidden));
    questionToggle.setAttribute('aria-controls', 'znx-scratchpad-stem');
    actions.append(undo, clear, questionToggle, mode, close);
    bar.append(palette.group, width.group, actions);

    const stem = document.createElement('div');
    stem.id = 'znx-scratchpad-stem';
    stem.setAttribute('role', 'region');
    stem.setAttribute('aria-label', '题目');
    stem.tabIndex = 0;

    const canvas = document.createElement('canvas');
    canvas.id = 'znx-scratchpad-canvas';
    canvas.setAttribute('aria-label', '手写区域');
    const paper = document.createElement('div');
    paper.append(canvas);
    const scroller = document.createElement('div');
    scroller.id = 'znx-scratchpad-paper-scroll';
    scroller.setAttribute('aria-label', '草稿纸滚动区');
    scroller.tabIndex = 0;
    scroller.append(paper);
    const paperArea = document.createElement('div');
    paperArea.className = 'znx-scratchpad-paper-area';
    const hint = document.createElement('span');
    hint.className = 'znx-scratchpad-scroll-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = '↕';
    paperArea.append(scroller, hint);
    element.append(bar, stem, paperArea);

    function setQuestionOpen(open) {
        stem.hidden = !open;
        questionToggle.textContent = open ? '折叠题目' : '查看题目';
        questionToggle.setAttribute('aria-expanded', String(open));
    }

    function setEraser(enabled) {
        eraser.setAttribute('aria-pressed', String(enabled));
        canvas.style.cursor = enabled ? 'cell' : '';
    }

    function show(nextMode) {
        element.dataset.size = nextMode;
        if (element.dataset.mode === 'closed') element.getBoundingClientRect();
        element.dataset.mode = nextMode;
        element.inert = false;
        mode.textContent = nextMode === 'full' ? '半屏' : '全屏';
    }

    function hide() {
        element.dataset.mode = 'closed';
        element.inert = true;
    }

    function setHasInk(hasInk) {
        undo.disabled = !hasInk;
        clear.disabled = !hasInk;
    }

    setHasInk(false);
    setQuestionOpen(true);
    return {
        element, canvas, stem, scroller, paper, show, hide, setHasInk, setColors: palette.setColors,
        setWidth: width.setWidth, setEraser, setQuestionOpen,
        focus: () => close.focus({ preventScroll: true })
    };
}
