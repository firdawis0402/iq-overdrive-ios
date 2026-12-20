(function () {
  "use strict";

  const COLORS = {
    cyan: "#55DDF7", blue: "#638BFF", purple: "#A78BFA", green: "#4DE0A5",
    orange: "#FFB45E", red: "#FF6B80", yellow: "#FFE27A", pink: "#F47DBA",
    lime: "#9BE564"
  };
  const COLOR_POOL = [COLORS.cyan, COLORS.purple, COLORS.orange, COLORS.green];

  const GAMES = [
    { id: "logic_matrix", name: "逻辑矩阵", en: "MATRIX", glyph: "◈", domain: "抽象推理", difficulty: 4, accent: COLORS.cyan,
      short: "观察形状、色彩与点数，推出缺失规律。", minutes: "约 4 分钟",
      intro: "每题给出一个图形矩阵，右下角缺失。找出每一行与每一列中形状、颜色、点数的变化规律，在四个选项中选出唯一匹配项。共 5 题，后两题为 4×4 高阶矩阵。" },
    { id: "number_sequence", name: "数列密码", en: "SEQUENCE", glyph: "∑", domain: "数量推理", difficulty: 4, accent: COLORS.blue,
      short: "识别交错、递推与幂次规律，破解下一项。", minutes: "约 4 分钟",
      intro: "观察数字之间的递推、交错或复合规律，从四个选项中选出问号处应填的数字。共 5 题，难度逐题上升，每题有独立倒计时。" },
    { id: "verbal_logic", name: "语义逻辑", en: "VERBAL", glyph: "文", domain: "语言推理", difficulty: 4, accent: COLORS.purple,
      short: "辨析概念关系、逻辑蕴含与论证漏洞。", minutes: "约 4 分钟",
      intro: "题目涉及类比、必要条件、三段论与论证评价。请按严格的逻辑关系判断，不要依赖生活印象。共 5 题。" },
    { id: "spatial_rotation", name: "心智旋转", en: "SPATIAL", glyph: "⟳", domain: "空间想象", difficulty: 5, accent: COLORS.orange,
      short: "在脑内旋转彩色阵列，排除镜像和伪装。", minutes: "约 3 分钟",
      intro: "观察一个 5×5 彩色阵列，判断它按指定角度顺时针旋转后的结果。镜像、旋转角度错误或只挪动一个色块的图形均为干扰项。共 4 题。" },
    { id: "memory_grid", name: "记忆矩阵", en: "MEMORY", glyph: "▦", domain: "空间工作记忆", difficulty: 5, accent: COLORS.green,
      short: "记住闪光格子的顺序，并原样重现轨迹。", minutes: "约 1 分钟",
      intro: "5×5 方格中的若干格子会依次闪亮。闪完后，请按完全相同的顺序点击这些格子。共 5 关，长度从 4 格递增到 8 格；点错会立即结束本关。" },
    { id: "symbol_math", name: "符号密码", en: "ALGEBRA", glyph: "ƒ", domain: "数理运算", difficulty: 4, accent: COLORS.yellow,
      short: "按新定义运算或方程条件，算出隐藏数值。", minutes: "约 3 分钟",
      intro: "题目会定义新运算或给出符号方程。请算出唯一数值并输入。共 4 题，每题 55–60 秒；正确率占 88 分，速度加成最高 12 分。" },
    { id: "stroop_switch", name: "色词切换", en: "STROOP", glyph: "◐", domain: "注意控制", difficulty: 4, accent: COLORS.pink,
      short: "规则不断翻转：有时读字，有时读颜色。", minutes: "60 秒",
      intro: "屏幕会交替出现两种规则：“读字”要选择词语含义所指的颜色；“读色”要选择文字实际显示的颜色。请在 60 秒内完成 30 次判断。" },
    { id: "deduction_puzzle", name: "真假推理", en: "DEDUCTION", glyph: "∴", domain: "演绎推理", difficulty: 5, accent: "#FF8F6B",
      short: "从真假话、座位与条件中找到唯一答案。", minutes: "约 3 分钟",
      intro: "通过真假条件、反证与分情况检验确定唯一结论。共 4 题，每题 55–70 秒；不要同时接受互相矛盾的前提。" },
    { id: "digit_reverse", name: "倒序数字", en: "DIGIT SPAN", glyph: "⇄", domain: "数字工作记忆", difficulty: 5, accent: "#67E8F9",
      short: "数字只闪现片刻，请把它完整地倒着写出来。", minutes: "约 2 分钟",
      intro: "屏幕会短暂显示一串数字，随后立即隐藏。请把数字按从右到左的倒序输入并提交。每关输入限时 12 秒。" },
    { id: "pathfinder", name: "极限寻路", en: "PATHFINDER", glyph: "⌁", domain: "规划与执行", difficulty: 5, accent: COLORS.lime,
      short: "按编号穿过检查点，以尽可能少的步数抵达终点。", minutes: "约 3 分钟",
      intro: "从 S 出发，依次经过检查点 1→2→3，最后抵达 E。只能上下左右移动，不能进入障碍。点击相邻格延伸路径，可以回头但会增加步数；步数越接近理论最优、用时越短，得分越高。" }
  ];
  const GAME_BY_ID = Object.fromEntries(GAMES.map(g => [g.id, g]));

  const TEST_PLAN = [
    { id: "logic_matrix", weight: 0.17 },
    { id: "number_sequence", weight: 0.14 },
    { id: "verbal_logic", weight: 0.12 },
    { id: "spatial_rotation", weight: 0.14 },
    { id: "memory_grid", weight: 0.10 },
    { id: "symbol_math", weight: 0.10 },
    { id: "stroop_switch", weight: 0.08 },
    { id: "deduction_puzzle", weight: 0.08 },
    { id: "pathfinder", weight: 0.07 }
  ];

  const NUMBER_SEQUENCE = [
    { sequence: "2,  5,  11,  23,  47,  ?", options: ["91", "94", "95", "96"], answer: 2, time: 45,
      explain: "前一项 × 2 + 1 得到后一项，因此 47 × 2 + 1 = 95。" },
    { sequence: "7,  8,  6,  9,  5,  10,  ?", options: ["3", "4", "5", "11"], answer: 1, time: 45,
      explain: "运算交替进行：+1、−2、+3、−4、+5、−6，因此 10 − 6 = 4。" },
    { sequence: "64,  32,  48,  24,  36,  18,  ?", options: ["24", "26", "27", "30"], answer: 2, time: 50,
      explain: "交替 ×1/2 与 ×3/2：18 × 3/2 = 27。" },
    { sequence: "81,  27,  35,  7,  15,  3,  ?", options: ["9", "11", "13", "15"], answer: 1, time: 55,
      explain: "规律为 ÷3、+8、÷5、+8、÷5、+8，因此 3 + 8 = 11。" },
    { sequence: "2,  12,  36,  80,  150,  ?", options: ["220", "240", "252", "270"], answer: 2, time: 60,
      explain: "第 n 项等于 n³ + n²。第 6 项为 6³ + 6² = 216 + 36 = 252。" }
  ];

  const VERBAL = [
    { prompt: "下列哪一项与“光年：距离”的逻辑关系最一致？", context: "类比推理 · 单位与物理量",
      options: ["千克：质量", "小时：速度", "伏特：电流", "摩尔：体积"], answer: 0, time: 40,
      explain: "光年是长度单位，千克是质量单位；两者都是“计量单位：所计量的物理量”。伏特是电压单位，电流的单位是安培。" },
    { prompt: "“只有通过资格考试的律师，才能出庭辩护。林律师今天出庭辩护了。”\n由此可以必然推出：", context: "必要条件 · 逻辑蕴含",
      options: ["林律师通过了资格考试", "所有通过资格考试的律师今天都出庭了", "林律师今天没有输掉案件", "没有通过资格考试的人都不能从事法律工作"], answer: 0, time: 45,
      explain: "“只有 P，才 Q”表示 Q → P。出庭辩护推出已通过资格考试；其余选项都扩大了已知条件。" },
    { prompt: "已知：所有 A 都是 B；有些 B 不是 C。\n若要使“有些 A 不是 C”必然成立，需要补充哪一项？", context: "三段论 · 补充前提",
      options: ["所有 B 都是 A", "所有 C 都是 B", "有些 A 是 C", "没有 A 是 C"], answer: 0, time: 55,
      explain: "若所有 B 都是 A，则“有些 B 不是 C”可直接推出“有些 A 不是 C”。其余选项都不能保证结论成立。" },
    { prompt: "某市实施新交规后交通事故减少，有人据此断言：事故减少是新交规造成的。\n以下哪项如果为真，最能削弱这一断言？", context: "论证评价 · 削弱结论",
      options: ["新交规实施期间，该市多数主干道因施工长期封闭", "部分驾驶员表示支持新交规", "邻近城市没有实施新交规，事故数量保持不变", "该市去年的事故数量高于前年"], answer: 0, time: 55,
      explain: "主干道封闭会直接减少车流量，从而独立导致事故减少，提供了有力的替代解释。" },
    { prompt: "“刻舟求剑”所讽刺的推理错误，与下列哪个成语最接近？", context: "语义辨析 · 成语逻辑",
      options: ["守株待兔", "画龙点睛", "破釜沉舟", "掩耳盗铃"], answer: 0, time: 40,
      explain: "刻舟求剑与守株待兔都讽刺脱离变化的条件、机械沿用旧经验。" }
  ];

  const DEDUCTION = [
    { prompt: "岛上只有骑士（永远说真话）与无赖（永远说假话）两种人。\n\n甲：“我和乙都是无赖。”\n乙：“丙是骑士。”\n丙：“甲是无赖。”\n\n以下哪项一定成立？", context: "骑士与无赖 · 自指命题",
      options: ["乙和丙都是骑士", "只有乙是骑士", "只有丙是骑士", "甲、乙、丙都是无赖"], answer: 0, time: 65,
      explain: "甲若为骑士，则“我是无赖”为真，矛盾，所以甲是无赖。甲的话为假，故乙是骑士。乙说真话，所以丙也是骑士。" },
    { prompt: "金、银、铁三个盒子中恰有一个装有奖品，盒上各写一句话：\n\n金盒：“奖品在金盒里。”\n银盒：“奖品不在金盒里。”\n铁盒：“奖品不在铁盒里。”\n\n已知三句话中恰好只有一句为真。奖品在哪个盒子里？", context: "真假条件 · 分情况检验",
      options: ["金盒", "银盒", "铁盒", "条件不足，无法确定"], answer: 2, time: 70,
      explain: "若奖品在铁盒：金盒的话假，银盒的话真，铁盒的话假，恰好一句为真。因此奖品在铁盒。" },
    { prompt: "甲、乙、丙、丁四人排成一列，已知：\n① 乙、丙、甲三人从左到右依次相邻；\n② 丁不在最右端。\n\n从最左到最右的顺序是？", context: "位置约束 · 排列推理",
      options: ["丁、乙、丙、甲", "乙、丙、甲、丁", "丙、乙、丁、甲", "丁、丙、乙、甲"], answer: 0, time: 55,
      explain: "“乙、丙、甲”作为一个整体只能占第 1–3 位或第 2–4 位。若占第 1–3 位，丁会在最右端，违反条件②，所以丁在最左端。" },
    { prompt: "甲、乙、丙中恰有一人打碎了玻璃。\n\n甲：“是丙打碎的。”\n乙：“不是我打碎的。”\n丙：“甲在说谎。”\n\n已知三人中只有一人说了真话。是谁打碎的？", context: "唯一真话 · 归谬检验",
      options: ["甲", "乙", "丙", "无法确定"], answer: 1, time: 60,
      explain: "假设是乙打碎的：甲的话假；乙说“不是我”为假；丙说“甲在说谎”为真，恰好只有一句真。" }
  ];

  const SYMBOL_MATH = [
    { context: "新定义运算 · 嵌套计算", prompt: "定义 a ⊕ b = a × b − a − b。\n求 (5 ⊕ 4) ⊕ 3 的值。", answer: 19, time: 55,
      explain: "5 ⊕ 4 = 20 − 5 − 4 = 11；11 ⊕ 3 = 33 − 11 − 3 = 19。" },
    { context: "双运算 · 按步骤代入", prompt: "定义 a ★ b = 2a + b，a ◇ b = a + 3b。\n求 (3 ★ 4) ◇ (2 ★ 5) 的值。", answer: 37, time: 60,
      explain: "3 ★ 4 = 10，2 ★ 5 = 9；10 ◇ 9 = 10 + 3 × 9 = 37。" },
    { context: "符号方程 · 整体求解", prompt: "已知 A、B 为正整数，且：\n4A + 3B = 32\n2A + 5B = 30\n求 A + B 的值。", answer: 9, time: 60,
      explain: "由第二式乘 2 得 4A + 10B = 60，减去第一式得 7B = 28，所以 B = 4，再得 A = 5，A + B = 9。" },
    { context: "规律识别 · 二元运算", prompt: "已知：2 △ 3 = 13，3 △ 4 = 25，4 △ 5 = 41。\n按此规律，7 △ 8 的值是多少？", answer: 113, time: 55,
      explain: "规律为 a △ b = a² + b²，所以 7 △ 8 = 49 + 64 = 113。" }
  ];

  function randInt(n) { return Math.floor(Math.random() * n); }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function sample(arr, count) { return shuffle(arr).slice(0, count); }
  function gcd(a, b) { while (b) { [a, b] = [b, a % b]; } return a; }
  function cellKey(c) { return c.shape + "|" + c.color + "|" + c.count; }

  function makeMatrix(n) {
    const shapePool = shuffle(["circle", "triangle", "square", "diamond"]).slice(0, n);
    const colorPool = shuffle(COLOR_POOL.slice()).slice(0, n);
    const coeffs = [];
    for (let c = 1; c < n; c++) if (gcd(c, n) === 1) coeffs.push(c);
    const rules = new Set();
    while (rules.size < 3) rules.add([coeffs[randInt(coeffs.length)], coeffs[randInt(coeffs.length)], randInt(n)].join(","));
    const r = [...rules].map(s => s.split(",").map(Number));
    const cfg = { shape: shapePool, color: colorPool, shapeC: randInt(n), colorA: r[0][0], colorB: r[0][1], colorC: r[0][2],
      countA: r[1][0], countB: r[1][1], countC: r[1][2] };
    const cell = (i, j) => ({
      shape: cfg.shape[(i + j + cfg.shapeC) % n],
      color: cfg.color[(cfg.colorA * i + cfg.colorB * j + cfg.colorC) % n],
      count: (cfg.countA * i + cfg.countB * j + cfg.countC) % n + 1
    });
    const matrix = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => cell(i, j)));
    const correct = matrix[n - 1][n - 1];
    matrix[n - 1][n - 1] = null;
    const candidates = [Object.assign({}, correct)];
    let tries = 0;
    while (candidates.length < 4 && tries++ < 150) {
      const alt = Object.assign({}, correct);
      const mode = randInt(3), delta = randInt(2) ? 1 : n - 1;
      if (mode === 0) alt.shape = cfg.shape[(cfg.shape.indexOf(alt.shape) + delta) % n];
      else if (mode === 1) alt.color = cfg.color[(cfg.color.indexOf(alt.color) + delta) % n];
      else alt.count = (alt.count + delta) % n + 1;
      if (!candidates.some(x => cellKey(x) === cellKey(alt))) candidates.push(alt);
    }
    for (let i = 0; i < n && candidates.length < 4; i++) {
      for (const key of ["shape", "color"]) {
        const alt = Object.assign({}, correct); alt[key] = cfg[key][i];
        if (candidates.length < 4 && !candidates.some(x => cellKey(x) === cellKey(alt))) candidates.push(alt);
      }
    }
    const options = shuffle(candidates);
    return { kind: "matrix", prompt: "观察图形在每一行与每一列中的变化，选择问号处应填入的图形。", matrix, size: n,
      options, answer: options.findIndex(x => cellKey(x) === cellKey(correct)), time: n === 3 ? 50 : 65,
      explain: "每一行、每一列中，外框形状、颜色和内部点数都各自不重复；同时满足三项属性的组合只有正确答案。" };
  }

  function rotCW(pattern, n) { return pattern.map(([r, c, col]) => [c, n - 1 - r, col]); }
  function rotK(pattern, n, k) { let p = pattern.map(x => x.slice()); for (let i = 0; i < k % 4; i++) p = rotCW(p, n); return p; }
  function mirror(pattern, n) { return pattern.map(([r, c, col]) => [r, n - 1 - c, col]); }
  function patternKey(p) { return p.map(x => x.join(",")).sort().join(";"); }
  function mutate(pattern, n) {
    const occupied = new Set(pattern.map(x => x[0] + "," + x[1]));
    const idx = randInt(pattern.length), old = pattern[idx];
    const empty = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!occupied.has(r + "," + c)) empty.push([r, c]);
    const pos = empty[randInt(empty.length)];
    const out = pattern.map(x => x.slice()); out[idx] = [pos[0], pos[1], old[2]]; return out;
  }
  function makeRotation() {
    const n = 5; let pattern;
    while (true) {
      const coords = sample(Array.from({ length: 25 }, (_, i) => [Math.floor(i / 5), i % 5]), 6);
      pattern = coords.map((p, i) => [p[0], p[1], i < 4 ? 0 : 1]);
      const variants = new Set([0, 1, 2, 3].map(k => patternKey(rotK(pattern, n, k))));
      const mirrors = new Set([0, 1, 2, 3].map(k => patternKey(mirror(rotK(pattern, n, k), n))));
      if (variants.size === 4 && ![...variants].some(x => mirrors.has(x))) break;
    }
    const k = [1, 2, 3][randInt(3)];
    const correct = rotK(pattern, n, k);
    const candidates = [correct], seen = new Set([patternKey(correct)]);
    const pool = shuffle([mirror(correct, n), rotK(pattern, n, k + (randInt(2) ? 1 : 3)), mutate(correct, n), mutate(correct, n)]);
    for (const item of pool) if (candidates.length < 4 && !seen.has(patternKey(item))) { candidates.push(item); seen.add(patternKey(item)); }
    while (candidates.length < 4) { const item = mutate(correct, n); if (!seen.has(patternKey(item))) { candidates.push(item); seen.add(patternKey(item)); } }
    const options = shuffle(candidates);
    return { kind: "rotation", prompt: "将左侧阵列顺时针旋转 " + (k * 90) + "°，应得到哪一个阵列？", pattern, size: n, options,
      answer: options.findIndex(x => patternKey(x) === patternKey(correct)), time: k === 2 ? 55 : 60,
      explain: "顺时针旋转 " + (k * 90) + "°：每个坐标 (行, 列) 变为 (列, 4 − 行)。镜像或只移动单个色块的选项都是干扰项。" };
  }
  function buildMatrixQuestions() { return [3, 3, 3, 4, 4].map(makeMatrix); }
  function buildRotationQuestions() { return [0, 1, 2, 3].map(makeRotation); }

  function pathBFS(start, end, cps, obstacles, size) {
    const obs = new Set([...obstacles].map(p => p[0] + "," + p[1]));
    const q = [[start[0], start[1], 0, 0]], seen = new Set([start[0] + "," + start[1] + ",0"]);
    while (q.length) {
      const [r, c, k, d] = q.shift();
      if (r === end[0] && c === end[1] && k === cps.length) return d;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= size || nc >= size || obs.has(nr + "," + nc)) continue;
        let nk = k;
        if (k < cps.length && nr === cps[k][0] && nc === cps[k][1]) nk++;
        else if (cps.slice(k).some(p => p[0] === nr && p[1] === nc)) continue;
        if (nr === end[0] && nc === end[1] && nk < cps.length) continue;
        const key = nr + "," + nc + "," + nk;
        if (!seen.has(key)) { seen.add(key); q.push([nr, nc, nk, d + 1]); }
      }
    }
    return null;
  }
  function makePathMap(size) {
    const coords = Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size]);
    const low = size === 6 ? 16 : 23, high = size === 6 ? 26 : 36, obsN = size === 6 ? 9 : 13;
    for (let attempt = 0; attempt < 4000; attempt++) {
      const sp = sample(coords, 5), start = sp[0], end = sp[1], cps = sp.slice(2);
      if (Math.abs(start[0] - end[0]) + Math.abs(start[1] - end[1]) < size) continue;
      const rest = coords.filter(p => !sp.some(s => s[0] === p[0] && s[1] === p[1]));
      const obstacles = sample(rest, obsN);
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [start[0] + a, start[1] + b]).filter(p => p[0] >= 0 && p[1] >= 0 && p[0] < size && p[1] < size);
      if (nb.every(p => obstacles.some(o => o[0] === p[0] && o[1] === p[1]))) continue;
      const opt = pathBFS(start, end, cps, obstacles, size);
      if (opt !== null && opt >= low && opt <= high) return { size, start, end, cps, obstacles, optimal: opt };
    }
    // Guaranteed connected fallback.
    const start = [0, 0], end = [size - 1, size - 1], cps = [[0, size - 1], [size - 1, 0], [Math.floor(size / 2), Math.floor(size / 2)]];
    const obstacles = sample(coords.filter(p => ![...cps, start, end].some(s => s[0] === p[0] && s[1] === p[1])), 5);
    return { size, start, end, cps, obstacles, optimal: pathBFS(start, end, cps, obstacles, size) || 4 * size };
  }
  function buildPathMaps(mode) { return (mode === "test" ? [6, 7] : [6, 6, 7]).map(makePathMap); }

  function scoreRank(score) {
    if (score >= 90) return ["超凡", COLORS.yellow];
    if (score >= 78) return ["卓越", COLORS.cyan];
    if (score >= 64) return ["优秀", COLORS.green];
    if (score >= 48) return ["进阶", COLORS.purple];
    if (score >= 30) return ["成长", COLORS.orange];
    return ["新星", "#91A5C8"];
  }
  function estimateIQ(weighted) { return Math.round(67 + 73 * Math.pow(Math.max(0, Math.min(100, weighted)) / 100, 1.18)); }
  function iqProfile(iq) {
    if (iq >= 132) return { title: "极限智者", accent: COLORS.yellow, summary: "你在多个认知维度上都展现了罕见的速度与准确度。面对陌生规则时，你能迅速抽取结构、抑制干扰并保持精确。" };
    if (iq >= 120) return { title: "高阶解题者", accent: COLORS.cyan, summary: "你擅长处理多层规则与抽象关系，在压力下仍能保持稳定。复杂问题往往能激发你的最佳表现。" };
    if (iq >= 108) return { title: "敏锐思考者", accent: COLORS.green, summary: "你的推理与工作记忆表现扎实，能够识破多数干扰并找到有效路径。继续训练薄弱维度，成绩仍有上升空间。" };
    if (iq >= 92) return { title: "稳定探索者", accent: COLORS.purple, summary: "你具备良好的基础认知能力。高难度题目的信息负荷更高，放慢节奏并分步验证会更有效。" };
    if (iq >= 78) return { title: "潜力进阶者", accent: COLORS.orange, summary: "这套极限题对你形成了明显挑战。建议从单项训练开始逐项练习，再回来观察变化。" };
    return { title: "认知新星", accent: "#91A5C8", summary: "先熟悉规则、记录训练成绩，再挑战完整测评。持续训练比一次成绩更有意义。" };
  }

  window.IQData = {
    COLORS, GAMES, GAME_BY_ID, TEST_PLAN, NUMBER_SEQUENCE, VERBAL, DEDUCTION, SYMBOL_MATH,
    randInt, shuffle, sample, cellKey, makeMatrix, makeRotation, buildMatrixQuestions, buildRotationQuestions,
    makePathMap, buildPathMaps, pathBFS, scoreRank, estimateIQ, iqProfile
  };
})();
