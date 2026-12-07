// 跨科目导出顺序与网页「分类进度」的章节顺序一致
const TOPIC_ORDER = [
    "limit-compute", "func-basic", "series-limit", "func-deri",
    "mean-value", "der-application", "der-proof",
    "int-compute", "def-int-comp", "int-application",
    "2d-der", "2der-compute", "2d-int", "diff-equation",
    // 数一/数三 专属高数模块
    "curve-int", "surface-int", "series-sum", "power-series", "fourier-series", "eco-app",
    // 线代模块
    "det-compute", "vector-rank", "linear-eqn", "eigen", "quad-form",
    // 概率论模块
    "prob", "probability"
];

// 知能行 核心知识点映射字典
export const TOPIC_NAMES = {
    "limit-compute": "函数极限",
    "func-basic": "函数•微专题",
    "series-limit": "数列极限",
    "func-deri": "连续、间断与导数",
    "mean-value": "中值定理",
    "der-application": "导数应用",
    "der-proof": "导数证明",
    "int-compute": "积分1",
    "def-int-comp": "积分2",
    "int-application": "定积分应用",
    "2d-der": "多元微分概念",
    "2der-compute": "多元微分计算",
    "2d-int": "重积分",
    "diff-equation": "微分方程",

    // 数一/数三专属模块
    "curve-int": "曲线积分",
    "surface-int": "曲面积分",
    "series-sum": "级数求和",
    "power-series": "幂级数",
    "fourier-series": "傅里叶级数",
    "eco-app": "微积分在经济中的应用",

    // 线代模块
    "det-compute": "行列式与矩阵",
    "vector-rank": "秩与向量",
    "linear-eqn": "线性方程组",
    "eigen": "特征值",
    "quad-form": "二次型",

    // 概率论模块
    "prob": "概率论与数理统计",
    "probability": "概率论与数理统计"
};

const LINEAR_START = TOPIC_ORDER.indexOf('det-compute');
const PROBABILITY_START = TOPIC_ORDER.indexOf('prob');
export const SUBJECTS = [
    { id: 'calculus', module: 'calc', nativeName: '高数', name: '高数', topics: TOPIC_ORDER.slice(0, LINEAR_START) },
    { id: 'linear', module: 'la', nativeName: '线代', name: '线代', topics: TOPIC_ORDER.slice(LINEAR_START, PROBABILITY_START) },
    { id: 'probability', module: 'prob', nativeName: '概统', name: '概率论', topics: TOPIC_ORDER.slice(PROBABILITY_START) }
];
export const RADAR_METRICS = [
    ['CONCEPTS', '概念掌握'], ['SIMPLE_APPLICATION', '简单应用'], ['COMBO_SKILL', '综合技巧']
];

// 各科目考纲排除黑名单字典 (自动适应数一、数二、数三)
const EXCLUDE_KEYS_BY_EXAM = {
    1: new Set([]), // 数学一：全考纲，不过滤任何章节
    2: new Set([    // 数学二：过滤 曲线/曲面积分、级数、傅里叶、经济应用、概率论
        "curve-int", "curve-int-11-1", "curve-int-11-2", "curve-int-11-3",
        "surface-int", "surface-int-11-4", "surface-int-11-5", "surface-int-11-6", "surface-int-11-7",
        "series-sum", "series-sum-12-1", "series-sum-12-2-1", "series-sum-12-2-2",
        "power-series", "power-series-12-3", "power-series-12-4",
        "fourier-12-8", "fourier-series", "fourier-12-7-2", "fourier-12-7-3", "fourier-dirichlet-12-7-2", "fourier-extend-12-7-3",
        "eco-app", "prob", "probability", "probability_396"
    ]),
    3: new Set([    // 数学三：过滤 曲线/曲面积分、傅里叶级数
        "curve-int", "curve-int-11-1", "curve-int-11-2", "curve-int-11-3",
        "surface-int", "surface-int-11-4", "surface-int-11-5", "surface-int-11-6", "surface-int-11-7",
        "fourier-12-8", "fourier-series", "fourier-12-7-2", "fourier-12-7-3", "fourier-dirichlet-12-7-2", "fourier-extend-12-7-3"
    ])
};

