import { copyText } from '../shared/clipboard.js';
import { registerLearningTab, showLearningNotice } from './learning-progress/controls.js';
import { PROGRESS_TIMEOUT } from './learning-progress/index.js';
import { formatCaptureTime, getExcludeKeys, getLevelsData, SUBJECTS } from './learning-progress/model.js';
import { buildPureMarkdownReport } from './learning-progress/report-format.js';

function getSectionCoverage(snapshot) {
    const { status, profile } = snapshot.data;
    const levels = getLevelsData(status);
    const excludeKeys = getExcludeKeys(profile?.examType);
    const hasCoreDetail = key => ['topic', 'topic_without_rusty', 'topic_to_final_progress'].some(field =>
        Number.isFinite(status[field]?.[key]));

    return SUBJECTS.flatMap(({ name, topics }) => {
        const keys = topics.filter(key => !excludeKeys.has(key));
        const reportedKeys = keys.filter(key =>
            (Array.isArray(levels[key]) && levels[key].some(rate => rate > 0)) || hasCoreDetail(key));
        if (!keys.length || (name === '概率论' && !reportedKeys.length)) return [];

        const times = Object.values(snapshot.receivedAt || {}).flatMap(topicTimes =>
            keys.map(key => topicTimes?.[key]).filter(Number.isFinite));
        const incomplete = !keys.some(hasCoreDetail) || reportedKeys.some(key => !hasCoreDetail(key));
        return [{ name, times, incomplete }];
    });
}

function buildSourceNotes(snapshot, sections) {
    return sections.map(({ name, times, incomplete }) => {
        if (!times.length) return name + '明细尚未获取';
        const oldest = Math.min(...times);
        const latest = Math.max(...times);
        return name + ' ' + formatCaptureTime(oldest) +
            (latest !== oldest ? ' 至 ' + formatCaptureTime(latest) : '') +
            (oldest < snapshot.capturedAt ? '（含缓存）' : '') +
            (incomplete ? '（明细不全）' : '');
    }).join('；');
}

async function fingerprintReport(report) {
    try {
        const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(report));
        return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
    } catch {
        return report;
    }
}

function recordSuccessfulCopy(progress, snapshot, fingerprint) {
    const prior = snapshot.lastCopy;
    const same = prior?.fingerprint === fingerprint;
    const refreshed = snapshot.pageLoad === progress.pageLoad && prior?.pageLoad !== progress.pageLoad;
    progress.saveCopy(snapshot, fingerprint);

    const captured = formatCaptureTime(snapshot.capturedAt);
    const source = snapshot.pageLoad !== progress.pageLoad ? '本次未取得新的有效数据，正在使用 ' + captured + ' 的缓存。' :
        '数据获取于 ' + captured + '。';
    if (!same) return '已复制。' + source;
    if (snapshot.pageLoad !== progress.pageLoad) return '已复制，内容与上次一致。' + source;
    if (refreshed && snapshot.unchangedRefreshes >= 2) return '已于 ' + captured + ' 重新获取，数据暂无变化。完成新的练习或测试后，可以再导出看看。';
    if (refreshed) return '已于 ' + captured + ' 重新获取，内容与上次相同。';
    if (snapshot.unchangedRefreshes > 0) return '已复制，内容与上次一致。' + source;
    return '已复制，内容与上次相同。可刷新网页重新获取。' + source;
}

export function mountLearningReport(progress) {
    registerLearningTab('modulePageTabs导出', (exportBtn, wrapper) => {
        wrapper.innerHTML = `
            <svg class="MuiSvgIcon-root" focusable="false" viewBox="0 0 24 24" aria-hidden="true" id="exportIconSvg">
                <path fill="none" d="M0 0h24v24H0V0z"></path>
                <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"></path>
            </svg>
            <span id="exportTabText">导出报告</span>
        `;

        exportBtn.addEventListener('click', async () => {
            if (exportBtn.disabled) return;
            exportBtn.disabled = true;
            const textSpan = exportBtn.querySelector('#exportTabText');
            const iconSvg = exportBtn.querySelector('#exportIconSvg');
            const originalText = '导出报告';

            try {
                textSpan.innerText = '生成中...';

                const signal = AbortSignal.timeout(PROGRESS_TIMEOUT);
                await progress.waitForPending(signal);
                const snapshot = progress.readSnapshot() || await progress.fetchSnapshot(undefined, signal);
                if (!snapshot) {
                    showLearningNotice('尚未获取进度数据。请确认已登录，再刷新网页。', true);
                    return;
                }

                const reportContent = buildPureMarkdownReport(snapshot.data, snapshot.capturedAt, Date.now());
                if (!reportContent) {
                    showLearningNotice('进度数据不完整，请刷新网页后再导出。', true);
                    return;
                }

                const captured = formatCaptureTime(snapshot.capturedAt);
                const date = captured.slice(0, 10).replaceAll('-', '/');
                const sections = getSectionCoverage(snapshot);
                const sources = buildSourceNotes(snapshot, sections);
                const missing = sections.filter(section => section.incomplete).map(section => section.name).join('、');
                const warning = missing ? missing + '明细不全。请切换到对应科目并刷新，再导出完整报告。' : '';
                if (warning) showLearningNotice(warning, true);

                const reportMarkdown = `# 知能行${date}导出报告\n\n- **数据获取时间**：${captured}\n` +
                    (sources ? `- **各科明细**：${sources}\n` : '') + `\n${reportContent}`;
                const copySuccess = await copyText(reportMarkdown, '诊断报告');
                if (copySuccess) {
                    const fingerprint = await fingerprintReport(reportContent);
                    const feedback = recordSuccessfulCopy(progress, snapshot, fingerprint);
                    showLearningNotice(warning ? warning + '\n' + feedback : feedback, Boolean(warning));
                    textSpan.innerText = '复制成功!';
                    textSpan.style.color = '#4ade80';
                    if (iconSvg) iconSvg.style.color = '#4ade80';
                    setTimeout(() => {
                        textSpan.innerText = originalText;
                        textSpan.style.color = '';
                        if (iconSvg) iconSvg.style.color = '';
                    }, 2500);
                }
            } catch (err) {
                console.error('【知能行 AI 导出器】导出报告运行时异常:', err);
                showLearningNotice('导出报告失败：' + (err.message || err), true);
            } finally {
                exportBtn.disabled = false;
                if (textSpan && textSpan.innerText === '生成中...') {
                    textSpan.innerText = originalText;
                }
            }
        });
    });
}
