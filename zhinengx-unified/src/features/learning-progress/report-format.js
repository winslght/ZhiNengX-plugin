import {
    EXAM_ABILITY_LABEL, PROGRESS_HEADERS, PROGRESS_PERIODS, formatProgressDelta, getChapterChanges,
    getDailyPractice, getExcludeKeys, getProgressRows, getReportTopicName, mergeProgressPeriods, orderedTopics
} from './model.js';

export function buildPureMarkdownReport(json, capturedAt, asOf) {
    if (!json || !json.status) return null;

    const status = json.status || {};
    const profile = json.profile || {};
    const survey = profile.surveyContent || {};
    const reportInfo = status.progress_report_info || {};
    const mockExam = reportInfo.mock_exam_correct_rate_info || {};
    const wrongInfo = reportInfo.wrong_problem_reason_info || {};
    const changeInfo = asOf === undefined ? reportInfo.period_to_progress_change_info || {} :
        mergeProgressPeriods(reportInfo.period_to_progress_change_info, null, capturedAt, asOf);
    const detailed = status.topic_to_detailedProgress || {};
    const compSkillInfo = status.computational_skill_info_all_topic || {};
    const yellowDots = status.topics_with_yellowDot || [];
    const inApp = profile.inAppMessageInfo || {};

    const excludeKeys = getExcludeKeys(profile.examType);
    const examName = profile.examType === 1 ? '数学一 (数一)' : (profile.examType === 2 ? '数学二 (数二)' : (profile.examType === 3 ? '数学三 (数三)' : '考研数学'));
    let md = `## 1. 考生档案与学习概况\n\n`;
    md += `- **学员昵称**：${profile.nickname || '考研学员'}\n`;
    md += `- **报考科目**：**${examName}**\n`;
    md += `- **目标年份**：${survey.examYear || '2027'} 年 | **目标分数**：${survey.targetScore || '105-120'} 分\n`;
    md += `- **参考教材与视频**：${survey.usingTextBookcalc || '未指定'} / ${survey.usingVideocalc || '未指定'}\n`;
    md += `- **累计刷题时长**：${inApp.totalTimeSpent ? (inApp.totalTimeSpent / 3600000).toFixed(1) + ' 小时' : '未知'}\n`;
    md += `- **完成辅导 Session**：${inApp.numFinishedTutorSession || 0} 次\n`;
    if (yellowDots.length > 0) {
        const yellowNames = orderedTopics(yellowDots, excludeKeys).map(getReportTopicName).join('、');
        if (yellowNames) {
            md += `- ⚠️ **须优先消灭小黄点章节**：${yellowNames}\n`;
        }
    }
    md += `\n`;

    // 2. 核心章节熟练度五级分布 (过滤 0% 与非考纲章节)
    md += `## 2. 核心章节熟练度分布 (Level 1 ~ Level 5)\n\n`;
    const rows = getProgressRows(status, excludeKeys);
    const showExamAbility = rows.some(row => row.examAbility !== null);
    const dateHeader = showExamAbility ? ` ${EXAM_ABILITY_LABEL} |` : '';
    md += `| 章节名称 | 综合熟练度 | 抗生锈熟练度 | L1 (基础%) | L2 (进阶%) | L3 (熟练%) | L4 (拔高%) | L5 (通精%) |${dateHeader}\n`;
    md += `|${' :--- |'.repeat(showExamAbility ? 9 : 8)}\n`;

    for (const { key, levels, score, noRustyScore, examAbility } of rows) {
        const topicName = getReportTopicName(key);
        const rawScore = Number.isFinite(score) ? (score * 100).toFixed(1) + '%' : '—';
        const noRusty = Number.isFinite(noRustyScore) ? (noRustyScore * 100).toFixed(1) + '%' : '—';
        const levelCells = Array.from({ length: 5 }, (_, index) => ` ${Number.isFinite(levels[index]) ? (levels[index] * 100).toFixed(1) + '%' : '—'} |`).join('');
        const dateCell = showExamAbility ? ` ${examAbility ?? '—'} |` : '';
        md += `| **${topicName}** | **${rawScore}** | ${noRusty} |${levelCells}${dateCell}\n`;
    }

    // 3. 三维能力拆解 (过滤 0% 章节)
    md += `\n## 3. 知识点三维能力拆解 (概念 / 简单应用 / 综合技巧)\n\n`;
    md += `| 章节名称 | 💡 概念掌握 (CONCEPTS) | 🛠️ 简单应用 (APPLICATION) | ⚡ 综合技巧 (COMBO) |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;

    for (const key of orderedTopics(Object.keys(detailed), excludeKeys)) {
        const dims = detailed[key];
        if (dims && (dims.CONCEPTS > 0 || dims.SIMPLE_APPLICATION > 0 || dims.COMBO_SKILL > 0)) {
            const topicName = getReportTopicName(key);
            const concepts = Number.isFinite(dims.CONCEPTS) ? (dims.CONCEPTS * 100).toFixed(1) + '%' : '—';
            const app = Number.isFinite(dims.SIMPLE_APPLICATION) ? (dims.SIMPLE_APPLICATION * 100).toFixed(1) + '%' : '—';
            const combo = Number.isFinite(dims.COMBO_SKILL) ? (dims.COMBO_SKILL * 100).toFixed(1) + '%' : '—';
            md += `| **${topicName}** | ${concepts} | ${app} | ${combo} |\n`;
        }
    }

    // 4. 重计算题能力明细 (过滤 0 次接触的章节)
    md += `\n## 4. 重计算题硬核能力明细\n\n`;
    md += `| 章节名称 | 重计算题接触数 | 独立做对率 | 二次尝试修正次数 |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    for (const key of orderedTopics(Object.keys(compSkillInfo), excludeKeys)) {
        const info = compSkillInfo[key];
        if (info && info.num_seen_computational_heavy_problems > 0) {
            const name = getReportTopicName(key);
            const ratio = Number.isFinite(info.correct_ratio) ? (info.correct_ratio * 100).toFixed(1) + '%' : '—';
            md += `| **${name}** | ${info.num_seen_computational_heavy_problems} 题 | **${ratio}** | ${info.num_2nd_attempt_numerical_problems} 次 |\n`;
        }
    }

    const daily = getDailyPractice(mockExam);
    if (daily.length) {
        md += `\n## 5. 每日综合刷题与纯综测\n\n`;
        md += `| 日期 | 综合题量 | 综合做对 | 综合做错 | 综合正确率 | 纯综测题量 | 纯综测正确率 | 辅导题量 |\n`;
        md += `|${' :--- |'.repeat(8)}\n`;
        const accuracy = value => value === null ? '—' : value.toFixed(1) + '%';
        for (const { date, all, mock, tutor } of daily) {
            md += `| ${date} | ${all.total ?? '—'} | ${all.correct ?? '—'} | ${all.wrong ?? '—'} | ${accuracy(all.accuracy)} | ${mock.total ?? '—'} | ${accuracy(mock.accuracy)} | ${tutor ?? '—'} |\n`;
        }
    }

    // 6. 做错原因归因与诊断
    if (wrongInfo && wrongInfo.total_num_wrong > 0) {
        md += `\n## 6. 做错原因归因与诊断\n\n`;
        md += `- **记录错题总数**：${wrongInfo.total_num_wrong} 题\n`;
        md += `- **因做题速度过快粗心导致错题**：${wrongInfo.total_num_wrong_due_to_answer_too_fast || 0} 题\n`;
        md += `- **成功通过 Tutor 辅导阶段**：${wrongInfo.total_num_success_tutor_session || 0} 次\n`;
        md += `- **未成功通过 Tutor 辅导阶段**：${wrongInfo.total_num_failed_tutor_session || 0} 次\n`;
    }

    const periods = PROGRESS_PERIODS.map(([key, label]) => [label, getChapterChanges(changeInfo[key], excludeKeys)])
        .filter(([, rows]) => rows.length);
    if (periods.length) {
        md += `\n## 7. 章节进步幅度（百分点）\n\n`;
        for (const [label, rows] of periods) {
            md += `### ${label}\n\n| ${PROGRESS_HEADERS.join(' | ')} |\n`;
            md += `|${' :--- |'.repeat(PROGRESS_HEADERS.length)}\n`;
            for (const [chapter, ...deltas] of rows) {
                md += `| ${chapter} | ${deltas.map(formatProgressDelta).join(' | ')} |\n`;
            }
            md += '\n';
        }
    }

    return md;
}
