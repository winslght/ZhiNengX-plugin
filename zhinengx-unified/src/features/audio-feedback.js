export function createAudioFeedback() {
    let audioContext;
    function getAudioContext() {
        audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
        return audioContext;
    }

    function playClick() {
        const context = getAudioContext();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(300, context.currentTime + 0.1);
        gain.gain.setValueAtTime(0.08, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.1);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.1);
    }

    function playSuccess() {
        const context = getAudioContext();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523.25, context.currentTime);
        oscillator.frequency.setValueAtTime(659.25, context.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(783.99, context.currentTime + 0.2);
        gain.gain.setValueAtTime(0.1, context.currentTime);
        gain.gain.linearRampToValueAtTime(0, context.currentTime + 0.5);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.5);
    }

    return { playClick, playSuccess };
}
