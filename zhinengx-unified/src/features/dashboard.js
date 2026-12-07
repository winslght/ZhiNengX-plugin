import { registerLearningTab, showLearningNotice } from './learning-progress/controls.js';
import { PROGRESS_TIMEOUT } from './learning-progress/index.js';
import {
    EXAM_ABILITY_LABEL, PROGRESS_HEADERS, PROGRESS_PERIODS, RADAR_METRICS, SUBJECTS, TOPIC_NAMES,
    formatCaptureTime, formatProgressDelta, getChapterChanges, getDailyPractice, getExcludeKeys,
    getObservedSubjects, getProgressAccount, getProgressRows, getRadarTopics, mergeProgressPeriods
} from './learning-progress/model.js';

const REFRESH_KEY = 'znx-dashboard-subject-refresh';

export function mountLearningDashboard(progress) {
    // Share the request between chart clicks and a resumed subject refresh.
    let echartsLoad = null;
    function loadECharts() {
        if (echartsLoad) return echartsLoad;
        echartsLoad = new Promise(resolve => {
            const script = document.createElement('script');
            script.id = 'echarts-lib';
            script.src = 'https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js';
            const finish = loaded => {
                if (!loaded) {
                    script.remove();
                    echartsLoad = null;
                }
                resolve(loaded);
            };
            script.onload = () => finish(typeof window.echarts?.init === 'function');
            script.onerror = () => finish(false);
            document.head.appendChild(script);
        });
        return echartsLoad;
    }

    let refreshingSubject = null;
    let dashboardRefreshMessage = '';
    let dashboardCachedSubject = null;
    let dashboardRenderPending = false;

    function scheduleDashboardRender() {
        const isOpen = () => document.getElementById('znx-dashboard-modal')?.style.display === 'block';
        if (dashboardRenderPending || refreshingSubject || !isOpen()) return;
        dashboardRenderPending = true;
        requestAnimationFrame(() => {
            dashboardRenderPending = false;
            if (!refreshingSubject && isOpen()) renderCharts();
        });
    }

    function getCurrentSubject() {
        const titles = Array.from(document.querySelectorAll('.MuiAppBar-root button'), button => button.textContent.trim());
        const fromTitle = SUBJECTS.find(subject => titles.some(title => title.endsWith('-' + subject.nativeName)));
        if (fromTitle) return fromTitle;
        try {
            const active = localStorage.getItem('activeModule');
            return SUBJECTS.find(subject => subject.module === active);
        } catch {
            return null;
        }
    }

    function renderDashboardCoverage() {
        const panel = document.getElementById('znx-dashboard-coverage');
        if (!panel) return;
        const snapshot = progress.readSnapshot();
        const profile = snapshot?.data.profile;
        const observed = getObservedSubjects(snapshot?.data.status || {});
        const excluded = profile?.examType ? getExcludeKeys(profile.examType) : new Set();
        const current = getCurrentSubject();
        const focused = panel.contains(document.activeElement) && document.activeElement.dataset.znxRefreshSubject;
        panel.innerHTML = `<div style="display:flex;gap:12px;flex-wrap:wrap">
            ${SUBJECTS.map(subject => {
                const applicable = subject.topics.some(topic => !excluded.has(topic));
                const acquired = observed.includes(subject);
                const time = snapshot?.subjectAt?.[subject.id];
                const cached = acquired && dashboardCachedSubject === subject;
                const status = !applicable ? '不在考纲' : cached ? '缓存数据' : acquired ? '已获取' : '待获取';
                const color = !applicable ? '#475569' : acquired && !cached ? '#166534' : '#92400e';
                const action = refreshingSubject === subject ? '刷新中…' :
                    current === subject ? '刷新数据' : '跳转并刷新';
                return `<div data-znx-subject="${subject.id}" style="flex:1 1 210px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:#f8fafc;border:1px solid #dbe4ef;border-radius:8px">
                    <div><strong>${subject.name}</strong> <span style="color:${color}">${status}</span>
                    ${applicable && acquired && Number.isFinite(time) ? `<small style="display:block;color:#475569">${formatCaptureTime(time)}</small>` : ''}</div>
                    ${applicable ? `<button type="button" data-znx-refresh-subject="${subject.id}"
                        aria-label="${subject.name} ${action}" ${refreshingSubject ? 'disabled' : ''}
                        style="padding:6px 10px;color:#1e3a8a;background:white;border:1px solid #a5b4c8;border-radius:6px">${action}</button>` : ''}
                </div>`;
            }).join('')}
        </div><p role="status" style="color:#374151;margin:8px 0 0"></p>`;
        panel.querySelector('[role="status"]').textContent = dashboardRefreshMessage ||
            (snapshot ? '' : '尚未收到进度数据，可以选择科目刷新。');
        panel.querySelectorAll('[data-znx-refresh-subject]').forEach(button => {
            const subject = SUBJECTS.find(item => item.id === button.dataset.znxRefreshSubject);
            button.onclick = () => refreshDashboardSubject(subject);
            if (focused === subject.id) button.focus({ preventScroll: true });
        });
    }

    async function waitForSubjectUi(find) {
        const deadline = performance.now() + 4000;
        do {
            const result = find();
            if (result) return result;
            await new Promise(resolve => setTimeout(resolve, 80));
        } while (performance.now() < deadline);
        return null;
    }

    function getSubjectDialog() {
        return Array.from(document.querySelectorAll('.MuiDialog-paper[role="dialog"]')).find(dialog =>
            dialog.querySelector('.MuiDialogTitle-root h2')?.textContent.trim() === '切换到其他科目' &&
            !dialog.closest('[aria-hidden="true"]') && dialog.getClientRects().length);
    }

    async function collectDashboardSubject(subject, account, afterNavigation = false) {
        const signal = AbortSignal.timeout(PROGRESS_TIMEOUT);
        await progress.waitForPending(signal);
        const acceptedAccount = snapshot => !!snapshot && (!account || snapshot.account === account);
        const receivedOnPage = () => acceptedAccount(progress.readSnapshot()) && progress.hasObservedSubject(subject);
        let acquired = afterNavigation && receivedOnPage();
        if (!acquired) {
            const response = await progress.fetchSnapshot(data => (!account || getProgressAccount(data) === account) &&
                getObservedSubjects(data.status || {}).includes(subject), signal);
            acquired = !!response || (afterNavigation && receivedOnPage());
        }
        if (acquired) {
            finishDashboardRefresh(subject.name + '数据已刷新。');
            return;
        }
        const snapshot = progress.readSnapshot();
        const hasCache = acceptedAccount(snapshot) && getObservedSubjects(snapshot.data.status).includes(subject);
        const time = snapshot?.subjectAt?.[subject.id];
        const cacheNote = hasCache ? '仍显示' +
            (Number.isFinite(time) ? ' ' + formatCaptureTime(time) + ' 的' : '上次获取的') + '缓存。' : '';
        finishDashboardRefresh('本次未收到' + subject.name + '数据。' + cacheNote + '可在对应科目页面重试。', hasCache ? subject : null);
    }

    function finishDashboardRefresh(message, cachedSubject = null) {
        refreshingSubject = null;
        dashboardRefreshMessage = message;
        dashboardCachedSubject = cachedSubject;
        if (document.getElementById('znx-dashboard-modal')?.style.display === 'block') renderCharts();
    }

    async function refreshDashboardSubject(subject) {
        if (refreshingSubject) return;
        refreshingSubject = subject;
        dashboardRefreshMessage = '正在获取' + subject.name + '数据…';
        dashboardCachedSubject = null;
        renderDashboardCoverage();
        const account = progress.readSnapshot()?.account;
        if (getCurrentSubject() === subject) {
            await collectDashboardSubject(subject, account);
            return;
        }

        const switchLink = Array.from(document.querySelectorAll('.MuiAppBar-root a[href="#"]'))
            .find(link => link.textContent.trim() === '切换至其他科目');
        if (!switchLink) {
            finishDashboardRefresh('当前页面没有科目切换入口，请回到训练或进度页再试。');
            return;
        }

        const modal = document.getElementById('znx-dashboard-modal');
        modal.style.display = 'none';
        switchLink.click();
        const dialog = await waitForSubjectUi(getSubjectDialog);
        const action = dialog && await waitForSubjectUi(() => Array.from(dialog.querySelectorAll('button'))
            .find(button => button.textContent.trim() === '切换到' + subject.nativeName));
        if (!action || action.disabled) {
            if (!dialog) modal.style.display = 'block';
            finishDashboardRefresh('站点当前无法切换到' + subject.name + '，请查看原生科目切换提示。');
            if (dialog) showLearningNotice(dashboardRefreshMessage, true);
            return;
        }

        const intent = JSON.stringify({ subject: subject.id, account, pageLoad: progress.pageLoad, expiresAt: Date.now() + 60000 });
        try {
            sessionStorage.setItem(REFRESH_KEY, intent);
        } catch {
            showLearningNotice('切换后请手动打开数据图表。');
        }
        action.click();
        setTimeout(() => {
            if (refreshingSubject !== subject) return;
            try {
                if (sessionStorage.getItem(REFRESH_KEY) === intent) sessionStorage.removeItem(REFRESH_KEY);
            } catch {}
            finishDashboardRefresh('站点尚未完成切换。可在当前页面重新打开数据图表。');
            showLearningNotice(dashboardRefreshMessage, true);
        }, 12000);
    }

    async function resumeDashboardRefresh() {
        let pending;
        try {
            pending = JSON.parse(sessionStorage.getItem(REFRESH_KEY));
            if (!pending || pending.pageLoad === progress.pageLoad) return;
            sessionStorage.removeItem(REFRESH_KEY);
        } catch {
            return;
        }
        const subject = SUBJECTS.find(item => item.id === pending.subject);
        if (!subject || !(pending.expiresAt > Date.now())) return;
        if (!await waitForSubjectUi(() => getCurrentSubject() === subject)) return;
        refreshingSubject = subject;
        dashboardRefreshMessage = '正在获取' + subject.name + '数据…';
        createDashboardModal();
        loadECharts().then(loaded => {
            if (loaded) scheduleDashboardRender();
            else showLearningNotice('图表加载失败，点击「数据图表」可重试。', true);
        });
        await collectDashboardSubject(subject, pending.account, true);
    }

    function createDashboardModal() {
        const existingModal = document.getElementById('znx-dashboard-modal');
        if (existingModal) {
            existingModal.style.display = 'block';
            renderCharts();
            return;
        }

        const modal = document.createElement('div');
        modal.id = 'znx-dashboard-modal';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(245, 247, 250, 0.95); z-index: 9999999;
            overflow-y: auto; display: block; padding: 40px; box-sizing: border-box;
            backdrop-filter: blur(10px);
        `;

        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '✖ 关闭大屏';
        closeBtn.style.cssText = `
            position: fixed; top: 20px; right: 40px; padding: 10px 20px;
            background: #ffffff; border: 1px solid #d1d5db; border-radius: 8px;
            cursor: pointer; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            color: #374151; z-index: 10; transition: all 0.2s;
        `;
        closeBtn.onmouseover = () => { closeBtn.style.background = '#f3f4f6'; };
        closeBtn.onmouseout = () => { closeBtn.style.background = '#ffffff'; };
        closeBtn.onclick = () => { modal.style.display = 'none'; };

        const title = document.createElement('h1');
        title.innerHTML = '📊 知能行数据全景图';
        title.style.cssText = 'text-align: center; color: #1e3a8a; margin-bottom: 30px; font-size: 32px; font-weight: bold;';

        const chartsContainer = document.createElement('div');
        chartsContainer.id = 'znx-dashboard-charts';
        chartsContainer.style.cssText = `
            display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(430px, calc((100% - 30px) / 2))), 1fr)); gap: 30px; max-width: 1400px; margin: 0 auto;
        `;

        const chart1 = document.createElement('div'); chart1.id = 'znx-chart-bar'; chart1.style.cssText = 'background: #fff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); padding: 30px; grid-column: 1 / -1; overflow-x: auto;';
        const chart2 = document.createElement('div'); chart2.id = 'znx-chart-radar'; chart2.style.cssText = 'height: 560px; min-width: 0; background: #fff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); padding: 20px;';
        const chart3 = document.createElement('div'); chart3.id = 'znx-chart-line'; chart3.style.cssText = 'height: 560px; min-width: 0; background: #fff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); padding: 20px;';

        chartsContainer.appendChild(chart1);
        chartsContainer.appendChild(chart2);
        chartsContainer.appendChild(chart3);

        const changes = document.createElement('section');
        changes.id = 'znx-chart-progress-changes';
        changes.style.cssText = chart1.style.cssText;
        chartsContainer.appendChild(changes);

        modal.appendChild(closeBtn);
        modal.appendChild(title);
        const coverage = document.createElement('section');
        coverage.id = 'znx-dashboard-coverage';
        coverage.setAttribute('aria-label', '科目数据采集状态');
        coverage.style.cssText = 'max-width:1400px;margin:0 auto 18px;color:#1f2937';
        modal.appendChild(coverage);
        modal.appendChild(chartsContainer);
        document.body.appendChild(modal);

        renderCharts();
    }

    const PROGRESS_SERIES_STYLES = [
        { color: '#ffffff', borderColor: '#64748b', borderWidth: 1 },
        { color: '#16a34a' },
        { color: '#2563eb' },
        { color: '#9333ea' },
        { color: '#ea580c' },
        { color: '#dc2626' }
    ];

    function formatProgressTooltip(points) {
        const content = document.createElement('div');
        content.style.cssText = 'display:grid;grid-template-columns:max-content max-content;gap:3px 20px;';
        const title = document.createElement('div');
        title.style.gridColumn = '1 / -1';
        title.textContent = points[0]?.axisValueLabel || '';
        content.append(title);

        for (const { seriesName, seriesIndex, value } of points) {
            const label = document.createElement('span');
            const dot = document.createElement('span');
            const style = PROGRESS_SERIES_STYLES[seriesIndex];
            dot.style.cssText = 'display:inline-block;width:10px;height:10px;box-sizing:border-box;border-radius:50%;margin-right:6px';
            dot.style.backgroundColor = style.color;
            if (style.borderWidth) dot.style.border = style.borderWidth + 'px solid ' + style.borderColor;
            label.append(dot, seriesName);
            const amount = document.createElement('span');
            amount.style.cssText = 'text-align:right;font-variant-numeric:tabular-nums;';
            amount.textContent = Number.isFinite(value) ? formatProgressDelta(value) + ' 个百分点' : '—';
            content.append(label, amount);
        }
        return content.outerHTML;
    }

    function renderProgressChanges(changeInfo, excludeKeys) {
        const panel = document.getElementById('znx-chart-progress-changes');
        const openDetails = new Set([...panel.querySelectorAll('details[open]')].map(details => details.dataset.period));
        for (const plot of panel.querySelectorAll('[data-znx-progress-plot]')) {
            echarts.getInstanceByDom(plot)?.dispose();
        }

        const periods = PROGRESS_PERIODS.map(([key, label]) =>
            ({ key, label, rows: getChapterChanges(changeInfo?.[key], excludeKeys) }));
        const values = periods.flatMap(({ rows }) => rows.flatMap(([, ...deltas]) =>
            deltas.filter(value => value !== null)));
        const min = Math.min(0, Math.floor(Math.min(0, ...values) * 1.1));
        const max = Math.max(1, Math.ceil(Math.max(0, ...values) * 1.1));

        panel.innerHTML = `<h2 style="font-size:20px;margin:0 0 18px">章节进步幅度（百分点）</h2>` +
            periods.map(({ key, label, rows }) => `
                <section style="padding:16px 0;border-top:1px solid #e5e7eb">
                    <h3 style="font-size:16px;margin:0 0 8px">${label}</h3>
                    ${rows.length ? `
                        <div data-znx-progress-plot="${key}" style="height:${Math.max(210, rows.length * 72 + 90)}px"></div>
                        <details data-period="${key}"${openDetails.has(key) ? ' open' : ''}>
                            <summary style="cursor:pointer;width:fit-content;padding:8px 12px;border:1px solid #93c5fd;border-radius:8px;background:#eff6ff;color:#1e40af;font-size:15px;font-weight:700">查看明细</summary>
                            <div style="overflow-x:auto">
                                <table style="width:100%;min-width:620px;margin-top:12px;border-collapse:collapse;text-align:center;font-size:15px;line-height:1.5">
                                    <thead><tr>${PROGRESS_HEADERS.map(name => `<th scope="col" style="padding:10px">${name}</th>`).join('')}</tr></thead>
                                    <tbody>${rows.map(([chapter, ...deltas]) => `<tr style="border-top:1px solid #e5e7eb">
                                        ${[chapter, ...deltas.map(formatProgressDelta)].map(value => `<td style="padding:10px">${value}</td>`).join('')}
                                    </tr>`).join('')}</tbody>
                                </table>
                            </div>
                        </details>` : '<p>这个时段暂无章节进步明细。</p>'}
                </section>`).join('');

        for (const { key, rows } of periods) {
            if (!rows.length) continue;

            const plot = panel.querySelector(`[data-znx-progress-plot="${key}"]`);
            const names = PROGRESS_HEADERS.slice(1);
            echarts.init(plot).setOption({
                grid: { left: 8, right: 20, top: 38, bottom: 18, containLabel: true },
                legend: { type: 'scroll', top: 0, data: names, icon: 'rect' },
                tooltip: { trigger: 'axis', formatter: formatProgressTooltip },
                xAxis: { type: 'value', min, max },
                yAxis: {
                    type: 'category', inverse: true, data: rows.map(([chapter]) => chapter),
                    axisLabel: { fontSize: 16, fontWeight: 'bold', width: 165, overflow: 'truncate' },
                    axisLine: { onZero: false },
                    splitLine: { show: true, interval: 0, lineStyle: { color: '#cbd5e1', width: 1.25 } }
                },
                series: names.map((name, index) => ({
                    name,
                    type: 'bar',
                    barMaxWidth: 7,
                    data: rows.map(row => row[index + 1]),
                    itemStyle: PROGRESS_SERIES_STYLES[index],
                    markLine: {
                        silent: true, symbol: 'none', label: { show: false },
                        lineStyle: { type: 'solid', color: '#64748b' },
                        data: [{ xAxis: 0 }]
                    }
                }))
            });
        }
    }

    function getDashboardChart(id) {
        const container = document.getElementById(id);
        return echarts.getInstanceByDom(container) || echarts.init(container);
    }

    function renderMatrixProgressCell(percent, label) {
        return `
            <td style="padding: 15px 10px;">
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center;">
                    <div style="border: 1px solid rgb(69, 101, 155); background: linear-gradient(to right, rgb(121, 179, 82) ${percent}%, white ${percent}%); height: 16px; width: 90%; border-radius: 2px;"></div>
                    <div style="color: #4b5563; font-size: 13px; font-weight: bold; margin-top: 6px;">${label}</div>
                </div>
            </td>
        `;
    }

    function renderCharts() {
        renderDashboardCoverage();
        const snapshot = progress.readSnapshot();
        const showCharts = !!snapshot && typeof window.echarts?.init === 'function';
        document.getElementById('znx-dashboard-charts').style.display = showCharts ? 'grid' : 'none';
        if (!showCharts) return;
        const { status, profile = {} } = snapshot.data;
        const excludeKeys = getExcludeKeys(profile.examType);

        const rows = getProgressRows(status, excludeKeys);
        const showExamAbility = rows.some(row => row.examAbility !== null);

        // 1. 原生级进度矩阵
        const matrixContainer = document.getElementById('znx-chart-bar');

        let matrixHtml = `
            <div style="font-size: 22px; font-weight: bold; text-align: center; color: #1f2937; margin-bottom: 25px;">各章节熟练度分布 (Level 1 - Level 5)</div>
            <table style="width: 100%; border-collapse: collapse; text-align: center; min-width: 800px;">
                <thead>
                    <tr style="border-bottom: 2px solid #e5e7eb; color: #4b5563; font-size: 15px;">
                        <th style="padding: 15px 10px; text-align: left; width: 20%;">章节名称</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 1 (基础)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 2 (进阶)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 3 (熟练)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 4 (拔高)</th>
                        <th style="padding: 15px 10px; width: 16%;">等级 5 (通精)</th>
                        ${showExamAbility ? `<th style="padding: 15px 10px; white-space: nowrap;">${EXAM_ABILITY_LABEL}</th>` : ''}
                    </tr>
                </thead>
                <tbody>
        `;

        for (const { key, levels: rates, examAbility } of rows) {
            matrixHtml += `<tr style="border-bottom: 1px solid #f3f4f6;">`;
            matrixHtml += `<td style="padding: 18px 10px; text-align: left; font-weight: bold; color: #111827; font-size: 16px;">${TOPIC_NAMES[key] || key.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</td>`;

            for (let i = 0; i < 5; i++) {
                const percent = Number.isFinite(rates[i]) ? rates[i] * 100 : null;
                if (percent > 0) {
                    matrixHtml += renderMatrixProgressCell(percent, percent.toFixed(1) + '%');
                } else {
                    matrixHtml += `
                        <td style="padding: 15px 10px;">
                            <div style="color: #d1d5db; font-size: 13px; font-weight: 500;">${percent === null ? '—' : '0.0%'}</div>
                        </td>
                    `;
                }
            }
            if (showExamAbility) {
                matrixHtml += examAbility === null
                    ? '<td style="padding: 15px 10px;">—</td>'
                    : renderMatrixProgressCell(Number.parseFloat(examAbility), examAbility);
            }
            matrixHtml += `</tr>`;
        }

        matrixHtml += `</tbody></table>`;
        matrixContainer.innerHTML = matrixHtml;

        // 2. 三维能力雷达图
        const radarTopics = getRadarTopics(status, excludeKeys, snapshot.receivedAt?.topic_to_detailedProgress);
        const missingAxes = new Set(radarTopics.filter(topic => topic.values.every(value => value === null)).map(topic => topic.name));
        const radarSeries = RADAR_METRICS.map(([, name], index) => {
            const value = radarTopics.map(topic => topic.values[index]);
            const partial = value.includes(null);
            return { name, value, symbol: partial ? 'none' : 'circle', lineStyle: { type: partial ? 'dashed' : 'solid' } };
        }).filter(series => series.value.some(Number.isFinite));
        const radarNotes = [
            missingAxes.size ? '* 暂无数据' : '',
            radarSeries.some(series => series.value.includes(null)) ? '虚线表示该项指标有缺失' : ''
        ].filter(Boolean).join('　');
        const radarChart = getDashboardChart('znx-chart-radar');
        const radarWidth = radarChart.getWidth();
        const radarRadius = Math.max(24, Math.min(radarWidth * 0.34, (radarWidth - 250) / 2, radarChart.getHeight() * 0.43));
        radarChart.setOption({
            title: { text: '知识点三维能力雷达', left: 'center',
                subtext: radarNotes },
            tooltip: { formatter: ({ name, value }) => [name, ...radarTopics.map((topic, i) =>
                topic.name + '：' + (Number.isFinite(value?.[i]) ? value[i].toFixed(1) + '%' : '暂无数据'))].join('<br>') },
            legend: { top: 'bottom' },
            radar: {
                indicator: radarTopics.map(topic => ({ name: topic.name, max: 100 })),
                radius: radarRadius,
                axisNameGap: 8,
                axisName: { fontSize: 12, width: 80, overflow: 'breakAll',
                    formatter: name => missingAxes.has(name) ? name + ' *' : name }
            },
            series: [{ type: 'radar', data: radarSeries }]
        });

        const daily = getDailyPractice(status.progress_report_info?.mock_exam_correct_rate_info);
        getDashboardChart('znx-chart-line').setOption({
            title: { text: '每日刷题与综测', left: 'center' },
            tooltip: { trigger: 'axis' },
            legend: { type: 'scroll', bottom: 0 },
            grid: { bottom: 55, containLabel: true },
            xAxis: { type: 'category', data: daily.map(day => day.date) },
            yAxis: [
                { type: 'value', name: '正确率 (%)', max: 100 },
                { type: 'value', name: '题量', position: 'right' }
            ],
            series: [
                { name: '综合正确率', type: 'line', data: daily.map(day => day.all.accuracy), itemStyle: { color: '#047857' } },
                { name: '纯综测正确率', type: 'line', data: daily.map(day => day.mock.accuracy), itemStyle: { color: '#7c3aed' } },
                { name: '综合题量', type: 'bar', yAxisIndex: 1, data: daily.map(day => day.all.total), itemStyle: { color: '#93c5fd' } },
                { name: '纯综测题量', type: 'bar', yAxisIndex: 1, data: daily.map(day => day.mock.total), itemStyle: { color: '#a78bfa' } },
                { name: '辅导题量', type: 'bar', yAxisIndex: 1, data: daily.map(day => day.tutor), itemStyle: { color: '#fbbf24' } }
            ]
        });
        const changeInfo = mergeProgressPeriods(status.progress_report_info?.period_to_progress_change_info,
            null, snapshot.capturedAt, Date.now());
        renderProgressChanges(changeInfo, excludeKeys);
    }

    progress.subscribe(({ previousSnapshot, snapshot, subjects }) => {
        if (!refreshingSubject && dashboardCachedSubject &&
            (!snapshot || snapshot.account !== previousSnapshot?.account || subjects.includes(dashboardCachedSubject))) {
            dashboardCachedSubject = null;
            dashboardRefreshMessage = '';
        }
        scheduleDashboardRender();
    });

    registerLearningTab('modulePageTabs图表', (chartBtn, wrapper) => {
        wrapper.innerHTML = `
            <svg class="MuiSvgIcon-root" focusable="false" viewBox="0 0 24 24" aria-hidden="true" id="chartIconSvg">
                <path fill="none" d="M0 0h24v24H0V0z"></path>
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"></path>
            </svg>
            <span id="chartTabText">数据图表</span>
        `;

        const label = wrapper.querySelector('#chartTabText');
        label.setAttribute('aria-live', 'polite');

        chartBtn.addEventListener('click', async () => {
            if (chartBtn.hasAttribute('aria-busy')) return;
            chartBtn.setAttribute('aria-busy', 'true');
            label.textContent = '图表加载中…';
            const loaded = await loadECharts();
            if (!chartBtn.isConnected) return;
            chartBtn.removeAttribute('aria-busy');
            label.textContent = loaded ? '数据图表' : '重试图表';
            if (!loaded) {
                showLearningNotice('图表加载失败，点击「重试图表」再试。', true);
                return;
            }
            createDashboardModal();
            const signal = AbortSignal.timeout(PROGRESS_TIMEOUT);
            await progress.waitForPending(signal);
            if (!progress.readSnapshot() && !refreshingSubject) {
                await progress.fetchSnapshot(() => true, signal);
            }
        });
    });

    resumeDashboardRefresh();
}
