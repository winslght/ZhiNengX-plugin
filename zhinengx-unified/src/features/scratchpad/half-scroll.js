function findScroller(stem) {
    for (let node = stem.parentElement; node && node !== document.body; node = node.parentElement) {
        if (/^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)) return node;
    }
    return document.scrollingElement;
}

export function prepareHalfScroll(stem, panel) {
    const scroller = findScroller(stem);
    if (!scroller) return null;
    const root = scroller === document.scrollingElement;
    const property = 'padding-bottom';
    const padding = parseFloat(getComputedStyle(scroller).paddingBottom) || 0;
    const original = scroller.style.getPropertyValue(property);
    const priority = scroller.style.getPropertyPriority(property);

    const getViewportTop = () => root ? window.visualViewport?.offsetTop || 0 : scroller.getBoundingClientRect().top;
    const scroll = (top, smooth = false) => scroller.scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });

    function updateSpace() {
        const scrollerBottom = root
            ? getViewportTop() + (window.visualViewport?.height || window.innerHeight)
            : scroller.getBoundingClientRect().bottom;
        const panelTop = (window.visualViewport?.offsetTop || 0) +
            (window.visualViewport?.height || window.innerHeight) - panel.offsetHeight;
        const height = Math.max(0, scrollerBottom - panelTop);
        scroller.style.setProperty(property, padding + height + 'px', 'important');
    }

    const originalTop = scroller.scrollTop;
    updateSpace();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delta = stem.getBoundingClientRect().top - getViewportTop() - 12;
    scroll(originalTop + delta, !reducedMotion);
    const resize = new ResizeObserver(updateSpace);
    resize.observe(panel);
    window.visualViewport?.addEventListener('resize', updateSpace);

    return (restore) => {
        resize.disconnect();
        window.visualViewport?.removeEventListener('resize', updateSpace);
        if (original) scroller.style.setProperty(property, original, priority);
        else scroller.style.removeProperty(property);
        if (restore) scroll(originalTop);
    };
}
