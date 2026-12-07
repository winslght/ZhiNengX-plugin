export function mountConfetti(settings) {
    function load() {
        if (!settings.get('showConfetti') || typeof window.confetti === 'function' ||
            document.getElementById('confetti-script')) return;
        const script = document.createElement('script');
        script.id = 'confetti-script';
        script.src = 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.5.1/dist/confetti.browser.min.js';
        script.addEventListener('error', () => script.remove(), { once: true });
        document.head.appendChild(script);
    }

    function play(button) {
        if (typeof window.confetti !== 'function') return;
        const bounds = button.getBoundingClientRect();
        window.confetti({
            particleCount: 150,
            spread: 80,
            origin: {
                x: (bounds.left + bounds.right) / 2 / window.innerWidth,
                y: (bounds.top + bounds.bottom) / 2 / window.innerHeight
            },
            colors: ['#26ccff', '#a25afd', '#ff5e7e', '#88ff5a', '#fcff42']
        });
    }

    settings.subscribe('showConfetti', load);
    return { load, play };
}
