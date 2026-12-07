import { getLevelsData, getObservedSubjects, getProgressAccount, mergeAvailable, mergeProgressPeriods } from './model.js';
import { buildPureMarkdownReport } from './report-format.js';

const CACHE_KEY = 'znx-exporter-session';
export const PROGRESS_TIMEOUT = 10000;
const TOPIC_DETAIL_FIELDS = [
    'topic', 'topic_without_rusty', 'topic_to_final_progress', 'topic_to_final_progress_with_self_check_obs',
    'topic_to_shortTermMem_final_progress_with_self_check_obs', 'topic_to_detailedProgress',
    'computational_skill_info_all_topic'
];

export function startLearningProgress() {
    const win = window;
    const pageLoad = performance.timeOrigin;
    let progressSnapshot = null;
    let pendingProgress = Promise.resolve();
    const observedThisPage = new Set();
    const snapshotListeners = new Set();

    function mergeLevelProgress(previous, incoming) {
        return Object.fromEntries(Object.entries(incoming).flatMap(([key, rates]) => {
            if (!Array.isArray(rates) || !rates.some(Number.isFinite)) return [];

            const prior = previous[key] || [];
            const merged = Array.from({ length: Math.max(rates.length, prior.length) }, (_, index) =>
                Number.isFinite(rates[index]) ? rates[index] : prior[index]);
            return [[key, merged]];
        }));
    }

    function hasValue(value) {
        if (value == null || value === '') return false;
        return typeof value === 'object' ? Object.values(value).some(hasValue) : true;
    }

    function readSessionSnapshot() {
        try {
            return JSON.parse(sessionStorage.getItem(CACHE_KEY));
        } catch {
            return null;
        }
    }

    function saveSessionSnapshot() {
        if (!progressSnapshot?.account) return;
        try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(progressSnapshot));
        } catch {
            // The current tab can still export if browser storage is unavailable.
        }
    }

    function captureProgress(response) {
        const previousSnapshot = progressSnapshot;
        const profile = response?.profile;
        const account = getProgressAccount(response) || previousSnapshot?.account;
        if (account !== progressSnapshot?.account || (profile?.examType &&
            profile.examType !== progressSnapshot?.data.profile?.examType)) observedThisPage.clear();
        const stored = progressSnapshot || (account && readSessionSnapshot());
        const previous = stored?.account === account &&
            (!profile?.examType || profile.examType === stored?.data?.profile?.examType) ? stored : null;
        const status = response?.status;
        const levels = status ? getLevelsData(status) : {};
        const topicMaps = Object.fromEntries(TOPIC_DETAIL_FIELDS.map(field => [field, status?.[field]]));
        if (!hasValue(levels) && !hasValue(topicMaps)) {
            progressSnapshot = previous || null;
            notifySnapshot({ previousSnapshot, snapshot: progressSnapshot, subjects: [] });
            return progressSnapshot;
        }

        const info = status.progress_report_info || {};
        const capturedAt = Date.now();
        const receivedAt = {};
        for (const [field, topics] of Object.entries(topicMaps)) {
            receivedAt[field] = Object.fromEntries(Object.entries(topics || {})
                .filter(([, value]) => hasValue(value)).map(([key]) => [key, capturedAt]));
        }

        const data = mergeAvailable(previous?.data, {
            profile: profile && {
                examType: profile.examType,
                nickname: profile.nickname,
                surveyContent: profile.surveyContent && {
                    examYear: profile.surveyContent.examYear,
                    targetScore: profile.surveyContent.targetScore,
                    usingTextBookcalc: profile.surveyContent.usingTextBookcalc,
                    usingVideocalc: profile.surveyContent.usingVideocalc
                },
                inAppMessageInfo: profile.inAppMessageInfo && {
                    totalTimeSpent: profile.inAppMessageInfo.totalTimeSpent,
                    numFinishedTutorSession: profile.inAppMessageInfo.numFinishedTutorSession
                }
            },
            status: {
                ...topicMaps,
                progress_report_info: {
                    progress_info_per_topic_all_module: mergeLevelProgress(getLevelsData(previous?.data?.status || {}), levels),
                    mock_exam_correct_rate_info: info.mock_exam_correct_rate_info,
                    wrong_problem_reason_info: info.wrong_problem_reason_info
                }
            }
        });
        if (Array.isArray(status.topics_with_yellowDot)) data.status.topics_with_yellowDot = status.topics_with_yellowDot;
        const previousPeriods = previous?.data.status.progress_report_info?.period_to_progress_change_info;
        data.status.progress_report_info.period_to_progress_change_info = mergeProgressPeriods(
            previousPeriods, info.period_to_progress_change_info, previous?.capturedAt, capturedAt);
        const unchanged = previous && buildPureMarkdownReport(previous.data) === buildPureMarkdownReport(data);
        const unchangedRefreshes = unchanged ?
            (previous.unchangedRefreshes || 0) + (previous.pageLoad !== pageLoad ? 1 : 0) : 0;
        const observed = getObservedSubjects(status);
        observed.forEach(subject => observedThisPage.add(subject.id));
        progressSnapshot = {
            account, data, capturedAt, pageLoad: pageLoad, unchangedRefreshes,
            receivedAt: mergeAvailable(previous?.receivedAt, receivedAt),
            subjectAt: { ...previous?.subjectAt, ...Object.fromEntries(observed.map(subject => [subject.id, capturedAt])) },
            lastCopy: previous?.lastCopy
        };
        saveSessionSnapshot();
        notifySnapshot({ previousSnapshot, snapshot: progressSnapshot, subjects: observed });
        return progressSnapshot;
    }

    function isProgressRequest(input) {
        const url = typeof input === 'string' ? input : input?.url || input?.href;
        return typeof url === 'string' &&
            /^(?:[^?#]*\/)?getUserProfile(?:Diagram(?:Last)?)?\/?(?:[?#]|$)/.test(url);
    }

    function queueProgressCapture(read, background = true) {
        const deadline = Date.now() + PROGRESS_TIMEOUT;
        const capture = pendingProgress.then(async () => {
            if (Date.now() >= deadline) return null;
            if (background) {
                await new Promise(resolve => {
                    if (win.requestIdleCallback) win.requestIdleCallback(resolve, { timeout: 1000 });
                    else win.setTimeout(resolve, 0);
                });
            }
            const remaining = deadline - Date.now();
            if (remaining <= 0) return null;
            let timer;
            try {
                const timeout = new Promise(resolve => { timer = win.setTimeout(resolve, remaining); });
                const data = await Promise.race([read(), timeout]);
                return data ? { data, snapshot: captureProgress(data) } : null;
            } finally {
                win.clearTimeout(timer);
            }
        }).catch(() => null);
        pendingProgress = capture;
        return capture;
    }

    function waitForProgress(task, signal) {
        if (signal.aborted) return Promise.resolve(null);
        return new Promise(resolve => {
            const finish = value => {
                signal.removeEventListener('abort', abort);
                resolve(value);
            };
            const abort = () => finish(null);
            signal.addEventListener('abort', abort, { once: true });
            task.then(finish);
        });
    }

    // Collect only progress responses, after native request handlers have run.
    try {
        const XHR = win.XMLHttpRequest.prototype;
        const originalOpen = XHR.open;
        const originalSend = XHR.send;
        const progressRequests = new WeakSet();

        XHR.open = function(method, url) {
            const result = originalOpen.apply(this, arguments);
            if (isProgressRequest(url)) progressRequests.add(this);
            else progressRequests.delete(this);
            return result;
        };

        XHR.send = function() {
            if (!progressRequests.has(this)) return originalSend.apply(this, arguments);
            const collect = () => {
                if (!this.status) return;
                try {
                    const text = this.responseText;
                    queueProgressCapture(() => JSON.parse(text));
                } catch {}
            };
            this.addEventListener('loadend', collect, { once: true });
            try {
                return originalSend.apply(this, arguments);
            } catch (error) {
                this.removeEventListener('loadend', collect);
                throw error;
            }
        };
    } catch (e) {}

    // Clone before handing the original body to the host, without delaying its promise.
    const originalFetch = win.fetch;
    try {
        win.fetch = function(...args) {
            const request = originalFetch.apply(this, args);
            if (isProgressRequest(args[0])) {
                request.then(response => {
                    const clone = response.clone();
                    queueProgressCapture(() => clone.json());
                }).catch(() => {});
            }
            return request;
        };
    } catch (e) {}

    async function fetchFullJsonActively(accept, signal = AbortSignal.timeout(PROGRESS_TIMEOUT)) {
        const candidateUrls = [
            '/getUserProfileDiagramLast',
            '/getUserProfile',
            '/getUserProfileDiagram',
            'https://app.bestzixue.com/getUserProfileDiagramLast',
            'https://app.bestzixue.com/getUserProfile',
            'https://app.zhinengxing.com/getUserProfileDiagramLast',
            'https://app.zhinengxing.com/getUserProfile'
        ];

        for (const url of candidateUrls) {
            if (signal?.aborted) break;
            if (accept && new URL(url, location.href).origin !== location.origin) continue;
            try {
                const res = await originalFetch.call(win, url, { credentials: 'include', cache: 'no-store', signal });
                if (res.ok) {
                    const capture = queueProgressCapture(async () => {
                        if (signal.aborted) return null;
                        const data = await res.json();
                        return !signal.aborted && (!accept || accept(data)) ? data : null;
                    }, false);
                    const { snapshot } = await waitForProgress(capture, signal) || {};
                    if (snapshot) return snapshot;
                }
            } catch (e) {}
        }
        return null;
    }

    function notifySnapshot(update) {
        for (const listener of snapshotListeners) listener(update);
    }

    function saveCopy(snapshot, fingerprint) {
        if (progressSnapshot && progressSnapshot.account === snapshot.account) {
            progressSnapshot.lastCopy = { fingerprint, pageLoad: snapshot.pageLoad };
            saveSessionSnapshot();
        }
    }

    return {
        pageLoad,
        readSnapshot: () => progressSnapshot,
        hasObservedSubject: subject => observedThisPage.has(subject.id),
        waitForPending: signal => waitForProgress(pendingProgress, signal),
        fetchSnapshot: fetchFullJsonActively,
        saveCopy,
        subscribe(listener) {
            snapshotListeners.add(listener);
        }
    };
}
