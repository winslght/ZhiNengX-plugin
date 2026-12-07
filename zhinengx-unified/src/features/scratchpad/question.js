import {
    contentWithSiblingFigures, getQuestionStem, PROBLEM_FIGURE_SELECTOR, STEM_CONTENT_SELECTOR
} from '../../site/question-content.js';
import { QUESTION_CARD_SELECTOR } from '../../site/training.js';

const CHOICES = 'label[id^="choiceButton"], label[name="choiceButton"]';
const TOOLBAR = '#znx-problem-tools-bar';
const MATHML_NS = 'http://www.w3.org/1998/Math/MathML';

function questionText(node) {
    const copy = node.cloneNode(true);
    copy.querySelectorAll(TOOLBAR + ', .MathJax_Preview, .katex-html, button, style')
        .forEach(element => element.remove());
    if (copy.querySelector('script[type^="math/"]')) {
        copy.querySelectorAll('.MathJax, .MathJax_SVG, .MathJax_Display')
            .forEach(element => element.remove());
    }
    return copy.textContent.replace(/\s+/g, ' ').trim();
}

function questionNodes(stem) {
    if (!stem) return [];
    return stem.matches(STEM_CONTENT_SELECTOR) ? contentWithSiblingFigures(stem, PROBLEM_FIGURE_SELECTOR) : [stem];
}

export function readScratchpadQuestion(card) {
    const stem = getQuestionStem(card) || (card.matches('[name="ProblemItemElement"]') ? card : null);
    const scope = stem?.closest(QUESTION_CARD_SELECTOR) || card.closest(QUESTION_CARD_SELECTOR) || card;
    const route = location.pathname + location.search + location.hash;
    const idNode = stem?.closest('[data-problem-id], [data-question-id]') ||
        scope.querySelector('[data-problem-id], [data-question-id]');
    const id = idNode?.dataset.problemId || idNode?.dataset.questionId;
    const nodes = questionNodes(stem);
    const contents = [...nodes, ...scope.querySelectorAll(CHOICES)];
    const text = JSON.stringify(contents.filter(node => !node.matches('img')).map(questionText));
    const images = contents.flatMap(node => node.matches('img') ? [node] : [...node.querySelectorAll('img')])
        .filter(image => !image.closest(TOOLBAR + ', button'))
        .map(image => image.getAttribute('src')?.trim()).filter(Boolean);
    return { scope, stem, nodes, route, id, text, images, key: JSON.stringify(id ? [route, id] : [route, text, images]) };
}

export function isSameScratchpadQuestion(previous, next) {
    if (previous.key === next.key) return !!next.stem || previous.scope === next.scope;
    // A source added to the existing stem or one of its siblings can arrive
    // asynchronously. A replaced source belongs to a different question.
    return previous.route === next.route && !previous.id && !next.id &&
        !!previous.stem && previous.stem === next.stem && previous.text === next.text &&
        next.images.length > previous.images.length && previous.images.every(src => next.images.includes(src));
}

function restoreMathMarkup(container) {
    for (const frame of container.querySelectorAll('[data-mathml]')) {
        if (frame.querySelector('svg, math')) continue;
        const markup = frame.getAttribute('data-mathml');
        const math = new DOMParser().parseFromString(markup, 'text/html').querySelector('math');
        if (math?.namespaceURI === MATHML_NS) frame.replaceChildren(math);
    }
}

export function renderScratchpadQuestion(container, question) {
    const fragment = document.createDocumentFragment();
    for (const node of question.nodes) fragment.append(node.cloneNode(true));
    restoreMathMarkup(fragment);
    fragment.querySelectorAll(TOOLBAR + ', script, style, iframe, object, embed, form, button, input, textarea, select')
        .forEach(node => node.remove());
    const ids = new Map();
    for (const node of fragment.querySelectorAll('[id]')) {
        const original = node.id;
        const id = 'znx-scratchpad-math-' + ids.size;
        if (ids.has(original)) node.removeAttribute('id');
        else {
            ids.set(original, id);
            node.id = id;
        }
    }
    for (const node of fragment.querySelectorAll('*')) {
        for (const { name, localName, namespaceURI, value } of [...node.attributes]) {
            if (/^on/i.test(name) || (localName === 'href' && /^\s*javascript:/i.test(value))) {
                node.removeAttributeNS(namespaceURI, localName);
            } else {
                const ref = localName === 'href' && value.startsWith('#') ? ids.get(value.slice(1)) : null;
                const replaced = ref ? '#' + ref : value.replace(/url\(#([^)]+)\)/g,
                    (match, target) => ids.has(target) ? 'url(#' + ids.get(target) + ')' : match);
                if (replaced !== value) node.setAttributeNS(namespaceURI, name, replaced);
            }
        }
    }
    if (question.nodes.length === 0) fragment.append('题干暂未加载');
    container.replaceChildren(fragment);
}