export function getExcludeKeys(examType) {
    return EXCLUDE_KEYS_BY_EXAM[examType] || EXCLUDE_KEYS_BY_EXAM[2];
}

export const EXAM_ABILITY_LABEL = '12月20日';

export function orderedTopics(keys, excludeKeys) {
    const remaining = new Set(keys.filter(key => !excludeKeys.has(key)));
    const ordered = TOPIC_ORDER.filter(key => remaining.delete(key));
    return [...ordered, ...remaining];
}

function getExamAbility(status, key) {
    const verified = status.topic_to_final_progress?.[key];
    if (!Number.isFinite(verified) || verified < 0 || verified > 1) return null;

    // The native label reflects self-check and short-term memory when they
    // improve the verified value by more than 0.1 percentage points.
    const base = Math.ceil(verified * 1000);
    const selfCheck = Math.ceil((status.topic_to_final_progress_with_self_check_obs?.[key] || 0) * 1000);
    const shortTerm = Math.ceil((status.topic_to_shortTermMem_final_progress_with_self_check_obs?.[key] || 0) * 1000);
    const displayed = shortTerm - Math.max(base, selfCheck) > 1 ? shortTerm :
        (selfCheck - base > 1 ? selfCheck : base);

    return (displayed / 10) + '%';
}

export function getLevelsData(status) {
    const reportLevels = status.progress_report_info?.progress_info_per_topic_all_module;
    const annualModules = status.extra_info_for_annual_plan?.module_to_topic_to_progress_per_level;
    if (reportLevels) return reportLevels;
    if (annualModules) return Object.assign({}, ...Object.values(annualModules));

    return status.topic_to_level_to_progress_with_self_check_obs || {};
}

export function getProgressRows(status, excludeKeys) {
    const levelsData = getLevelsData(status);
    const rows = [];

    for (const key of orderedTopics([...Object.keys(levelsData), ...Object.keys(status.topic_to_final_progress || {})], excludeKeys)) {
        const levels = Array.isArray(levelsData[key]) ? levelsData[key] : [];
        const score = status.topic?.[key];
        const noRustyScore = status.topic_without_rusty?.[key];
        const examAbility = getExamAbility(status, key);
        if (examAbility !== null || levels.some(rate => rate > 0) || score > 0 || noRustyScore > 0) {
            rows.push({ key, levels, score, noRustyScore, examAbility });
        }
    }
    return rows;
}

export function getObservedSubjects(status) {
    const levels = getLevelsData(status);
    return SUBJECTS.filter(({ topics }) => topics.some(key =>
        (Array.isArray(levels[key]) && levels[key].some(Number.isFinite)) ||
        ['topic', 'topic_without_rusty', 'topic_to_final_progress'].some(field => Number.isFinite(status[field]?.[key])) ||
        RADAR_METRICS.some(([field]) => Number.isFinite(status.topic_to_detailedProgress?.[key]?.[field]))
    ));
}

export function getRadarTopics(status, excludeKeys, receivedAt) {
    const detailed = status.topic_to_detailedProgress || {};
    return TOPIC_ORDER.filter(key => !excludeKeys.has(key) && key !== 'probability').map(key => {
        const keys = key === 'prob' ? ['prob', 'probability'].sort((a, b) =>
            (receivedAt?.[b] || 0) - (receivedAt?.[a] || 0)) : [key];
        const values = RADAR_METRICS.map(([metric]) => {
            const value = keys.map(source => detailed[source]?.[metric]).find(Number.isFinite);
            return value === undefined ? null : Number((value * 100).toFixed(1));
        });
        return { name: TOPIC_NAMES[key], values };
    });
}

export function formatCaptureTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString('sv-SE', { hour12: false });
}

