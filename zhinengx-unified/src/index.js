import DEV_BUILD from 'znx:build';
import { injectDevVersionBadge } from './dev-badge.js';
import { onDomReady } from './shared/dom-ready.js';
import { createSettings } from './shared/settings.js';
import { setupTrainingSurfaceObserver, setupQuestionModeObserver } from './site/training.js';
import { setupQuestionTools } from './site/question-tools.js';
import { createAudioFeedback } from './features/audio-feedback.js';
import { mountConfetti } from './features/confetti.js';
import { mountFeedback } from './features/feedback.js';
import { mountGlassTheme } from './features/glass-theme.js';
import { mountWallpaper } from './features/wallpaper.js';
import { mountLive2D } from './features/live2d.js';
import { mountSettingsPanel } from './features/settings-panel.js';
import { createProblemCopy } from './features/problem-copy.js';
import { createScratchpad } from './features/scratchpad/index.js';
import { setupKeyboardShortcutsHandler } from './features/shortcuts.js';
import { createCountdownCapsule, injectTimeManager } from './features/exam-countdown.js';
import { setupTopBarTimerEnhancer } from './features/question-timer.js';
import { setupJumbotronFeedbackObserver } from './features/question-result.js';
import { startLearningProgress } from './features/learning-progress/index.js';
import { mountLearningReport } from './features/report-export.js';
import { mountLearningDashboard } from './features/dashboard.js';

// The page can request progress before DOMContentLoaded.
const progress = location.protocol === 'https:' ? startLearningProgress() : null;

onDomReady(() => {
    if (progress) {
        mountLearningReport(progress);
        mountLearningDashboard(progress);
    }

    const settings = createSettings();
    const loadWallpaper = mountWallpaper(settings);
    mountGlassTheme();
    setupTrainingSurfaceObserver();
    const startLive2D = mountLive2D(settings);
    const confetti = mountConfetti(settings);
    mountFeedback(settings, { audio: createAudioFeedback(), confetti });

    const loadDecorations = () => requestAnimationFrame(() => setTimeout(() => {
        loadWallpaper();
        confetti.load();
        startLive2D();
    }, 0));
    if (document.readyState === 'complete') loadDecorations();
    else window.addEventListener('load', loadDecorations, { once: true });

    mountSettingsPanel(settings);
    injectTimeManager();
    setupKeyboardShortcutsHandler();
    setupQuestionModeObserver(setupTopBarTimerEnhancer());
    setupJumbotronFeedbackObserver();
    setupQuestionTools({ ...createProblemCopy(), createCountdownCapsule, scratchpad: createScratchpad() });

    const installedScript = typeof GM_info === 'undefined' ? undefined : GM_info?.script;
    if (DEV_BUILD && /^\[DEV\](?:\s|$)/i.test(installedScript?.name || '')) {
        injectDevVersionBadge(DEV_BUILD);
    }
});
