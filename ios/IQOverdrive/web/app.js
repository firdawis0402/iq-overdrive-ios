(function () {
  "use strict";

  const D = window.IQData;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const screen = $("#screen");
  const gameRoot = $("#gameRoot");
  const tabbar = $("#tabbar");
  const toastEl = $("#toast");
  const STORE_KEY = "iqOverdriveMobileV1";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pad = (n, len = 2) => String(n).padStart(len, "0");

  function loadProfile() {
    const empty = { version: 1, games: {}, tests: [], total_questions: 0 };
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (!raw || typeof raw !== "object") return empty;
      return Object.assign(empty, raw, { games: raw.games || {}, tests: Array.isArray(raw.tests) ? raw.tests : [] });
    } catch (_) { return empty; }
  }
  let profile = loadProfile();
  function saveProfile() { try { localStorage.setItem(STORE_KEY, JSON.stringify(profile)); } catch (_) {} }
  function totals() {
    const gs = Object.values(profile.games || {}), tests = profile.tests || [];
    return {
      played: gs.reduce((s, g) => s + (g.plays || 0), 0),
      tests: tests.length,
      best_iq: tests.reduce((m, t) => Math.max(m, t.iq || 0), 0),
      avg_game: Math.round(gs.reduce((s, g) => s + (g.best_score || 0), 0) / Math.max(1, gs.length)),
      questions: profile.total_questions || 0,
      trained_games: gs.length
    };
  }
  function recordGame(id, result) {
    const e = profile.games[id] || (profile.games[id] = { plays: 0, best_score: 0, best_accuracy: 0, best_rank: "", last_played: "" });
    e.plays++;
    e.last_played = new Date().toLocaleString("zh-CN", { hour12: false });
    const oldBest = Number(e.best_score || 0);
    const isBest = result.score > oldBest + 1e-9;
    if (isBest) { e.best_score = Math.round(result.score * 10) / 10; e.best_rank = result.rank; }
    if (result.accuracy > Number(e.best_accuracy || 0)) e.best_accuracy = Math.round(result.accuracy * 10) / 10;
    profile.total_questions = (profile.total_questions || 0) + (result.questions || 0);
    result.new_best = isBest && result.score > 0;
    saveProfile();
    return result.new_best;
  }
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.remove("show"), 1700);
  }
  function formatDuration(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m ? m + " 分 " + pad(s) + " 秒" : s + " 秒";
  }
  function dateText() {
    const d = new Date();
    return d.getFullYear() + " 年 " + pad(d.getMonth() + 1) + " 月 " + pad(d.getDate()) + " 日";
  }

  // -----------------------------------------------------------------------
  // Root pages
  // -----------------------------------------------------------------------

  function gameCardHTML(g, best, feature = false) {
    const e = best || null;
    const bestText = e && e.plays ? "最佳 " + Math.round(e.best_score) : "未挑战";
    return '<div class="game-card ' + (feature ? "feature-card" : "") + '" data-open-game="' + g.id + '" style="--accent:' + g.accent + '">' +
      '<div class="glyph-box">' + g.glyph + '</div>' +
      '<div class="game-info"><div class="game-title-row"><b>' + g.name + '</b><span class="domain">' + g.domain + '</span><span class="best">' + bestText + '</span></div>' +
      '<p>' + g.short + '</p><div class="game-foot"><span>' + g.minutes + '</span><span class="dots">' + "●".repeat(g.difficulty) + "○".repeat(5 - g.difficulty) + '</span><span class="go">开始挑战 →</span></div></div></div>';
  }

  function renderHome() {
    currentView = "home";
    closeGameSilent();
    const t = totals();
    const featured = ["logic_matrix", "spatial_rotation", "memory_grid", "pathfinder"];
    screen.innerHTML = '<section class="root-view">' +
      '<div class="page-head"><div><h1>认知总览</h1><p>用高难度挑战，校准你的推理、记忆与注意力。</p></div><span class="pill green">● 离线</span></div>' +
      '<div class="hero"><div class="eyebrow">COGNITIVE GAUNTLET · 极限认知测评</div><h2>把思维推到极限，看看你能走多远。</h2><p>9 项高难任务 · 约 15 分钟 · 生成多维认知报告</p>' +
      '<div class="hero-actions"><button class="btn primary" data-action="start-test">开始极限测评 →</button><button class="btn secondary" data-view="training">自由训练</button></div></div>' +
      '<div class="stats-grid">' +
      '<div class="stat-card" style="--accent:var(--cyan)"><b>' + t.trained_games + '/10</b><span>已训练项目</span></div>' +
      '<div class="stat-card" style="--accent:var(--green)"><b>' + t.played + '</b><span>训练次数</span></div>' +
      '<div class="stat-card" style="--accent:var(--yellow)"><b>' + (t.best_iq || "--") + '</b><span>最高 IQ 估值</span></div>' +
      '<div class="stat-card" style="--accent:var(--purple)"><b>' + t.questions + '</b><span>累计题次</span></div></div>' +
      '<div class="section-head"><h2>高难训练</h2><button class="link-btn" data-view="training">全部 10 项 →</button></div>' +
      '<div class="game-list">' + featured.map(id => gameCardHTML(D.GAME_BY_ID[id], profile.games[id], true)).join("") + '</div>' +
      '<div class="note-card"><b>这台设备上的成绩</b><p>成绩只保存在当前设备的浏览器或应用本地存储中。无需登录，也不会上传网络。</p></div>' +
      '</section>';
    bindRootEvents();
    updateTabbar("home");
    screen.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function renderTestIntro() {
    currentView = "test_intro";
    closeGameSilent();
    testSession = null;
    const best = (profile.tests || []).reduce((m, t) => Math.max(m, t.iq || 0), 0);
    screen.innerHTML = '<section class="root-view">' +
      '<div class="page-head"><div><h1>极限认知测评</h1><p>一次完成 9 项任务，生成完整能力画像。</p></div><span class="pill">约 15 分钟</span></div>' +
      '<div class="test-banner"><div class="eyebrow">ULTIMATE ASSESSMENT</div><h2>9 项高难任务 · 一次连续完成</h2><p>建议预留 15 分钟，保持专注。每项均限时计分；中途退出不会保存本次测评进度。</p>' +
      '<div class="row"><span class="pill">' + (best ? "历史最佳 IQ " + best : "尚未完成测评") + '</span><button class="btn primary" data-action="start-test">开始测评 →</button></div></div>' +
      '<div class="section-head"><h2>测评维度</h2><span>权重合计 100%</span></div>' +
      '<div class="dim-grid">' + D.TEST_PLAN.map((p, i) => { const g = D.GAME_BY_ID[p.id]; return '<div class="dim-card" style="--accent:' + g.accent + '"><div class="top"><span class="num">' + pad(i + 1) + ' / ' + g.glyph + '</span><span class="weight">' + Math.round(p.weight * 100) + '%</span></div><b>' + g.name + '</b><small>' + g.domain + ' · ' + g.minutes + '</small></div>'; }).join("") + '</div>' +
      '<div class="note-card"><b>计分与估值区间</b><p>综合分按固定权重合成，并映射为 67–140 的 IQ 估值：120+ 高阶解题者 / 极限智者；108–119 敏锐思考者；92–107 稳定探索者；低于 92 为潜力进阶或认知新星。</p><p>本测评用于认知挑战与娱乐，不构成临床或医学智力评估。</p></div>' +
      '<button class="btn primary block" style="margin-top:12px" data-action="start-test">开始极限测评 →</button>' +
      '</section>';
    bindRootEvents();
    updateTabbar("test_intro");
    window.scrollTo(0, 0);
  }

  function renderTraining() {
    currentView = "training";
    closeGameSilent();
    screen.innerHTML = '<section class="root-view"><div class="page-head"><div><h1>高难训练场</h1><p>10 个独立项目，随时开练。自动记录最佳成绩。</p></div><span class="pill">10 项</span></div>' +
      '<div class="game-list">' + D.GAMES.map(g => gameCardHTML(g, profile.games[g.id])).join("") + '</div>' +
      '<div class="note-card"><b>训练提示</b><p>训练模式会给出逐题解析和即时反馈；极限测评模式关闭解析，并按固定权重计算综合估值。</p></div></section>';
    bindRootEvents();
    updateTabbar("training");
    window.scrollTo(0, 0);
  }

  function renderProfile() {
    currentView = "profile";
    closeGameSilent();
    const t = totals();
    const tests = (profile.tests || []).slice(-8).reverse();
    let testsHtml;
    if (!tests.length) {
      testsHtml = '<div class="empty"><span class="big">◎</span><b>还没有完整的测评记录</b><p>完成一次 9 项极限测评后，报告会保存在这里。</p><button class="btn primary small" data-action="start-test">开始第一次测评 →</button></div>';
    } else {
      testsHtml = tests.map((rec, i) => '<div class="profile-row" data-report="' + ((profile.tests.length - 1) - i) + '" style="--accent:' + (rec.accent || "#55DDF7") + '"><div class="iq-mini">' + rec.iq + '<small>IQ 估值</small></div><div class="info"><b>' + esc(rec.title) + '</b><span>' + esc(rec.date) + ' · 综合 ' + Number(rec.weighted).toFixed(1) + ' · 用时 ' + formatDuration(rec.duration) + '</span></div><span class="chev">查看 →</span></div>').join("");
    }
    const bestHtml = D.GAMES.map(g => {
      const e = profile.games[g.id];
      const sc = e && e.plays ? Number(e.best_score) : 0;
      return '<div class="best-row" style="--accent:' + g.accent + '"><span class="bg">' + g.glyph + '</span><span class="name">' + g.name + '</span><span class="bar-track"><i class="bar-fill" style="width:' + clamp(sc, 2, 100) + '%"></i></span><span class="score">' + (e && e.plays ? Math.round(sc) : "—") + '</span></div>';
    }).join("");
    screen.innerHTML = '<section class="root-view"><div class="page-head"><div><h1>成绩档案</h1><p>记录保存在当前设备，不会上传网络。</p></div><button class="btn danger small" data-action="reset-profile">清空档案</button></div>' +
      '<div class="stats-grid" style="grid-template-columns:repeat(2,1fr)">' +
      '<div class="stat-card" style="--accent:var(--purple)"><b>' + t.tests + '</b><span>综合测评次数</span></div>' +
      '<div class="stat-card" style="--accent:var(--yellow)"><b>' + (t.best_iq || "--") + '</b><span>最高智商估值</span></div>' +
      '<div class="stat-card" style="--accent:var(--green)"><b>' + t.played + '</b><span>累计训练次数</span></div>' +
      '<div class="stat-card" style="--accent:var(--cyan)"><b>' + t.avg_game + ' 分</b><span>单项平均最佳</span></div></div>' +
      '<div class="section-head"><h2>综合测评记录</h2><span>最近 ' + tests.length + ' 次</span></div>' + testsHtml +
      '<div class="section-head"><h2>单项最佳</h2><span>含训练与测评</span></div>' +
      '<div class="report-card" style="padding-top:8px;padding-bottom:8px">' + bestHtml + '</div></section>';
    bindRootEvents();
    updateTabbar("profile");
    window.scrollTo(0, 0);
  }

  function renderReport(rec, fresh) {
    currentView = "report";
    closeGameSilent();
    const accent = rec.accent || "#55DDF7";
    const p = clamp((rec.iq - 60) / 85 * 100, 2, 100);
    const strongest = rec.domains.reduce((a, b) => b.score > a.score ? b : a, rec.domains[0]);
    const weakest = rec.domains.reduce((a, b) => b.score < a.score ? b : a, rec.domains[0]);
    const passed = rec.domains.filter(d => d.score >= 60).length;
    screen.innerHTML = '<section class="root-view">' +
      '<div class="page-head"><div><h1>极限测评报告' + (fresh ? " · 已完成" : "") + '</h1><p>' + esc(rec.date) + ' · 用时 ' + formatDuration(rec.duration) + ' · 9 项完整测评</p></div><button class="btn ghost small" data-view="home">总览</button></div>' +
      '<div class="report-hero" style="--accent:' + accent + '"><div class="report-hero-top"><div class="report-ring" style="--p:' + p + '"><div class="val">' + rec.iq + '<small>估算智商指数</small></div></div><div class="report-title"><div class="eyebrow">ASSESSMENT RESULT</div><h2>' + esc(rec.title) + '</h2><b>综合表现 ' + Number(rec.weighted).toFixed(1) + ' / 100</b></div></div><p>' + esc(rec.summary) + '</p>' +
      '<div class="chip-row"><span class="chip">优势维度<b>' + esc(strongest.name) + '</b></span><span class="chip">待突破<b>' + esc(weakest.name) + '</b></span><span class="chip">60+ 项目<b>' + passed + ' / 9</b></span></div></div>' +
      '<div class="report-card" style="--accent:var(--cyan)"><h3>认知维度分解</h3><small>得分由正确率、完成度与速度共同构成</small>' +
      rec.domains.map(d => { const g = D.GAME_BY_ID[d.id]; return '<div class="domain-row" style="--accent:' + g.accent + '"><span class="ico">' + g.glyph + '</span><span class="name">' + g.name + '</span><span class="track"><i class="fill" style="width:' + clamp(d.score, 1, 100) + '%"></i></span><span class="score">' + Number(d.score).toFixed(1) + '</span><span class="rk">' + esc(d.rank) + '</span></div>'; }).join("") + '</div>' +
      '<div class="report-card" style="--accent:' + accent + '"><h3>报告说明</h3>' +
      '<div class="explain-item"><b>计分方式</b><p>各项原始分按权重合成，再映射为 67–140 的估值。不同认知维度权重不同。</p></div>' +
      '<div class="explain-item"><b>如何解读</b><p>单次成绩受状态与专注度影响；建议结合多次测评和单项记录观察变化。</p></div>' +
      '<div class="explain-item"><b>训练建议</b><p>优先回到「' + esc(weakest.name) + '」专项练习，稳定后再挑战完整测评。</p></div>' +
      '<p class="disclaimer">本结果仅供认知挑战与娱乐参考，不构成临床或医学诊断。</p></div>' +
      '<div class="report-actions"><button class="btn primary" data-action="start-test">再测一次 →</button><button class="btn secondary" data-view="home">返回总览</button></div></section>';
    bindRootEvents();
    updateTabbar("test_intro");
    window.scrollTo(0, 0);
  }

  // -----------------------------------------------------------------------
  // Coco AI assistant (user-supplied OpenAI-compatible API)
  // -----------------------------------------------------------------------

  const COCO_CONFIG_KEY = "iqOverdriveCocoConfigV1";
  const COCO_MESSAGES_KEY = "iqOverdriveCocoMessagesV1";
  const COCO_WEB_KEY = "iqOverdriveCocoWebKeyV1";
  const COCO_SYSTEM_PROMPT = "你是 Coco，智域 IQ（IQ Overdrive）中的中文脑力训练助手。你友好、严谨、善于鼓励，主要帮助用户理解逻辑推理、记忆、注意力、空间想象和规划类训练题，制定合理的训练计划，并基于用户主动提供的成绩进行复盘。回答要清晰、分步骤、不过度冗长。IQ 估值仅供益智和娱乐参考，不作医学、临床、心理或就业诊断。不要编造你看不到的题目或数据；遇到色情、仇恨、暴力、违法或医疗诊断请求时礼貌拒绝并引导到安全话题。";
  let cocoState = null;
  let cocoBridgeSeq = 0;
  const cocoBridgePending = new Map();

  function cocoNativeAvailable() {
    return !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.coco);
  }

  function initCocoBridge() {
    window.CocoNativeResult = function (response) {
      if (!response || !response.id) return;
      const pending = cocoBridgePending.get(response.id);
      if (!pending) return;
      cocoBridgePending.delete(response.id);
      if (response.ok) pending.resolve(response.data || {});
      else pending.reject(new Error(response.error || "原生 API 调用失败"));
    };
  }

  function cocoNative(action, payload) {
    return new Promise((resolve, reject) => {
      const handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.coco;
      if (!handler) { reject(new Error("当前环境没有 Coco 原生桥接")); return; }
      const id = "coco-" + (++cocoBridgeSeq) + "-" + Date.now();
      cocoBridgePending.set(id, { resolve, reject });
      const timer = setTimeout(() => {
        if (cocoBridgePending.has(id)) { cocoBridgePending.delete(id); reject(new Error("请求超时，请检查网络后重试")); }
      }, 95000);
      const finish = p => p.finally(() => clearTimeout(timer));
      const pending = cocoBridgePending.get(id);
      cocoBridgePending.set(id, { resolve: v => finish(Promise.resolve(v)).then(resolve), reject: e => { clearTimeout(timer); reject(e); } });
      try { handler.postMessage({ id: id, action: action, payload: payload || {} }); }
      catch (err) { clearTimeout(timer); cocoBridgePending.delete(id); reject(err); }
    });
  }

  function loadCocoState() {
    if (cocoState) return cocoState;
    let cfg = {}, msgs = [];
    try { cfg = JSON.parse(localStorage.getItem(COCO_CONFIG_KEY) || "{}") || {}; } catch (_) {}
    try { msgs = JSON.parse(localStorage.getItem(COCO_MESSAGES_KEY) || "[]"); } catch (_) {}
    const native = cocoNativeAvailable();
    const webKey = native ? "" : (localStorage.getItem(COCO_WEB_KEY) || "");
    cocoState = {
      native: native, baseUrl: cfg.baseUrl || "https://api.openai.com/v1", model: cfg.model || "gpt-4o-mini",
      webKey: webKey, hasKey: !!webKey, messages: Array.isArray(msgs) ? msgs.filter(m => m && ["user", "assistant", "error"].includes(m.role)).slice(-40) : [],
      loading: false, settingsOpen: null, keyChecked: !native, keyChecking: false, settingsAutoOpened: false
    };
    if (cocoState.settingsOpen === null) {
      cocoState.settingsOpen = !(cocoState.baseUrl && cocoState.model && cocoState.hasKey);
      cocoState.settingsAutoOpened = cocoState.settingsOpen;
    }
    return cocoState;
  }

  function cocoPersist() {
    const c = cocoState;
    if (!c) return;
    try {
      localStorage.setItem(COCO_CONFIG_KEY, JSON.stringify({ baseUrl: c.baseUrl || "", model: c.model || "" }));
      localStorage.setItem(COCO_MESSAGES_KEY, JSON.stringify(c.messages.filter(m => m.role !== "welcome").slice(-40)));
      if (!c.native) {
        if (c.webKey) localStorage.setItem(COCO_WEB_KEY, c.webKey);
        else localStorage.removeItem(COCO_WEB_KEY);
      }
    } catch (_) {}
  }

  function cocoNormalizeBase(raw) {
    let value = String(raw || "").trim().replace(/\/+$/, "");
    if (!value) throw new Error("请填写 API Base URL");
    let url;
    try { url = new URL(value); } catch (_) { throw new Error("API Base URL 格式不正确"); }
    if (cocoState.native && url.protocol !== "https:") throw new Error("iPhone 版仅支持 HTTPS API 地址");
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("API 地址只支持 HTTPS");
    return value;
  }

  async function cocoSaveKey(key) {
    key = String(key || "").trim();
    if (!key) return;
    if (cocoState.native) await cocoNative("saveKey", { apiKey: key });
    else cocoState.webKey = key;
    cocoState.hasKey = true;
  }

  async function cocoClearKey() {
    if (cocoState.native) await cocoNative("clearKey", {});
    cocoState.webKey = "";
    cocoState.hasKey = false;
    try { localStorage.removeItem(COCO_WEB_KEY); } catch (_) {}
  }

  async function cocoSaveConfig(baseUrl, model, apiKey) {
    const c = loadCocoState();
    const normalized = cocoNormalizeBase(baseUrl);
    model = String(model || "").trim();
    if (!model) throw new Error("请填写模型名称，例如 gpt-4o-mini 或 deepseek-chat");
    apiKey = String(apiKey || "").trim();
    if (!apiKey && !c.hasKey) throw new Error("请填写 API Key，或导入包含 api_key 的 JSON 配置");
    if (apiKey) await cocoSaveKey(apiKey);
    c.baseUrl = normalized; c.model = model; c.settingsOpen = false; c.settingsAutoOpened = false;
    cocoPersist();
    toast("Coco API 配置已保存到本机");
  }

  async function cocoImportConfigFile(event) {
    try {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (file.size > 128 * 1024) throw new Error("配置文件过大（最大 128 KB）");
      const text = await file.text();
      let data;
      try { data = JSON.parse(text); } catch (_) { throw new Error("不是有效的 JSON 配置文件"); }
      const baseUrl = data.base_url || data.baseUrl || data.endpoint || "";
      const model = data.model || data.model_name || "";
      const apiKey = data.api_key || data.apiKey || data.key || "";
      await cocoSaveConfig(baseUrl, model, apiKey);
      renderCoco();
    } catch (err) {
      toast(err.message || "配置导入失败");
    }
  }

  function cocoHttpMessage(status, serverMessage) {
    const extra = serverMessage ? "：" + String(serverMessage).slice(0, 220) : "";
    if (status === 400) return "请求参数不被 API 接受，请检查模型名称和 Base URL" + extra;
    if (status === 401 || status === 403) return "API Key 无效、已过期或没有访问该模型的权限";
    if (status === 404) return "API 地址或模型不存在，请检查 Base URL 与模型名称" + extra;
    if (status === 429) return "API 请求过于频繁或额度不足，请稍后重试并检查账户余额";
    if (status >= 500) return "AI 服务暂时不可用（HTTP " + status + "），请稍后重试";
    return "API 请求失败（HTTP " + status + "）" + extra;
  }

  async function cocoWebFetch(baseUrl, model, messages) {
    const key = cocoState.webKey || localStorage.getItem(COCO_WEB_KEY) || "";
    if (!key) throw new Error("尚未保存 API Key");
    const endpoint = /\/chat\/completions$/i.test(baseUrl) ? baseUrl : baseUrl + "/chat/completions";
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
        body: JSON.stringify({ model: model, messages: messages, temperature: 0.7, stream: false })
      });
    } catch (_) {
      throw new Error("无法连接 API。网页版可能被服务商的跨域策略拦截；iPhone 原生版会使用 Keychain 与原生网络通道");
    }
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (_) {
      if (!response.ok) throw new Error("API 请求失败（HTTP " + response.status + "）");
      throw new Error("API 返回了无法解析的内容");
    }
    if (!response.ok) throw new Error(cocoHttpMessage(response.status, data.error && data.error.message));
    const content = extractCocoContent(data);
    if (!content) throw new Error("API 返回成功，但没有包含可显示的回复内容");
    return { content: content, usage: data.usage || {} };
  }

  function extractCocoContent(data) {
    const choice = data && data.choices && data.choices[0];
    const content = choice && choice.message && choice.message.content;
    if (typeof content === "string") return content.trim();
    if (Array.isArray(content)) return content.map(x => typeof x === "string" ? x : (x && x.text) || "").join("").trim();
    return "";
  }

  function cocoMessagesHtml() {
    const c = loadCocoState();
    let html = c.messages.map(m => {
      const who = m.role === "user" ? "我" : "Coco";
      const cls = m.role === "user" ? "user" : m.role === "error" ? "error" : "assistant";
      const avatar = m.role === "user" ? "我" : "C";
      const tokens = m.role === "assistant" && m.usage && m.usage.total_tokens ? " · " + m.usage.total_tokens + " tokens" : "";
      return '<div class="coco-msg ' + cls + '"><div class="mini-avatar">' + avatar + '</div><div class="bubble-wrap"><span class="sender">' + who + tokens + '</span><div class="coco-bubble">' + esc(m.content) + '</div></div></div>';
    }).join("");
    if (c.loading) {
      html += '<div class="coco-msg assistant"><div class="mini-avatar">C</div><div class="bubble-wrap"><span class="sender">Coco</span><div class="coco-bubble"><span class="coco-typing"><i></i><i></i><i></i></span></div></div></div>';
    }
    return html;
  }

  function cocoRenderMessages() {
    const chat = $("#cocoChat");
    if (!chat) return;
    chat.innerHTML = cocoMessagesHtml();
    requestAnimationFrame(() => { chat.scrollTop = chat.scrollHeight; });
  }

  function renderCoco() {
    currentView = "coco";
    closeGameSilent();
    const c = loadCocoState();
    if (!c.messages.length) {
      c.messages.push({ role: "welcome", content: "你好，我是 Coco，你的脑力训练助手。你可以让我制定训练计划、讲解题型思路，或帮你复盘一次测评。请先导入自己的 OpenAI 兼容 API 配置，然后再开始聊天。", role: "assistant", welcome: true });
      cocoPersist();
    }
    if (c.native && !c.keyChecked && !c.keyChecking) {
      c.keyChecking = true;
      cocoNative("hasKey", {}).then(res => {
        c.keyChecked = true; c.keyChecking = false; c.hasKey = !!res.hasKey;
        if (c.hasKey && c.settingsAutoOpened) { c.settingsOpen = false; c.settingsAutoOpened = false; }
        if (currentView === "coco") renderCoco();
      }).catch(() => { c.keyChecked = true; c.keyChecking = false; c.hasKey = false; });
    }
    const keyHint = c.hasKey ? (c.native ? "已保存在 iPhone Keychain，留空表示不修改" : "已保存在本机浏览器，留空表示不修改") : "请输入 API Key（sk-...）";
    const settingsHtml = c.settingsOpen ? (
      '<div class="coco-settings" id="cocoSettings">' +
      '<h3>导入 API 配置</h3><p>支持 OpenAI Chat Completions 兼容接口。API Key 只保存在本机，不会发送到开发者服务器。</p>' +
      '<div class="coco-field"><label for="cocoBaseUrl">Base URL</label><input id="cocoBaseUrl" type="url" autocomplete="off" autocapitalize="none" spellcheck="false" value="' + esc(c.baseUrl) + '" placeholder="https://api.openai.com/v1"></div>' +
      '<div class="coco-field-row"><div class="coco-field"><label for="cocoModel">模型名称</label><input id="cocoModel" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" value="' + esc(c.model) + '" placeholder="gpt-4o-mini"></div>' +
      '<div class="coco-field"><label for="cocoApiKey">API Key</label><input id="cocoApiKey" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="' + keyHint + '"></div></div>' +
      '<div class="coco-config-actions"><button class="btn primary small" id="cocoSaveConfig">保存配置</button><button class="btn secondary small" id="cocoImportBtn">导入 JSON</button><button class="btn ghost small" id="cocoClearKey">清除密钥</button></div>' +
      '<input class="coco-import" id="cocoImportFile" type="file" accept=".json,application/json">' +
      '<p class="coco-config-help">JSON 格式：<code>{"base_url":"https://api.openai.com/v1","model":"gpt-4o-mini","api_key":"sk-..."}</code>。也可使用 DeepSeek、OpenRouter、通义千问兼容模式等相同格式的服务。仅支持 HTTPS。</p></div>'
    ) : "";
    screen.innerHTML = '<section class="root-view coco-view" style="--accent:var(--cyan)">' +
      '<div class="coco-head"><div class="coco-avatar">C</div><div class="coco-title"><h1>Coco<span class="coco-status ' + (c.hasKey ? "ready" : "") + '">' + (c.hasKey ? "● 已配置" : "● 待配置") + '</span></h1><p>你的 AI 脑力训练助手 · 自己导入 API</p></div><button class="coco-settings-btn" id="cocoSettingsBtn">API 设置</button></div>' +
      settingsHtml +
      '<div class="coco-chat" id="cocoChat" aria-live="polite"></div>' +
      '<div class="coco-suggestions"><button class="coco-chip" data-coco-prompt="plan">7 天训练计划</button><button class="coco-chip" data-coco-prompt="review">复盘最近成绩</button><button class="coco-chip" data-coco-prompt="hint">逻辑矩阵技巧</button></div>' +
      '<div class="coco-composer"><textarea id="cocoInput" rows="1" maxlength="4000" placeholder="问问 Coco，例如：帮我解释这道题的思路…"></textarea><button class="coco-send" id="cocoSend" aria-label="发送">➤</button></div>' +
      '<div class="coco-disclaimer">Coco 的回答由你配置的第三方 AI 服务生成，可能不准确；请勿发送密码、证件等敏感信息。</div></section>';
    updateTabbar("coco");
    cocoRenderMessages();
    window.scrollTo(0, 0);

    $("#cocoSettingsBtn").addEventListener("click", () => { c.settingsOpen = !c.settingsOpen; c.settingsAutoOpened = false; renderCoco(); });
    const saveBtn = $("#cocoSaveConfig");
    if (saveBtn) {
      saveBtn.addEventListener("click", async () => {
        saveBtn.disabled = true;
        try {
          await cocoSaveConfig($("#cocoBaseUrl").value, $("#cocoModel").value, $("#cocoApiKey").value);
          renderCoco();
        } catch (err) { toast(err.message || "配置保存失败"); saveBtn.disabled = false; }
      });
      $("#cocoImportBtn").addEventListener("click", () => $("#cocoImportFile").click());
      $("#cocoImportFile").addEventListener("change", cocoImportConfigFile);
      $("#cocoClearKey").addEventListener("click", async () => {
        if (!confirm("确定清除保存在本机的 Coco API Key 吗？清除后需要重新导入才能继续对话。")) return;
        try { await cocoClearKey(); c.settingsOpen = true; cocoPersist(); toast("Coco API Key 已清除"); renderCoco(); } catch (err) { toast(err.message || "清除失败"); }
      });
    }
    const input = $("#cocoInput"), send = $("#cocoSend");
    send.addEventListener("click", () => cocoSendPrompt());
    input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); cocoSendPrompt(); } });
    input.addEventListener("input", () => { input.style.height = "36px"; input.style.height = Math.min(96, Math.max(36, input.scrollHeight)) + "px"; });
    $$("[data-coco-prompt]").forEach(btn => btn.addEventListener("click", () => cocoSendSuggestion(btn.dataset.cocoPrompt)));
    if (!c.loading) setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (_) {} }, 80);
  }

  function cocoBuildHistory() {
    const history = cocoState.messages.filter(m => m.role === "user" || (m.role === "assistant" && !m.welcome))
      .slice(-11).map(m => ({ role: m.role, content: m.content }));
    return [{ role: "system", content: COCO_SYSTEM_PROMPT }].concat(history);
  }

  async function cocoSendPrompt(preset) {
    const c = loadCocoState();
    const input = $("#cocoInput");
    if (c.loading) return;
    const text = String(preset !== undefined ? preset : (input ? input.value : "")).trim();
    if (!text) return;
    if (!c.baseUrl || !c.model || !c.hasKey) {
      c.settingsOpen = true; c.settingsAutoOpened = false; renderCoco(); toast("请先填写并保存 Coco API 配置"); return;
    }
    c.messages.push({ role: "user", content: text.slice(0, 4000) });
    c.loading = true; c.settingsOpen = false;
    if (input && preset === undefined) { input.value = ""; input.style.height = "36px"; }
    cocoPersist(); cocoRenderMessages();
    const sendBtn = $("#cocoSend"), inputEl = $("#cocoInput");
    if (sendBtn) sendBtn.disabled = true; if (inputEl) inputEl.disabled = true;
    const history = cocoBuildHistory();
    try {
      const res = c.native
        ? await cocoNative("chat", { baseUrl: c.baseUrl, model: c.model, messages: history })
        : await cocoWebFetch(c.baseUrl, c.model, history);
      c.messages.push({ role: "assistant", content: String(res.content || "（Coco 没有返回文字内容）"), usage: res.usage || null });
    } catch (err) {
      c.messages.push({ role: "error", content: "Coco 暂时无法回答：" + (err && err.message ? err.message : "未知错误") });
    }
    c.loading = false;
    cocoPersist();
    if (currentView === "coco") {
      cocoRenderMessages();
      const sb = $("#cocoSend"), ie = $("#cocoInput");
      if (sb) sb.disabled = false; if (ie) { ie.disabled = false; setTimeout(() => { try { ie.focus({ preventScroll: true }); } catch (_) {} }, 60); }
    }
  }

  function cocoSendSuggestion(kind) {
    if (cocoState && cocoState.loading) return;
    if (kind === "plan") {
      cocoSendPrompt("请帮我制定一个 7 天脑力训练计划，每天 20–30 分钟，结合逻辑推理、记忆、注意力和空间想象训练，并说明每天的重点。");
    } else if (kind === "hint") {
      cocoSendPrompt("请用简单清晰的步骤介绍逻辑矩阵题的解题方法，并举一个示意例子，再提醒常见陷阱。");
    } else if (kind === "review") {
      const tests = profile.tests || [];
      const rec = tests[tests.length - 1];
      if (!rec) {
        cocoSendPrompt("我还没有完成过完整测评。请告诉我应该如何开始训练，以及第一次测评时要注意什么。");
        return;
      }
      const sorted = rec.domains.slice().sort((a, b) => b.score - a.score);
      const strong = sorted.slice(0, 2).map(d => d.name + " " + d.score + " 分").join("、");
      const weak = sorted.slice(-2).map(d => d.name + " " + d.score + " 分").join("、");
      const prompt = "请根据以下我主动提供的本地测评摘要做一次复盘，并给出 3 条具体、可执行的训练建议。综合估值：" + rec.iq + "（" + rec.title + "），综合表现 " + rec.weighted + "/100；优势维度：" + strong + "；待提升维度：" + weak + "。请说明该估值只是娱乐性认知挑战，不是医学诊断。";
      cocoSendPrompt(prompt);
    }
  }

  function bindRootEvents() {
    $$("[data-view]", screen).forEach(el => el.addEventListener("click", e => { e.preventDefault(); switchView(el.dataset.view); }));
    $$("[data-open-game]", screen).forEach(el => el.addEventListener("click", () => { if (el.dataset.openGame === "digit_reverse" && currentView === "home") { switchView("training"); setTimeout(() => openGame(el.dataset.openGame), 60); } else openGame(el.dataset.openGame); }));
    $$("[data-action='start-test']", screen).forEach(el => el.addEventListener("click", startTest));
    const reset = $("[data-action='reset-profile']", screen);
    if (reset) reset.addEventListener("click", () => { if (confirm("将删除全部训练最佳成绩和测评历史，且无法恢复。确定继续吗？")) { profile = { version: 1, games: {}, tests: [], total_questions: 0 }; saveProfile(); renderProfile(); toast("档案已清空"); } });
    $$("[data-report]", screen).forEach(el => el.addEventListener("click", () => { const rec = profile.tests[Number(el.dataset.report)]; if (rec) renderReport(rec, false); }));
  }

  function updateTabbar(active) {
    $$(".tab", tabbar).forEach(b => b.classList.toggle("active", b.dataset.view === active));
  }
  let currentView = "home";
  function switchView(view) {
    if (view === "home") renderHome();
    else if (view === "test_intro") renderTestIntro();
    else if (view === "training") renderTraining();
    else if (view === "profile") renderProfile();
    else if (view === "coco") renderCoco();
  }
  tabbar.addEventListener("click", e => {
    const btn = e.target.closest(".tab");
    if (!btn) return;
    if (game && game.mode === "test" && game.alive) {
      if (!confirm("测评正在进行，退出后本次进度不会保存。确定离开吗？")) return;
      testSession = null;
    }
    switchView(btn.dataset.view);
  });

  // -----------------------------------------------------------------------
  // Game shell and shared scoring
  // -----------------------------------------------------------------------

  let game = null;
  let testSession = null;

  function stopQuestionTimers(g) {
    if (!g) return;
    if (g.qInterval) { clearInterval(g.qInterval); g.qInterval = null; }
    if (g.qTick) { clearInterval(g.qTick); g.qTick = null; }
    (g.qTimeouts || []).forEach(clearTimeout); g.qTimeouts = [];
  }
  function gTimeout(g, fn, ms) {
    const id = setTimeout(() => { if (g && g.alive) fn(); }, ms);
    (g.qTimeouts || (g.qTimeouts = [])).push(id);
    g.allTimeouts.add(id); return id;
  }
  function clearGameTimers(g) {
    if (!g) return;
    stopQuestionTimers(g);
    (g.intervals || []).forEach(clearInterval); g.intervals = [];
    g.allTimeouts.forEach(t => { clearTimeout(t); clearInterval(t); }); g.allTimeouts.clear();
  }
  function closeGameSilent() {
    if (game) { game.alive = false; game.cancelled = true; clearGameTimers(game); }
    game = null;
    gameRoot.classList.remove("open"); gameRoot.innerHTML = "";
    document.body.classList.remove("playing");
  }
  function backToTraining() { closeGameSilent(); renderTraining(); }

  function openGame(gameId, mode = "training", onDone = null) {
    closeGameSilent();
    const meta = D.GAME_BY_ID[gameId];
    const g = { id: gameId, meta, mode, onDone, alive: true, cancelled: false, finished: false, startedAt: Date.now(),
      allTimeouts: new Set(), qTimeouts: [], intervals: [], qInterval: null, qTick: null };
    game = g;
    gameRoot.innerHTML = '<div class="game-screen" style="--accent:' + meta.accent + '"><header class="game-top"><button class="back-btn" id="gameBack" aria-label="返回">‹</button><div class="titles"><h2>' + meta.name + '</h2><small>' + meta.en + ' · ' + meta.domain + '</small></div><div class="game-status" id="gameStatus"></div></header><div class="game-body" id="gameBody"></div></div>';
    gameRoot.classList.add("open"); document.body.classList.add("playing");
    $("#gameBack", gameRoot).addEventListener("click", () => {
      if (g.mode === "test" && g.alive) {
        if (!confirm("退出极限测评？本次测评进度不会保存。")) return;
        testSession = null;
        closeGameSilent(); renderTestIntro(); return;
      }
      if (g.mode === "test" && !g.alive && g.testAdvancing) return;
      backToTraining();
    });
    showIntro(g);
  }

  function showIntro(g) {
    const m = g.meta, body = $("#gameBody", gameRoot);
    $("#gameStatus", gameRoot).textContent = "";
    body.innerHTML = '<div class="intro-wrap"><div class="intro-card"><div class="intro-icon">' + m.glyph + '</div><h2>' + m.name + '</h2><span class="en">' + m.en + '</span><p class="short">' + m.short + '</p>' +
      '<div class="rule-box"><b>本项规则</b><p>' + m.intro + '</p></div>' +
      '<div class="meta-chips"><div><small>难度</small><b style="color:' + m.accent + '">' + "●".repeat(m.difficulty) + "○".repeat(5 - m.difficulty) + '</b></div><div><small>用时</small><b>' + m.minutes + '</b></div><div><small>模式</small><b>' + (g.mode === "test" ? "极限测评" : "自由训练") + '</b></div></div>' +
      '<button class="btn primary block" id="startGameBtn">开始本项 →</button></div></div>';
    $("#startGameBtn", body).addEventListener("click", () => {
      body.innerHTML = ""; body.scrollTop = 0; g.startedAt = Date.now(); beginGame(g);
    });
  }

  function finishGame(g, score, accuracy, summary, extra = {}) {
    if (!g || g.finished) return;
    g.finished = true;
    stopQuestionTimers(g);
    (g.intervals || []).forEach(clearInterval); g.intervals = [];
    const s = clamp(Number(score), 0, 100), a = clamp(Number(accuracy), 0, 100);
    const [rank] = D.scoreRank(s);
    const result = Object.assign({ game_id: g.id, score: Math.round(s * 10) / 10, accuracy: Math.round(a * 10) / 10,
      rank, summary, duration: (Date.now() - g.startedAt) / 1000, mode: g.mode }, extra);
    recordGame(g.id, result);
    if (g.mode === "test" && typeof g.onDone === "function") {
      g.alive = false; clearGameTimers(g); g.testAdvancing = true;
      const cb = g.onDone;
      setTimeout(() => { if (!g.cancelled) cb(result); }, 260);
    } else {
      g.alive = false; clearGameTimers(g); game = null;
      renderResult(result);
    }
  }

  function renderResult(r) {
    const m = D.GAME_BY_ID[r.game_id], body = $("#gameBody", gameRoot);
    gameRoot.querySelector(".game-screen").style.setProperty("--accent", m.accent);
    $("#gameStatus", gameRoot).textContent = r.rank + " · " + Math.round(r.score) + " 分";
    const e = profile.games[m.id] || { best_score: r.score };
    body.innerHTML = '<div class="result-wrap"><div class="result-card" style="--accent:' + m.accent + '"><div class="result-ring" style="--p:' + r.score + '"><div class="val">' + Math.round(r.score) + '<small>本项得分 / 100</small></div></div>' +
      '<div class="eyebrow">TRAINING COMPLETE</div><div class="result-title"><h2>' + r.rank + '</h2>' + (r.new_best ? '<span class="badge-new">新纪录</span>' : '') + '</div><p class="result-summary">' + esc(r.summary) + '</p></div>' +
      '<div class="metric-grid" style="--accent:' + m.accent + '"><div class="metric-card" style="--accent:var(--green)"><small>正确率</small><b>' + Math.round(r.accuracy) + '%</b></div><div class="metric-card" style="--accent:var(--cyan)"><small>用时</small><b>' + formatDuration(r.duration) + '</b></div><div class="metric-card" style="--accent:var(--purple)"><small>完成题次</small><b>' + (r.questions || 0) + '</b></div><div class="metric-card" style="--accent:var(--yellow)"><small>历史最佳</small><b>' + Math.round(e.best_score || r.score) + ' 分</b></div></div>' +
      '<div class="result-actions"><button class="btn primary" id="retryBtn">再练一次 →</button><button class="btn secondary" id="otherGameBtn">选择其他项目</button></div>' +
      '<div class="result-note">成绩已自动保存到当前设备。训练模式可以反复练习；极限测评会关闭逐题解析，并按固定权重计算综合估值。</div></div>';
    $("#retryBtn", body).addEventListener("click", () => openGame(m.id, "training"));
    $("#otherGameBtn", body).addEventListener("click", backToTraining);
    body.scrollTop = 0;
  }

  // Test flow
  function startTest() {
    testSession = { index: 0, results: {}, startedAt: Date.now(), startedIso: new Date().toISOString() };
    launchTestGame();
  }
  function launchTestGame() {
    if (!testSession) return;
    const item = D.TEST_PLAN[testSession.index];
    if (!item) { completeTest(); return; }
    openGame(item.id, "test", onTestGameDone);
  }
  function onTestGameDone(result) {
    if (!testSession) return;
    testSession.results[result.game_id] = result;
    testSession.index++;
    if (testSession.index < D.TEST_PLAN.length) {
      const gOld = game;
      setTimeout(() => { if (testSession && (!game || game === gOld || !game.alive)) launchTestGame(); }, 260);
    } else {
      completeTest();
    }
  }
  function completeTest() {
    const s = testSession; if (!s) return;
    const results = s.results;
    let weighted = 0, totalW = 0;
    D.TEST_PLAN.forEach(p => { if (results[p.id]) { weighted += results[p.id].score * p.weight; totalW += p.weight; } });
    weighted = weighted / Math.max(0.001, totalW);
    const iq = D.estimateIQ(weighted), prof = D.iqProfile(iq);
    const domains = D.TEST_PLAN.map(p => { const g = D.GAME_BY_ID[p.id], r = results[p.id] || {}; return { id: p.id, name: g.name, score: Math.round((r.score || 0) * 10) / 10, accuracy: r.accuracy || 0, rank: r.rank || "新星", weight: p.weight }; });
    const d = new Date();
    const rec = { date: d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()),
      iq, weighted: Math.round(weighted * 10) / 10, title: prof.title, accent: prof.accent, summary: prof.summary,
      duration: Math.round((Date.now() - s.startedAt) / 100) / 10, domains };
    profile.tests = (profile.tests || []).concat([rec]).slice(-30); saveProfile();
    testSession = null; closeGameSilent(); renderReport(rec, true);
  }

  // -----------------------------------------------------------------------
  // Exports for later sections and self-test hook
  // -----------------------------------------------------------------------
  // -----------------------------------------------------------------------
  // Visual helpers and multiple-choice engine
  // -----------------------------------------------------------------------

  function cellSVG(a) {
    if (!a) return '<svg viewBox="0 0 100 100"><text x="50" y="62" text-anchor="middle" fill="#55ddf7" font-size="46" font-weight="800">?</text></svg>';
    const col = a.color, sw = 5.5;
    let shape = "";
    if (a.shape === "circle") shape = '<circle cx="50" cy="50" r="27" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
    else if (a.shape === "square") shape = '<rect x="23" y="23" width="54" height="54" rx="3" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
    else if (a.shape === "triangle") shape = '<polygon points="50,19 79,77 21,77" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    else shape = '<polygon points="50,18 82,50 50,82 18,50" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    const pos = { 1: [[50, 50]], 2: [[40, 50], [60, 50]], 3: [[50, 39], [41, 65], [59, 65]], 4: [[41, 41], [59, 41], [41, 59], [59, 59]] }[a.count] || [[50, 50]];
    const dots = pos.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.3" fill="' + col + '"/>').join("");
    return '<svg viewBox="0 0 100 100">' + shape + dots + '</svg>';
  }

  function patternGridHTML(pattern, cls) {
    const map = {};
    pattern.forEach(p => { map[p[0] + "," + p[1]] = p[2]; });
    let html = '<div class="pattern-grid ' + cls + '" style="grid-template-columns:repeat(5,1fr)">';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const v = map[r + "," + c];
      html += '<div class="rot-cell ' + (v === 0 ? "on0" : v === 1 ? "on1" : "") + '"></div>';
    }
    return html + '</div>';
  }

  function questionStimulusHTML(q) {
    if (q.kind === "matrix") {
      const n = q.size;
      let cells = "";
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const a = q.matrix[i][j];
        cells += a ? '<div class="matrix-cell">' + cellSVG(a) + '</div>' : '<div class="matrix-cell missing">?</div>';
      }
      return '<div class="stim-center"><div class="matrix-grid" style="grid-template-columns:repeat(' + n + ',1fr)">' + cells + '</div></div>';
    }
    if (q.kind === "sequence") return '<div class="stim-center"><div class="seq-card">' + esc(q.sequence) + '</div></div>';
    if (q.kind === "rotation") return '<div class="stim-center">' + patternGridHTML(q.pattern, "source") + '</div>';
    return "";
  }

  function mcqOptionsHTML(q) {
    if (q.kind === "matrix") {
      return '<div class="visual-options">' + q.options.map((a, i) => '<button class="visual-option" data-option="' + i + '" aria-label="选项 ' + (i + 1) + '">' + cellSVG(a) + '</button>').join("") + '</div>';
    }
    if (q.kind === "rotation") {
      return '<div class="visual-options">' + q.options.map((p, i) => '<button class="visual-option" data-option="' + i + '" aria-label="选项 ' + (i + 1) + '">' + patternGridHTML(p, "option") + '</button>').join("") + '</div>';
    }
    const compact = q.kind === "sequence" ? " compact" : "";
    return '<div class="option-list' + compact + '">' + q.options.map((text, i) => '<button class="option-btn" data-option="' + i + '"><span class="letter">' + String.fromCharCode(65 + i) + '</span><span>' + esc(text) + '</span></button>').join("") + '</div>';
  }

  function startMCQ(g, questions, compactHeader = false) {
    g.qs = questions; g.qIdx = 0; g.values = []; g.correctCount = 0; g.times = []; g.qSeq = 0;
    renderMCQQuestion(g);
  }

  function renderMCQQuestion(g) {
    stopQuestionTimers(g);
    const body = $("#gameBody", gameRoot), q = g.qs[g.qIdx], qid = ++g.qSeq;
    g.currentQ = q; g.locked = false; g.qStarted = performance.now(); g.qLimit = q.time * 1000;
    const promptLong = (q.prompt || "").length > 70;
    body.innerHTML = '<div class="q-top"><span class="q-count">第 ' + (g.qIdx + 1) + ' / ' + g.qs.length + ' 题</span><span class="progress"><i id="qProgress"></i></span></div>' +
      (q.context ? '<div class="context-tag">' + esc(q.context) + '</div>' : '') +
      '<div class="q-prompt ' + (promptLong ? "long" : "") + '">' + esc(q.prompt || "观察数列规律，选择下一项：") + '</div>' +
      questionStimulusHTML(q) + mcqOptionsHTML(q) + '<div id="qFeedback"></div>';
    $$("[data-option]", body).forEach(btn => btn.addEventListener("click", () => mcqChoose(g, Number(btn.dataset.option), qid)));
    const tick = () => {
      if (!g.alive || g.locked || qid !== g.qSeq) return;
      const rem = Math.max(0, g.qLimit - (performance.now() - g.qStarted));
      const bar = $("#qProgress", body);
      if (bar) bar.style.width = (rem / g.qLimit * 100) + "%";
      $("#gameStatus", gameRoot).textContent = "第 " + (g.qIdx + 1) + "/" + g.qs.length + " 题 · " + (rem / 1000).toFixed(1) + "s";
      if (rem <= 0) mcqChoose(g, -1, qid, true);
    };
    g.qInterval = setInterval(tick, 80);
    tick();
    body.scrollTop = 0;
  }

  function mcqChoose(g, choice, qid, timedOut = false) {
    if (!g || !g.alive || g.locked || qid !== g.qSeq) return;
    g.locked = true;
    const q = g.currentQ;
    const elapsed = Math.min(g.qLimit, performance.now() - g.qStarted) / 1000;
    const ok = choice === q.answer && !timedOut;
    const value = ok ? Math.max(0, 1 - 0.12 * elapsed / (g.qLimit / 1000)) : 0;
    g.values.push(value); g.times.push(elapsed); if (ok) g.correctCount++;
    stopQuestionTimers(g);
    const body = $("#gameBody", gameRoot);
    $$("[data-option]", body).forEach(btn => {
      const i = Number(btn.dataset.option);
      btn.classList.toggle("correct", i === q.answer);
      btn.classList.toggle("wrong", i === choice && !ok);
      btn.classList.toggle("dim", i !== q.answer && i !== choice);
      btn.disabled = true;
    });
    g.lastOk = ok;
    if (g.mode === "test") {
      $("#gameStatus", gameRoot).textContent = ok ? "回答正确" : (timedOut ? "时间到" : "回答错误");
      $("#gameStatus", gameRoot).style.color = ok ? "var(--green)" : "var(--red)";
      gTimeout(g, () => mcqNext(g, qid), 430);
      return;
    }
    const tone = ok ? "var(--green)" : "var(--red)";
    const fb = $("#qFeedback", body);
    fb.innerHTML = '<div class="feedback" style="--tone:' + tone + '"><b>' + (ok ? "回答正确" : timedOut ? "时间到" : "回答错误") + ' · 正确答案 ' + String.fromCharCode(65 + q.answer) + '</b><p>' + esc(q.explain) + '</p><button class="btn secondary" id="mcqNextBtn">' + (g.qIdx === g.qs.length - 1 ? "查看结果 →" : "下一题 →") + '</button></div>';
    $("#mcqNextBtn", fb).addEventListener("click", () => mcqNext(g, qid));
    fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function mcqNext(g, qid) {
    if (!g || !g.alive || qid !== g.qSeq) return;
    g.qIdx++;
    if (g.qIdx >= g.qs.length) {
      const n = g.qs.length;
      finishGame(g, 100 * g.values.reduce((a, b) => a + b, 0) / n, 100 * g.correctCount / n,
        "答对 " + g.correctCount + " / " + n + " 题", { questions: n, correct: g.correctCount, avg_time: Math.round(g.times.reduce((a, b) => a + b, 0) / n * 10) / 10 });
    } else renderMCQQuestion(g);
  }

  function beginGame(g) {
    if (g.id === "logic_matrix") startMCQ(g, D.buildMatrixQuestions());
    else if (g.id === "number_sequence") startMCQ(g, D.NUMBER_SEQUENCE.map(q => Object.assign({ kind: "sequence" }, q)));
    else if (g.id === "verbal_logic") startMCQ(g, D.VERBAL.map(q => Object.assign({ kind: "text" }, q)));
    else if (g.id === "spatial_rotation") startMCQ(g, D.buildRotationQuestions());
    else if (g.id === "deduction_puzzle") startMCQ(g, D.DEDUCTION.map(q => Object.assign({ kind: "text" }, q)));
    else if (g.id === "symbol_math") startSymbolMath(g);
    else if (g.id === "memory_grid") startMemoryGrid(g);
    else if (g.id === "digit_reverse") startDigitReverse(g);
    else if (g.id === "stroop_switch") startStroop(g);
    else if (g.id === "pathfinder") startPathfinder(g);
  }

  // -----------------------------------------------------------------------
  // Symbol math
  // -----------------------------------------------------------------------

  function startSymbolMath(g) {
    g.sqs = D.SYMBOL_MATH.slice(); g.sqIdx = 0; g.sqSeq = 0;
    g.values = []; g.correctCount = 0; g.times = [];
    renderSymbolQuestion(g);
  }
  function renderSymbolQuestion(g) {
    stopQuestionTimers(g);
    const body = $("#gameBody", gameRoot), q = g.sqs[g.sqIdx], qid = ++g.sqSeq;
    g.sLocked = false; g.sStart = performance.now(); g.sLimit = q.time * 1000;
    body.innerHTML = '<div class="q-top"><span class="q-count">第 ' + (g.sqIdx + 1) + ' / ' + g.sqs.length + ' 题</span><span class="progress"><i id="sProgress"></i></span></div>' +
      '<div class="math-card"><div class="context-tag">' + esc(q.context) + '</div><h3>' + esc(q.prompt) + '</h3>' +
      '<div class="math-answer"><input id="mathInput" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="7" placeholder="?" aria-label="输入答案"><button class="btn" id="mathSubmit">提交</button></div>' +
      '<p class="input-hint">只输入整数，然后点击提交或按“完成”</p></div><div id="mathFeedback"></div>';
    const input = $("#mathInput", body), submit = $("#mathSubmit", body);
    input.addEventListener("input", () => { input.value = input.value.replace(/[^0-9]/g, "").slice(0, 7); input.classList.remove("wrong"); });
    submit.addEventListener("click", () => symbolSubmit(g, qid));
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); symbolSubmit(g, qid); } });
    const tick = () => {
      if (!g.alive || g.sLocked || qid !== g.sqSeq) return;
      const rem = Math.max(0, g.sLimit - (performance.now() - g.sStart));
      const bar = $("#sProgress", body); if (bar) bar.style.width = (rem / g.sLimit * 100) + "%";
      $("#gameStatus", gameRoot).textContent = "第 " + (g.sqIdx + 1) + "/" + g.sqs.length + " 题 · " + (rem / 1000).toFixed(1) + "s";
      if (rem <= 0) symbolJudge(g, qid, null, true);
    };
    g.qInterval = setInterval(tick, 80); tick(); body.scrollTop = 0;
  }
  function symbolSubmit(g, qid) {
    if (!g || !g.alive || g.sLocked || qid !== g.sqSeq) return;
    const input = $("#mathInput", $("#gameBody", gameRoot));
    if (!input) return;
    const raw = input.value.trim();
    if (!raw) { input.classList.add("wrong"); input.focus(); $("#gameStatus", gameRoot).textContent = "请先输入答案"; return; }
    symbolJudge(g, qid, Number(raw), false);
  }
  function symbolJudge(g, qid, value, timedOut) {
    if (!g || !g.alive || g.sLocked || qid !== g.sqSeq) return;
    g.sLocked = true;
    const body = $("#gameBody", gameRoot), q = g.sqs[g.sqIdx];
    const elapsed = Math.min(g.sLimit, performance.now() - g.sStart) / 1000;
    const ok = !timedOut && value === q.answer;
    g.times.push(elapsed); g.values.push(ok ? Math.max(0, 1 - 0.12 * elapsed / (g.sLimit / 1000)) : 0);
    if (ok) g.correctCount++;
    stopQuestionTimers(g);
    const input = $("#mathInput", body), submit = $("#mathSubmit", body);
    if (input) { input.disabled = true; input.value = value === null ? "" : String(value); input.classList.add(ok ? "correct" : "wrong"); }
    if (submit) submit.disabled = true;
    $("#gameStatus", gameRoot).textContent = ok ? "回答正确" : timedOut ? "时间到" : "回答错误";
    $("#gameStatus", gameRoot).style.color = ok ? "var(--green)" : "var(--red)";
    if (g.mode === "test") { gTimeout(g, () => symbolNext(g, qid), 430); return; }
    const fb = $("#mathFeedback", body), tone = ok ? "var(--green)" : "var(--red)";
    fb.innerHTML = '<div class="feedback" style="--tone:' + tone + '"><b>' + (ok ? "回答正确" : "正确答案：" + q.answer) + '</b><p>' + esc(q.explain) + '</p><button class="btn secondary" id="mathNext">' + (g.sqIdx === g.sqs.length - 1 ? "查看结果 →" : "下一题 →") + '</button></div>';
    $("#mathNext", fb).addEventListener("click", () => symbolNext(g, qid));
    fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function symbolNext(g, qid) {
    if (!g || !g.alive || qid !== g.sqSeq) return;
    g.sqIdx++;
    if (g.sqIdx >= g.sqs.length) {
      const n = g.sqs.length;
      finishGame(g, 100 * g.values.reduce((a, b) => a + b, 0) / n, 100 * g.correctCount / n,
        "答对 " + g.correctCount + " / " + n + " 题", { questions: n, correct: g.correctCount, avg_time: Math.round(g.times.reduce((a, b) => a + b, 0) / n * 10) / 10 });
    } else renderSymbolQuestion(g);
  }

  // -----------------------------------------------------------------------
  // Memory matrix
  // -----------------------------------------------------------------------

  function startMemoryGrid(g) {
    g.mem = { rounds: [4, 5, 6, 7, 8], idx: 0, values: [], solved: 0, times: [], state: "idle", seq: [], input: [], wrong: -1, runId: 0 };
    memStartRound(g);
  }
  function memStartRound(g) {
    stopQuestionTimers(g);
    const m = g.mem, body = $("#gameBody", gameRoot), runId = ++m.runId;
    m.state = "prepare"; m.input = []; m.wrong = -1; m.seq = D.sample(Array.from({ length: 25 }, (_, i) => i), m.rounds[m.idx]);
    body.innerHTML = '<div class="memory-wrap"><div class="q-top"><span class="q-count">第 ' + (m.idx + 1) + ' / ' + m.rounds.length + ' 关</span><span class="progress"><i id="memProgress" style="width:100%"></i></span></div>' +
      '<div class="stage-info" style="--accent:var(--green)"><small>空间工作记忆</small><h3 id="memTitle">第 ' + (m.idx + 1) + ' 关 · ' + m.seq.length + ' 格</h3><p id="memHint">盯住方格，序列即将开始。</p></div>' +
      '<div class="memory-grid" id="memGrid">' + Array.from({ length: 25 }, (_, i) => '<button class="mem-cell" data-cell="' + i + '" aria-label="方格 ' + (i + 1) + '"></button>').join("") + '</div>' +
      '<div class="memory-foot"><span>已通过 <b id="memSolved">' + m.solved + ' / ' + m.rounds.length + '</b></span><span>不仅要记位置，还要记顺序</span></div></div>';
    $("#memGrid", body).addEventListener("click", e => {
      const btn = e.target.closest("[data-cell]"); if (btn) memInputCell(g, Number(btn.dataset.cell), runId);
    });
    $("#gameStatus", gameRoot).textContent = "第 " + (m.idx + 1) + "/" + m.rounds.length + " 关";
    gTimeout(g, () => memShowStep(g, runId, 0), 620);
  }
  function memShowStep(g, runId, pos) {
    const m = g.mem, body = $("#gameBody", gameRoot);
    if (!g.alive || !m || m.runId !== runId) return;
    if (pos >= m.seq.length) { memBeginInput(g, runId); return; }
    m.state = "showing";
    const cell = $('[data-cell="' + m.seq[pos] + '"]', body);
    if (cell) { cell.classList.add("lit"); cell.textContent = "●"; }
    const hint = $("#memHint", body); if (hint) hint.textContent = "记住所有闪亮格子及其先后顺序。";
    $("#gameStatus", gameRoot).textContent = "记忆序列  " + (pos + 1) + "/" + m.seq.length;
    $("#gameStatus", gameRoot).style.color = "var(--orange)";
    gTimeout(g, () => {
      if (!g.alive || m.runId !== runId) return;
      if (cell) { cell.classList.remove("lit"); cell.textContent = ""; }
      gTimeout(g, () => memShowStep(g, runId, pos + 1), 145);
    }, 540);
  }
  function memBeginInput(g, runId) {
    const m = g.mem, body = $("#gameBody", gameRoot);
    if (!g.alive || m.runId !== runId) return;
    stopQuestionTimers(g);
    m.state = "input"; m.input = []; m.wrong = -1; m.inputStart = performance.now(); m.limit = 12000;
    const title = $("#memTitle", body), hint = $("#memHint", body);
    if (title) title.textContent = "请复原顺序";
    if (hint) { hint.textContent = "按刚才闪亮的先后顺序，依次点击方格。"; hint.style.color = "var(--cyan)"; }
    const tick = () => {
      if (!g.alive || m.state !== "input" || m.runId !== runId) return;
      const rem = Math.max(0, m.limit - (performance.now() - m.inputStart));
      const bar = $("#memProgress", body); if (bar) bar.style.width = (rem / m.limit * 100) + "%";
      $("#gameStatus", gameRoot).textContent = "请复原 · " + (rem / 1000).toFixed(1) + "s";
      $("#gameStatus", gameRoot).style.color = "var(--cyan)";
      if (rem <= 0) memFinishRound(g, runId, false, 12);
    };
    g.qInterval = setInterval(tick, 90); tick();
  }
  function memInputCell(g, idx, runId) {
    const m = g.mem; if (!g.alive || !m || m.state !== "input" || m.runId !== runId || m.input.includes(idx)) return;
    const body = $("#gameBody", gameRoot), expected = m.seq[m.input.length];
    m.input.push(idx);
    const cell = $('[data-cell="' + idx + '"]', body);
    if (idx !== expected) {
      m.wrong = idx; if (cell) { cell.classList.add("wrong"); cell.textContent = "×"; }
      memFinishRound(g, runId, false, (performance.now() - m.inputStart) / 1000);
      return;
    }
    if (cell) { cell.classList.add("picked"); cell.textContent = String(m.input.length); }
    if (m.input.length === m.seq.length) memFinishRound(g, runId, true, (performance.now() - m.inputStart) / 1000);
    else $("#gameStatus", gameRoot).textContent = "已复原 " + m.input.length + "/" + m.seq.length;
  }
  function memFinishRound(g, runId, success, elapsed) {
    const m = g.mem, body = $("#gameBody", gameRoot);
    if (!g.alive || !m || m.state !== "input" || m.runId !== runId) return;
    stopQuestionTimers(g);
    m.state = "feedback"; elapsed = Math.min(12, elapsed); m.times.push(elapsed);
    let value;
    if (success) { value = Math.max(0.86, 1 - 0.12 * elapsed / 12); m.solved++; }
    else {
      const prefix = Math.max(0, m.input.length - (m.wrong >= 0 ? 1 : 0));
      value = 0.22 * prefix / m.seq.length;
      const expected = m.seq[Math.max(0, m.input.length - 1)], c = $('[data-cell="' + expected + '"]', body);
      if (c) { c.classList.remove("wrong", "picked"); c.classList.add("lit"); c.textContent = "●"; }
    }
    m.values.push(value);
    $("#gameStatus", gameRoot).textContent = success ? "顺序完全正确" : "顺序有误 · 本关结束";
    $("#gameStatus", gameRoot).style.color = success ? "var(--green)" : "var(--red)";
    const title = $("#memTitle", body), hint = $("#memHint", body), bar = $("#memProgress", body);
    if (title) title.textContent = success ? "本关通过" : "本关结束";
    if (hint) { hint.textContent = success ? "轨迹与顺序完全正确。本关得分 " + Math.round(value * 100) + "。" : "正确起点已用橙色标出，下一关继续加油。"; hint.style.color = success ? "var(--green)" : "var(--red)"; }
    if (bar) bar.style.width = (value * 100) + "%";
    const saved = $("#memSolved", body); if (saved) saved.textContent = m.solved + " / " + m.rounds.length;
    m.runId++;
    gTimeout(g, () => memNextRound(g), 980);
  }
  function memNextRound(g) {
    if (!g || !g.alive || !g.mem) return;
    const m = g.mem; m.idx++;
    if (m.idx >= m.rounds.length) {
      const n = m.rounds.length;
      finishGame(g, 100 * m.values.reduce((a, b) => a + b, 0) / n, 100 * m.solved / n,
        "通过 " + m.solved + " / " + n + " 关", { questions: n, solved: m.solved, avg_time: Math.round(m.times.reduce((a, b) => a + b, 0) / n * 10) / 10 });
    } else memStartRound(g);
  }

  // -----------------------------------------------------------------------
  // Reverse digit span
  // -----------------------------------------------------------------------

  function startDigitReverse(g) {
    g.dig = { lengths: g.mode === "training" ? [5, 6, 7, 8, 9, 10] : [6, 7, 8, 9, 10], idx: 0, values: [], correct: 0, times: [], runId: 0, state: "idle" };
    digStartRound(g);
  }
  function digStartRound(g) {
    stopQuestionTimers(g);
    const d = g.dig, body = $("#gameBody", gameRoot), runId = ++d.runId;
    d.state = "prepare"; d.answer = ""; d.digits = "";
    $("#gameStatus", gameRoot).textContent = "第 " + (d.idx + 1) + "/" + d.lengths.length + " 关";
    $("#gameStatus", gameRoot).style.color = "var(--cyan)";
    body.innerHTML = '<div class="digit-wrap"><div class="round-label" id="digRoundLabel">第 ' + (d.idx + 1) + ' 关 · ' + d.lengths[d.idx] + ' 位数字</div><div class="digit-card" id="digCard"><div class="small-title" style="color:var(--orange);font-size:24px;font-weight:800">准备</div><div class="hint" style="margin-top:9px">数字即将闪现，请集中注意</div></div><div class="q-top" style="margin-top:12px"><span class="progress" style="height:7px"><i id="digProgress" style="width:100%"></i></span></div><div class="digit-feedback" id="digFeedback"></div></div>';
    gTimeout(g, () => digShowDigits(g, runId), 680);
  }
  function digShowDigits(g, runId) {
    if (!g.alive || !g.dig || g.dig.runId !== runId) return;
    const d = g.dig, body = $("#gameBody", gameRoot), card = $("#digCard", body);
    if (!card) return;
    d.state = "showing";
    d.digits = Array.from({ length: d.lengths[d.idx] }, () => String(Math.floor(Math.random() * 10))).join("");
    d.answer = d.digits.split("").reverse().join("");
    d.showStart = performance.now(); d.showDur = 1350 + d.digits.length * 190;
    card.innerHTML = '<div class="small-title">记住这串数字</div><div class="digit-row">' + d.digits.split("").join(" ") + '</div><div class="hint">稍后请把它倒过来输入</div>';
    const tick = () => {
      if (!g.alive || d.state !== "showing" || d.runId !== runId) return;
      const rem = Math.max(0, d.showDur - (performance.now() - d.showStart));
      const bar = $("#digProgress", body); if (bar) bar.style.width = (rem / d.showDur * 100) + "%";
      $("#gameStatus", gameRoot).textContent = "记忆中 · " + (rem / 1000).toFixed(1) + "s";
      $("#gameStatus", gameRoot).style.color = "var(--orange)";
      if (rem <= 0) { stopQuestionTimers(g); digBeginInput(g, runId); }
    };
    g.qInterval = setInterval(tick, 70); tick();
  }
  function digBeginInput(g, runId) {
    const d = g.dig, body = $("#gameBody", gameRoot), card = $("#digCard", body);
    if (!g.alive || !card || d.runId !== runId) return;
    stopQuestionTimers(g);
    d.state = "input"; d.inputStart = performance.now(); d.limit = 12000;
    card.innerHTML = '<div class="small-title" style="color:var(--cyan);font-size:13px;font-weight:800">倒序输入</div><div class="digit-input-row"><input id="digInput" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="12" placeholder="从右往左输入" aria-label="倒序数字"><button class="btn primary" id="digSubmit">提交</button></div><div class="hint" style="margin-top:10px">例如 123 应输入 321</div>';
    const input = $("#digInput", body), btn = $("#digSubmit", body);
    input.addEventListener("input", () => { input.value = input.value.replace(/[^0-9]/g, "").slice(0, 12); });
    btn.addEventListener("click", () => digSubmit(g, runId));
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); digSubmit(g, runId); } });
    setTimeout(() => { try { input.focus(); } catch (_) {} }, 60);
    const tick = () => {
      if (!g.alive || d.state !== "input" || d.runId !== runId) return;
      const rem = Math.max(0, d.limit - (performance.now() - d.inputStart));
      const bar = $("#digProgress", body); if (bar) bar.style.width = (rem / d.limit * 100) + "%";
      $("#gameStatus", gameRoot).textContent = "倒序输入 · " + (rem / 1000).toFixed(1) + "s";
      $("#gameStatus", gameRoot).style.color = "var(--cyan)";
      if (rem <= 0) digJudge(g, runId, false, 12, true);
    };
    g.qInterval = setInterval(tick, 80); tick();
  }
  function digSubmit(g, runId) {
    const d = g.dig, body = $("#gameBody", gameRoot); if (!g.alive || d.state !== "input" || d.runId !== runId) return;
    const input = $("#digInput", body); if (!input) return;
    if (!input.value.trim()) { input.classList.add("wrong"); input.style.borderColor = "var(--red)"; const fb = $("#digFeedback", body); if (fb) { fb.textContent = "请先输入答案"; fb.style.color = "var(--red)"; } input.focus(); return; }
    digJudge(g, runId, input.value.trim() === d.answer, (performance.now() - d.inputStart) / 1000, false);
  }
  function digJudge(g, runId, ok, elapsed, timedOut) {
    const d = g.dig, body = $("#gameBody", gameRoot); if (!g.alive || d.state !== "input" || d.runId !== runId) return;
    stopQuestionTimers(g); d.state = "feedback"; elapsed = Math.min(12, elapsed); d.times.push(elapsed);
    let val = 0;
    if (ok) { d.correct++; val = Math.max(0.88, 1 - 0.12 * elapsed / 12); }
    d.values.push(val);
    const input = $("#digInput", body), btn = $("#digSubmit", body), fb = $("#digFeedback", body);
    if (input) { input.disabled = true; input.classList.remove("wrong"); input.style.borderColor = ok ? "var(--green)" : "var(--red)"; input.style.color = ok ? "var(--green)" : "var(--red)"; }
    if (btn) btn.disabled = true;
    $("#gameStatus", gameRoot).textContent = ok ? "回答正确" : timedOut ? "时间到" : "回答错误";
    $("#gameStatus", gameRoot).style.color = ok ? "var(--green)" : "var(--red)";
    if (fb) { fb.textContent = ok ? "正确！用时 " + elapsed.toFixed(1) + " 秒" : "正确倒序：" + d.answer.split("").join(" "); fb.style.color = ok ? "var(--green)" : "var(--red)"; }
    gTimeout(g, () => digNext(g, runId), ok ? 600 : 1050);
  }
  function digNext(g, runId) {
    if (!g || !g.alive || !g.dig || g.dig.runId !== runId) return;
    const d = g.dig; d.idx++;
    if (d.idx >= d.lengths.length) {
      const n = d.lengths.length;
      finishGame(g, 100 * d.values.reduce((a, b) => a + b, 0) / n, 100 * d.correct / n,
        "答对 " + d.correct + " / " + n + " 关", { questions: n, correct: d.correct, avg_time: Math.round(d.times.reduce((a, b) => a + b, 0) / n * 10) / 10 });
    } else digStartRound(g);
  }

  // -----------------------------------------------------------------------
  // Stroop rule switching
  // -----------------------------------------------------------------------

  const STROOP_COLORS = [
    { key: "red", name: "红色", hex: "#FF5F73" }, { key: "blue", name: "蓝色", hex: "#5B8CFF" },
    { key: "green", name: "绿色", hex: "#49DBA0" }, { key: "yellow", name: "黄色", hex: "#F5CF52" },
    { key: "purple", name: "紫色", hex: "#AE8BFA" }
  ];

  function startStroop(g) {
    const st = g.st = { total: 30, limit: 60000, index: 0, correct: 0, times: [], outcomes: [], locked: false, done: false, runId: 0 };
    const body = $("#gameBody", gameRoot);
    body.innerHTML = '<div class="q-top"><span class="q-count" id="stCount">0 / 30</span><span class="progress"><i id="stProgress"></i></span></div>' +
      '<div class="stroop-rule" id="stRule"><b id="stRuleTitle"></b><span id="stRuleSub"></span></div>' +
      '<div class="stroop-stim"><span id="stWord"></span></div>' +
      '<div class="color-options">' + STROOP_COLORS.map((c, i) => '<button class="color-btn" data-color="' + i + '" style="--c:' + c.hex + '">' + c.name + '</button>').join("") + '</div>' +
      '<div class="stroop-tip" id="stTip"></div>' +
      '<div class="note-card" style="margin-top:13px;text-align:center">规则会不断翻转：<b style="display:inline;color:var(--orange)">读字</b>选词语含义，<b style="display:inline;color:var(--cyan)">读色</b>选文字颜色。</div>';
    $$("[data-color]", body).forEach(btn => btn.addEventListener("click", () => stroopAnswer(g, Number(btn.dataset.color))));
    st.deadline = performance.now() + st.limit;
    st.tick = () => {
      if (!g.alive || !g.st || g.st.done) return;
      const rem = Math.max(0, st.deadline - performance.now());
      $("#gameStatus", gameRoot).textContent = "剩余 " + (rem / 1000).toFixed(1) + "s · " + st.correct + " 正确";
      $("#gameStatus", gameRoot).style.color = "var(--pink)";
      if (rem <= 0) { st.done = true; st.locked = true; clearInterval(g.qTick); g.qTick = null; stroopCompute(g); }
    };
    g.qTick = setInterval(st.tick, 80);
    stroopShowTrial(g);
    body.scrollTop = 0;
  }
  function stroopShowTrial(g) {
    const st = g.st, body = $("#gameBody", gameRoot);
    if (!g.alive || !st || st.done) return;
    const runId = ++st.runId; st.currentRun = runId;
    st.locked = false; st.wordIdx = D.randInt(5);
    st.inkIdx = Math.random() < 0.84 ? D.shuffle([0, 1, 2, 3, 4].filter(i => i !== st.wordIdx))[0] : st.wordIdx;
    st.rule = Math.random() < 0.5 ? "word" : "ink";
    st.correctChoice = st.rule === "word" ? st.wordIdx : st.inkIdx;
    const rule = $("#stRule", body), title = $("#stRuleTitle", body), sub = $("#stRuleSub", body), word = $("#stWord", body), tip = $("#stTip", body);
    if (st.rule === "word") {
      rule.style.setProperty("--rule-color", "var(--orange)"); title.textContent = "规则：读字";
      sub.textContent = "选择【词语含义】所指的颜色，忽略文字本身的颜色";
    } else {
      rule.style.setProperty("--rule-color", "var(--cyan)"); title.textContent = "规则：读色";
      sub.textContent = "选择文字【实际显示】的颜色，忽略词语的含义";
    }
    word.textContent = STROOP_COLORS[st.wordIdx].name; word.style.color = STROOP_COLORS[st.inkIdx].hex;
    $$("[data-color]", body).forEach(b => { b.classList.remove("correct", "wrong"); b.disabled = false; });
    tip.textContent = ""; tip.style.color = "var(--muted)";
    $("#stProgress", body).style.width = (st.index / st.total * 100) + "%";
    $("#stCount", body).textContent = st.index + " / " + st.total;
    st.trialStart = performance.now();
    st.tick();
  }
  function stroopAnswer(g, choice) {
    const st = g.st, body = $("#gameBody", gameRoot); if (!g.alive || !st || st.locked || st.done) return;
    st.locked = true;
    const elapsed = (performance.now() - st.trialStart) / 1000;
    const ok = choice === st.correctChoice;
    st.outcomes.push(ok); st.times.push(elapsed); if (ok) st.correct++;
    $$("[data-color]", body).forEach(b => {
      const i = Number(b.dataset.color); b.disabled = true;
      if (i === st.correctChoice) b.classList.add("correct");
      else if (i === choice) b.classList.add("wrong");
    });
    const tip = $("#stTip", body);
    tip.textContent = ok ? "正确" : "错误 · 应选择“" + STROOP_COLORS[st.correctChoice].name + "”";
    tip.style.color = ok ? "var(--green)" : "var(--red)";
    st.index++;
    $("#stProgress", body).style.width = (st.index / st.total * 100) + "%";
    $("#stCount", body).textContent = st.index + " / " + st.total;
    const runId = st.currentRun;
    if (st.index >= st.total) {
      st.done = true; if (g.qTick) { clearInterval(g.qTick); g.qTick = null; }
      $("#gameStatus", gameRoot).textContent = "完成 · " + st.correct + " 正确";
      gTimeout(g, () => { if (g.alive && g.st && g.st.currentRun === runId) stroopCompute(g); }, 180);
    } else {
      gTimeout(g, () => { if (g.alive && g.st && g.st.currentRun === runId) stroopShowTrial(g); }, 145);
    }
  }
  function stroopCompute(g) {
    const st = g.st; if (!st || g.finished) return;
    st.done = true; if (g.qTick) { clearInterval(g.qTick); g.qTick = null; }
    const ratio = st.correct / st.total;
    const avg = st.times.length ? st.times.reduce((a, b) => a + b, 0) / st.times.length : 0;
    const speed = clamp(1 - avg / 2.4, 0, 1);
    const score = ratio * 88 + ratio * speed * 12;
    finishGame(g, score, ratio * 100, "完成 " + st.outcomes.length + " / " + st.total + " 次，正确 " + st.correct + " 次",
      { questions: st.total, correct: st.correct, avg_time: Math.round(avg * 100) / 100 });
  }

  // -----------------------------------------------------------------------
  // Pathfinder
  // -----------------------------------------------------------------------

  const CP_COLORS = ["#FFB45E", "#F47DBA", "#A78BFA"];

  function startPathfinder(g) {
    g.pf = { maps: D.buildPathMaps(g.mode), idx: 0, values: [], solved: 0, times: [], limit: 90000, locked: false, runId: 0 };
    pathStartMap(g);
  }
  function pathStartMap(g) {
    stopQuestionTimers(g);
    const pf = g.pf, body = $("#gameBody", gameRoot), runId = ++pf.runId;
    pf.map = pf.maps[pf.idx]; pf.path = [pf.map.start]; pf.nextCp = 0; pf.locked = false; pf.roundStart = performance.now();
    body.innerHTML = '<div class="q-top"><span class="q-count" id="pathCount">第 ' + (pf.idx + 1) + ' / ' + pf.maps.length + ' 张 · ' + pf.map.size + '×' + pf.map.size + '</span><span class="progress"><i id="pathProgress"></i></span></div>' +
      '<div class="path-stats"><div class="path-stat"><b id="pathSteps">0 / ' + pf.map.optimal + '</b><span>当前步数 / 最优</span></div><div class="path-stat"><b id="pathCps">0 / 3</b><span>已过检查点</span></div><div class="path-stat"><b id="pathTimer">90.0s</b><span>本图剩余时间</span></div></div>' +
      '<div class="path-grid" id="pathGrid" style="grid-template-columns:repeat(' + pf.map.size + ',1fr)"></div><div class="path-msg" id="pathMsg">从 S 出发，先前往检查点 1。</div>' +
      '<div class="path-actions"><button class="btn secondary" id="pathUndo">撤回一步</button><button class="btn ghost" id="pathReset">重置本图</button></div>';
    $("#pathGrid", body).addEventListener("click", e => { const c = e.target.closest("[data-r]"); if (c) pathMove(g, Number(c.dataset.r), Number(c.dataset.c), runId); });
    $("#pathUndo", body).addEventListener("click", () => pathUndo(g, runId));
    $("#pathReset", body).addEventListener("click", () => pathReset(g, runId));
    pathUpdateUI(g);
    $("#gameStatus", gameRoot).textContent = "剩余 90.0s";
    $("#gameStatus", gameRoot).style.color = "var(--accent)";
    const tick = () => {
      if (!g.alive || pf.locked || pf.runId !== runId) return;
      const rem = Math.max(0, pf.limit - (performance.now() - pf.roundStart));
      const bar = $("#pathProgress", body), tm = $("#pathTimer", body);
      if (bar) bar.style.width = (rem / pf.limit * 100) + "%";
      if (tm) tm.textContent = (rem / 1000).toFixed(1) + "s";
      $("#gameStatus", gameRoot).textContent = "剩余 " + (rem / 1000).toFixed(1) + "s · 第 " + (pf.idx + 1) + "/" + pf.maps.length + " 张";
      if (rem <= 0) pathTimeout(g, runId);
    };
    g.qInterval = setInterval(tick, 100); tick();
    body.scrollTop = 0;
  }
  function pathRenderBoard(g) {
    const pf = g.pf, m = pf.map, grid = $("#pathGrid", $("#gameBody", gameRoot));
    if (!grid) return;
    const obs = new Set(m.obstacles.map(p => p[0] + "," + p[1]));
    const cps = new Map(m.cps.map((p, i) => [p[0] + "," + p[1], i]));
    const visited = new Map();
    pf.path.forEach((p, i) => visited.set(p[0] + "," + p[1], i));
    const current = pf.path[pf.path.length - 1], curKey = current[0] + "," + current[1];
    let html = "";
    for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) {
      const key = r + "," + c, idx = visited.get(key), isCur = key === curKey;
      let cls = "path-cell", text = "", style = "", extra = "";
      if (obs.has(key)) { cls += " obstacle"; text = "×"; }
      else {
        if (idx !== undefined) cls += " visited";
        if (isCur) cls += " current";
        if (r === m.start[0] && c === m.start[1]) { cls += " start"; text = "S"; }
        else if (r === m.end[0] && c === m.end[1]) { cls += " end"; text = "E"; }
        else if (cps.has(key)) {
          const k = cps.get(key); cls += " cp" + (k < pf.nextCp ? " passed" : ""); style = "--cc:" + CP_COLORS[k]; text = String(k + 1);
        } else if (idx !== undefined && idx > 0) extra = '<span class="step">' + idx + '</span>';
      }
      html += '<button class="' + cls + '" data-r="' + r + '" data-c="' + c + '"' + (style ? ' style="' + style + '"' : '') + '>' + text + extra + '</button>';
    }
    grid.innerHTML = html;
  }
  function pathUpdateUI(g) {
    const pf = g.pf, body = $("#gameBody", gameRoot);
    pathRenderBoard(g);
    const s = $("#pathSteps", body), cp = $("#pathCps", body);
    if (s) s.textContent = (pf.path.length - 1) + " / " + pf.map.optimal;
    if (cp) cp.textContent = pf.nextCp + " / 3";
  }
  function pathSay(g, text, color) {
    const msg = $("#pathMsg", $("#gameBody", gameRoot));
    if (msg) { msg.textContent = text; msg.style.color = color || "var(--muted)"; }
  }
  function pathMove(g, r, c, runId) {
    const pf = g.pf; if (!g.alive || !pf || pf.locked || pf.runId !== runId) return;
    const m = pf.map, current = pf.path[pf.path.length - 1], target = [r, c];
    if (r === current[0] && c === current[1]) return;
    if (m.obstacles.some(p => p[0] === r && p[1] === c)) { pathSay(g, "这里是障碍格，不能进入。", "var(--orange)"); return; }
    if (Math.abs(r - current[0]) + Math.abs(c - current[1]) !== 1) { pathSay(g, "只能移动到上下左右相邻的格子。", "var(--orange)"); return; }
    const cpIdx = m.cps.findIndex(p => p[0] === r && p[1] === c);
    if (cpIdx > pf.nextCp) { pathSay(g, "请先经过检查点 " + (pf.nextCp + 1) + "，检查点必须按编号顺序通过。", "var(--orange)"); return; }
    if (r === m.end[0] && c === m.end[1] && pf.nextCp < m.cps.length) {
      pathSay(g, "还差检查点 " + (pf.nextCp + 1) + "～3，全部经过后才能进入终点 E。", "var(--orange)"); return;
    }
    pf.path.push(target);
    if (cpIdx === pf.nextCp && pf.nextCp < m.cps.length) {
      pf.nextCp++;
      if (pf.nextCp < m.cps.length) pathSay(g, "已通过检查点 " + pf.nextCp + "，下一目标是检查点 " + (pf.nextCp + 1) + "。", "var(--cyan)");
      else pathSay(g, "检查点全部通过，现在前往终点 E。", "var(--green)");
    } else pathSay(g, "路径已延伸；步数越接近理论最优越好。", "var(--muted)");
    pathUpdateUI(g);
    if (r === m.end[0] && c === m.end[1] && pf.nextCp === m.cps.length) pathSolve(g, runId);
  }
  function pathUndo(g, runId) {
    const pf = g.pf; if (!g.alive || !pf || pf.locked || pf.runId !== runId || pf.path.length <= 1) return;
    pf.path.pop();
    pf.nextCp = pf.map.cps.filter(cp => pf.path.some(p => p[0] === cp[0] && p[1] === cp[1])).length;
    pathUpdateUI(g); pathSay(g, "已撤回上一步。");
  }
  function pathReset(g, runId) {
    const pf = g.pf; if (!g.alive || !pf || pf.locked || pf.runId !== runId) return;
    pf.path = [pf.map.start]; pf.nextCp = 0; pathUpdateUI(g); pathSay(g, "已重置本图，计时继续进行。");
  }
  function pathSolve(g, runId) {
    const pf = g.pf, body = $("#gameBody", gameRoot);
    stopQuestionTimers(g); pf.locked = true;
    const elapsed = Math.min(90, (performance.now() - pf.roundStart) / 1000);
    const steps = pf.path.length - 1, opt = pf.map.optimal;
    pf.times.push(elapsed); pf.solved++;
    const value = Math.min(1, opt / Math.max(1, steps)) * Math.max(0.76, 1 - 0.22 * elapsed / 90);
    pf.values.push(value);
    $("#gameStatus", gameRoot).textContent = "完成 · " + steps + " 步";
    $("#gameStatus", gameRoot).style.color = "var(--green)";
    pathSay(g, "抵达终点！用了 " + steps + " 步，最优 " + opt + " 步，用时 " + elapsed.toFixed(1) + " 秒。", "var(--green)");
    const bar = $("#pathProgress", body); if (bar) bar.style.width = (value * 100) + "%";
    gTimeout(g, () => { if (g.alive && g.pf && g.pf.runId === runId) pathNextMap(g); }, 980);
  }
  function pathTimeout(g, runId) {
    const pf = g.pf; if (!g.alive || !pf || pf.locked || pf.runId !== runId) return;
    stopQuestionTimers(g); pf.locked = true; pf.times.push(90); pf.values.push(0);
    $("#gameStatus", gameRoot).textContent = "本图超时"; $("#gameStatus", gameRoot).style.color = "var(--red)";
    pathSay(g, "90 秒已到，本图记为未完成。", "var(--red)");
    gTimeout(g, () => { if (g.alive && g.pf && g.pf.runId === runId) pathNextMap(g); }, 950);
  }
  function pathNextMap(g) {
    if (!g || !g.alive || !g.pf) return;
    const pf = g.pf; pf.idx++;
    if (pf.idx >= pf.maps.length) {
      const n = pf.maps.length;
      finishGame(g, 100 * pf.values.reduce((a, b) => a + b, 0) / n, 100 * pf.solved / n,
        "完成 " + pf.solved + " / " + n + " 张地图", { questions: n, solved: pf.solved, avg_time: Math.round(pf.times.reduce((a, b) => a + b, 0) / n * 10) / 10 });
    } else pathStartMap(g);
  }

  window.__IQ = { openGame, closeGameSilent, startTest, getGame: () => game };

  function runSelfTest() {
    const lines = [], check = (ok, label) => { lines.push((ok ? "PASS " : "FAIL ") + label); if (!ok) throw new Error(label); };
    try {
      check(D.GAMES.length === 10, "10 games catalog");
      check(D.TEST_PLAN.reduce((s, p) => s + p.weight, 0) === 1, "test weights sum to 1");
      check(D.NUMBER_SEQUENCE.length === 5 && D.VERBAL.length === 5 && D.DEDUCTION.length === 4 && D.SYMBOL_MATH.length === 4, "question banks");
      for (let t = 0; t < 40; t++) {
        const n = t < 20 ? 3 : 4, q = D.makeMatrix(n);
        const keys = q.options.map(D.cellKey);
        check(q.options.length === 4 && new Set(keys).size === 4, "matrix option uniqueness " + t);
        const full = q.matrix.map(row => row.slice()); full[n - 1][n - 1] = q.options[q.answer];
        for (const attr of ["shape", "color", "count"]) {
          for (const row of full) if (new Set(row.map(c => c[attr])).size !== n) throw new Error("matrix row latin");
          for (let c = 0; c < n; c++) if (new Set(full.map(row => row[c][attr])).size !== n) throw new Error("matrix col latin");
        }
      }
      lines.push("PASS matrix generators (40)");
      const rotKey = p => p.map(x => x.join(",")).sort().join(";");
      for (let t = 0; t < 50; t++) {
        const q = D.makeRotation();
        check(q.options.length === 4 && new Set(q.options.map(rotKey)).size === 4 && q.answer >= 0 && q.answer < 4, "rotation uniqueness " + t);
      }
      lines.push("PASS rotation generators (50)");
      for (let t = 0; t < 16; t++) {
        const size = t % 2 ? 6 : 7, m = D.makePathMap(size);
        const d = D.pathBFS(m.start, m.end, m.cps, m.obstacles, size);
        check(d === m.optimal && d !== null, "pathfinder BFS " + t);
      }
      lines.push("PASS pathfinder maps (16)");
      check(D.estimateIQ(100) === 140 && D.estimateIQ(0) === 67 && D.scoreRank(92)[0] === "超凡", "IQ and rank mapping");
      check(D.GAME_BY_ID.pathfinder !== undefined && D.GAME_BY_ID.stroop_switch.name === "色词切换", "catalog lookup");
      lines.push("", "ALL_TESTS_PASSED");
    } catch (err) { lines.push("", "SELF_TEST_FAILED: " + err.message); }
    screen.innerHTML = '<pre class="selftest" id="selftest">' + esc(lines.join("\n")) + '</pre>';
    document.body.dataset.selftest = lines[lines.length - 1];
  }

  function init() {
    if (new URLSearchParams(location.search).has("selftest")) { runSelfTest(); return; }
    initCocoBridge();
    renderHome();
    if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }
  init();
})();