export function mergeAvailable(previous, incoming) {
    if (incoming == null || incoming === '' || (Array.isArray(incoming) && !incoming.length)) return previous;
    if (typeof incoming !== 'object' || Array.isArray(incoming)) return incoming;

    const fields = previous && typeof previous === 'object' ? previous : {};
    return Object.fromEntries([...new Set([...Object.keys(fields), ...Object.keys(incoming)])].flatMap(key => {
        const value = mergeAvailable(Object.hasOwn(fields, key) ? fields[key] : undefined,
            Object.hasOwn(incoming, key) ? incoming[key] : undefined);
        return value === undefined ? [] : [[key, value]];
    }));
}

function progressPeriodStart(timestamp, period) {
    const date = new Date(timestamp);
    date.setHours(0, 0, 0, 0);
    if (period !== 'today') {
        date.setDate(date.getDate() - (date.getDay() + 6) % 7 - (period === 'last_week' ? 7 : 0));
    }
    return date.getTime();
}

export function mergeProgressPeriods(previous, incoming, previousAt, capturedAt) {
    const noProgressFlags = { today: 'did_make_progress_today', last_week: 'did_make_progress_last_week' };
    const periods = {};
    for (const [key] of PROGRESS_PERIODS) {
        const next = incoming?.[key];
        const changes = next?.progress_improvement_info_per_topic;
        const explicitlyEmpty = Array.isArray(next?.sorted_topics) && next.sorted_topics.length === 0 &&
            changes && !Object.keys(changes).length;
        if (explicitlyEmpty || (incoming?.[noProgressFlags[key]] === false &&
            !Object.values(changes || {}).some(topic => PROGRESS_METRICS.some(metric => {
                const delta = getProgressDelta(topic?.[metric]);
                return delta !== null && delta !== 0;
            })))) {
            continue;
        }

        const samePeriod = progressPeriodStart(previousAt, key) === progressPeriodStart(capturedAt, key);
        const merged = mergeAvailable(samePeriod ? previous?.[key] : undefined, next);
        if (merged) periods[key] = merged;
    }
    return periods;
}

export function getProgressAccount(response) {
    return response?.profile?.email || response?.profile?.username;
}

export function getReportTopicName(key) {
    return Object.hasOwn(TOPIC_NAMES, key) ? TOPIC_NAMES[key] : '未命名章节';
}

export const PROGRESS_PERIODS = [['today', '今天'], ['cur_week', '本周'], ['last_week', '上周']];
const PROGRESS_METRICS = ['0', '1', '2', '3', '4', 'Dec25'];
export const PROGRESS_HEADERS = ['章节', '等级 1', '等级 2', '等级 3', '等级 4', '等级 5', EXAM_ABILITY_LABEL];

export function getDailyPractice(mockExam) {
    const result = (correct, wrong) => {
        const total = Number.isFinite(correct) && Number.isFinite(wrong) ? correct + wrong : null;
        const accuracy = total > 0 ? Number((correct / total * 100).toFixed(1)) : null;
        return { correct, wrong, total, accuracy };
    };
    return (mockExam?.correctness_info_per_day || []).map(day => ({
        date: day.date,
        all: result(day.num_correct_all_stages, day.num_wrong_all_stages),
        mock: result(day.num_correct_mock_exam_only, day.num_wrong_mock_exam_only),
        tutor: Number.isFinite(day.num_tutor_all_stages) ? day.num_tutor_all_stages : null
    }));
}

function getProgressDelta(change) {
    const { old_progress: previous, new_progress: current } = change || {};
    return Number.isFinite(previous) && Number.isFinite(current) ? (current - previous) * 100 : null;
}

export function getChapterChanges(period, excludeKeys) {
    const topics = period?.progress_improvement_info_per_topic || {};
    const keys = [...new Set([...(period?.sorted_topics || []), ...orderedTopics(Object.keys(topics), excludeKeys)])];
    return keys.filter(key => !excludeKeys.has(key)).flatMap(key => {
        const deltas = PROGRESS_METRICS.map(metric => {
            const delta = getProgressDelta(topics[key]?.[metric]);
            return delta === null ? null : Number(delta.toFixed(2));
        });
        return deltas.some(value => value !== null) ? [[getReportTopicName(key), ...deltas]] : [];
    });
}

export function formatProgressDelta(value) {
    return value === null ? '—' : `${value > 0 ? '+' : ''}${value.toFixed(2)}`;
}
