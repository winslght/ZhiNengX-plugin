import { createScratchpadInk } from './ink.js';
import { createScratchpadPanel } from './panel.js';
import { prepareHalfScroll } from './half-scroll.js';
import { isSameScratchpadQuestion, readScratchpadQuestion, renderScratchpadQuestion } from './question.js';

const COLORS_KEY = 'znx_scratchpad_colors';
const DEFAULT_COLORS = ['#17191d', '#cb2639', '#215fca'];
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

export function createScratchpad() {
    const colors = readColors();
    const drafts = new Map();
    let selectedColor = 0;
    let mode = 'closed';
    let route;
    let current;
    let card;
    let trigger;
    let panel;
    let ink;
    let releaseScroll;
    let releaseBackground;

    function updateControls() {
        panel.setHasInk(ink.hasInk());
    }

    function selectColor(index) {
        selectedColor = index;
        panel.setColors(colors, selectedColor);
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
            let strokes = drafts.get(activeDraftKey);
            if (!strokes) strokes = [];
            drafts.delete(activeDraftKey);
            drafts.set(activeDraftKey, strokes);
            if (drafts.size > SAVED_QUESTIONS) drafts.delete(drafts.keys().next().value);
            ink.setStrokes(strokes);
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
            const strokes = drafts.get(current.key);
            drafts.delete(current.key);
            drafts.set(question.key, strokes);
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
                onUndo: () => ink.undo(), onClear: () => ink.clear()
            });
            document.body.append(panel.element);
            panel.setColors(colors, selectedColor);
            ink = createScratchpadInk(panel.canvas, { getColor: () => colors[selectedColor], onChange: updateControls });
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
