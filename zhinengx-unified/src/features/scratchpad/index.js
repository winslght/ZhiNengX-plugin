import { createScratchpadInk } from './ink.js';
import { createScratchpadPanel } from './panel.js';
import { prepareHalfScroll } from './half-scroll.js';
import { createPaperScroll } from './paper-scroll.js';
import { isSameScratchpadQuestion, readScratchpadQuestion, renderScratchpadQuestion } from './question.js';

const COLORS_KEY = 'znx_scratchpad_colors';
const PEN_WIDTH_KEY = 'znx_scratchpad_pen_width';
const DEFAULT_COLORS = ['#17191d', '#cb2639', '#215fca'];
const DEFAULT_PEN_WIDTH = 2;
const SAVED_QUESTIONS = 12;

function readColors() {
    try {
        const colors = JSON.parse(localStorage.getItem(COLORS_KEY));
        if (Array.isArray(colors) && colors.length === DEFAULT_COLORS.length &&
            colors.every(color => /^#[0-9a-f]{6}$/i.test(color))) return colors;
    } catch {
        // Drawing remains available when site storage is disabled.
    }
    return [...DEFAULT_COLORS];
}

function readPenWidth() {
    try {
        const width = Number(localStorage.getItem(PEN_WIDTH_KEY));
        if (width >= 1 && width <= 6 && Number.isInteger(width * 4)) return width;
    } catch {
        // Drawing remains available when site storage is disabled.
    }
    return DEFAULT_PEN_WIDTH;
}

export function createScratchpad() {
    const colors = readColors();
    const drafts = new Map();
    let selectedColor = 0;
    let penWidth = readPenWidth();
    let erasing = false;
    let mode = 'closed';
    let route;
    let current;
    let card;
    let trigger;
    let panel;
    let ink;
    let paper;
    let activeDraft;
    let releaseScroll;
    let releaseBackground;

    function updateControls() {
        panel.setHasInk(ink.hasInk());
    }

    function selectColor(index) {
        selectedColor = index;
        panel.setColors(colors, selectedColor);
        erasing = false;
        panel.setEraser(false);
    }

    function changeWidth(width) {
        penWidth = width;
        try {
            localStorage.setItem(PEN_WIDTH_KEY, String(width));
        } catch {
            // Keep the selected width available for the current page.
        }
    }

    function changeColor(index, color) {
        colors[index] = color;
        selectColor(index);
        try {
            localStorage.setItem(COLORS_KEY, JSON.stringify(colors));
        } catch {
            // Keep the new color available for the current page.
        }
    }

    function close(restore = true) {
        if (mode === 'closed') return;
        ink.finish();
        mode = 'closed';
        releaseBackground?.();
        releaseBackground = undefined;
        releaseScroll?.(restore);
        releaseScroll = undefined;
        trigger?.setAttribute('aria-expanded', 'false');
        if (restore && document.activeElement && panel.element.contains(document.activeElement)) {
            trigger?.focus({ preventScroll: true });
        }
        panel.hide();
    }

    function show(nextMode) {
        refreshQuestion();
        if (!current || !card?.isConnected) return;
        if (mode === 'closed') {
            const activeDraftKey = current.stem || current.id ? current.key : current.scope;
            activeDraft = drafts.get(activeDraftKey) || { strokes: [], top: 0, height: 0, questionOpen: true };
            drafts.delete(activeDraftKey);
            drafts.set(activeDraftKey, activeDraft);
            if (drafts.size > SAVED_QUESTIONS) drafts.delete(drafts.keys().next().value);
            ink.setStrokes(activeDraft.strokes);
            panel.setQuestionOpen(activeDraft.questionOpen);
            erasing = false;
            panel.setEraser(false);
        }
        ink.finish();
        mode = nextMode;
        if (mode === 'full') {
            renderScratchpadQuestion(panel.stem, current);
            const background = card.closest('#root');
            if (background && !background.inert) {
                background.inert = true;
                releaseBackground = () => { background.inert = false; };
            }
        } else {
            releaseBackground?.();
            releaseBackground = undefined;
        }
        panel.show(mode);
        paper.setDraft(activeDraft);
        trigger?.setAttribute('aria-expanded', 'true');
        if (mode === 'half' && !releaseScroll) {
            releaseScroll = prepareHalfScroll(current.stem || card, panel.element);
        }
        if (mode === 'half' && panel.element.contains(document.activeElement)) return;
        panel.focus();
    }

    function refreshQuestion() {
        if (!card?.isConnected) {
            close(false);
            current = undefined;
            return;
        }
        const question = readScratchpadQuestion(card);
        if (route !== question.route) {
            drafts.clear();
            route = question.route;
        }
        if (current && !isSameScratchpadQuestion(current, question)) {
            close(false);
        } else if (current && current.key !== question.key && drafts.has(current.key)) {
            const draft = drafts.get(current.key);
            drafts.delete(current.key);
            drafts.set(question.key, draft);
        }
        current = question;
    }

    const observer = new MutationObserver(records => {
        if (records.some(({ target }) => {
            const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
            return element && !element.closest('#znx-problem-tools-bar');
        })) {
            const previous = current;
            refreshQuestion();
            if (mode === 'full' && current && records.some(({ target }) =>
                current.nodes.some(node => node.contains(target)) || previous?.key !== current.key)) {
                renderScratchpadQuestion(panel.stem, current);
            }
        }
    });

    function toggle() {
        if (mode !== 'closed') {
            close();
            return;
        }
        if (!panel) {
            panel = createScratchpadPanel({
                onModeChange: show, onClose: () => close(), onSelectColor: selectColor, onChangeColor: changeColor,
                onUndo: () => ink.undo(), onClear: () => ink.clear(), onWidth: changeWidth,
                onEraser: () => {
                    erasing = !erasing;
                    panel.setEraser(erasing);
                },
                onQuestionToggle: open => {
                    ink.finish();
                    activeDraft.questionOpen = open;
                    panel.setQuestionOpen(open);
                }
            });
            document.body.append(panel.element);
            panel.setColors(colors, selectedColor);
            panel.setWidth(penWidth);
            ink = createScratchpadInk(panel.canvas, panel.scroller, {
                getBrush: () => ({ color: colors[selectedColor], size: penWidth, erase: erasing }),
                onChange: updateControls
            });
            paper = createPaperScroll(panel.scroller, panel.paper, panel.canvas);
            updateControls();
            document.addEventListener('keydown', event => {
                if (event.key !== 'Escape' || event.defaultPrevented || mode === 'closed') return;
                event.preventDefault();
                close();
            });
            window.addEventListener('popstate', refreshQuestion);
            attach(card, trigger);
        }
        show('half');
    }

    function attach(nextCard, nextTrigger) {
        observer.disconnect();
        if (card !== nextCard) close(false);
        card = nextCard;
        trigger = nextTrigger;
        if (!panel) return;
        refreshQuestion();
        if (current) observer.observe(current.scope, {
            subtree: true, childList: true, characterData: true, attributes: true,
            attributeFilter: ['data-problem-id', 'data-question-id', 'src']
        });
    }

    return { attach, toggle };
}
