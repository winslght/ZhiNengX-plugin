export function createPaperScroll(scroller, paper, canvas) {
    let draft;

    function resize() {
        const viewport = scroller.clientHeight;
        if (!draft || !viewport) return;
        draft.height = Math.max(draft.height, draft.top + viewport, viewport * 2);
        canvas.style.height = viewport + 'px';
        paper.style.height = draft.height + 'px';
        if (Math.abs(scroller.scrollTop - draft.top) >= 1) scroller.scrollTop = draft.top;
    }

    scroller.addEventListener('scroll', () => {
        if (!draft) return;
        const viewport = scroller.clientHeight;
        if (!viewport) return;
        draft.top = Math.max(0, scroller.scrollTop);
        const remaining = draft.height - (draft.top + viewport);
        if (draft.top > 0 && remaining < Math.max(viewport / 3, window.innerHeight - viewport)) {
            draft.height += Math.max(viewport, window.innerHeight);
            resize();
        }
    }, { passive: true });
    const observer = new ResizeObserver(resize);
    observer.observe(scroller);

    return {
        setDraft(nextDraft) {
            draft = nextDraft;
            resize();
        }
    };
}
