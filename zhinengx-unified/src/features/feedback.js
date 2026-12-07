const successKeywords = ['我的答案正确', '完全会做', '太简单', '掌握了', '消灭', '做对了', '答对', '已掌握', '满分', '下一个突破口'];

function isSuccessButton(button) {
    const text = (button.innerText || button.textContent || '').trim();
    const isSuccessAction = successKeywords.some(keyword => text.includes(keyword));
    const isNextAction = text === '继续' || text.includes('下一题');
    if (!isSuccessAction && !isNextAction) return false;

    const pageText = document.body.innerText || '';
    if (['答案错误', '再试一次', '超时', '做不出来'].some(keyword => pageText.includes(keyword)) || text.includes('再试一次')) return false;

    return isSuccessAction || (isNextAction &&
        (pageText.includes('答案正确') || Boolean(document.getElementById('FootcontentYes'))));
}

function playSound(play) {
    try {
        play();
    } catch {
        // Browser audio availability does not affect other feedback.
    }
}

export function mountFeedback(settings, { audio, confetti }) {
    document.addEventListener('click', event => {
        if (!event.isTrusted) return;
        const soundEnabled = settings.get('playSound');
        const confettiEnabled = settings.get('showConfetti');
        if (!soundEnabled && !confettiEnabled) return;

        const target = event.target;
        const button = target?.closest?.('button') || target?.closest?.('.MuiButtonBase-root') || target?.closest?.('.btn');
        if (!button) return;
        if (soundEnabled) playSound(audio.playClick);
        if (!isSuccessButton(button)) return;
        if (soundEnabled) playSound(audio.playSuccess);
        if (confettiEnabled) confetti.play(button);
    });
}
