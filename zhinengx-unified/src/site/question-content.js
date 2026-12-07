export const PROBLEM_FIGURE_SELECTOR = 'img._3EMvmkiprk0UoW2U8dG3fS';
export const STEM_CONTENT_SELECTOR = '._2oaHGiIP00g_4hrsNR2dgf';

export function getQuestionStem(card) {
    return card.querySelector(STEM_CONTENT_SELECTOR) ||
        card.querySelector('div[name="ProblemItemElement"]') ||
        card.querySelector('div[class*="_3saCwwTEZwjVS61OHwIkcP"]') ||
        card.querySelector('div[class*="ProblemItem"]');
}

export function contentWithSiblingFigures(content, figureSelector) {
    const siblings = content.parentElement ? Array.from(content.parentElement.children) : [content];
    return siblings.filter(node => node === content ||
        (node.matches(figureSelector) && node.getAttribute('src')?.trim()));
}

export function cloneWithSiblingFigures(content, figureSelector) {
    const group = document.createElement('div');
    for (const node of contentWithSiblingFigures(content, figureSelector)) {
        group.append(node.cloneNode(true));
    }
    return group;
}
