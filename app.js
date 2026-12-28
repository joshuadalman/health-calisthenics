(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[m]));

  let STATE = null;
  let ACTIVE_TAB = "today";
  let SELECTED_DAY_IDX = null;
  const FS_DRAFT_KEY = "dp_freestyle_draft_v21";

  // Build Workout UI State
  let BW_UNIT = "reps"; // reps | sec | mi
  let BW_SAVED_SELECTED = "";
  let BW_OPEN_ADD_SET = null;

  // Walk / Run Builder UI State
  let WR_BUILDER_MODE = "simple"; // simple | blocks | intervals
  let WR_SIMPLE_KIND = "walk"; // walk | run
  let WR_SIMPLE_MILES = "2.0";
  let WR_BLOCKS_DRAFT = [
    { kind: "run", miles: 2.0 },
    { kind: "walk", miles: 1.0 },
    { kind: "run", miles: 2.0 }
  ];
  let WR_INT_RUN = "5:00";
  let WR_INT_WALK = "2:00";
  let WR_INT_SETS = 10;

  // Us Tab (Forest + Month Calendar) State
  const _now = new Date();
  let CAL_YEAR = _now.getFullYear();
  let CAL_MONTH = _now.getMonth(); // 0..11
  let CAL_SELECTED_ISO = null;
  let FOREST_FRAME = 0;
  let FOREST_TIMER = null;

  const DAY_SHORTS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const DAY_LONGS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // ==================== HELPERS ====================
  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function addDaysIso(iso, n) {
    const d = new Date(`${iso}T12:00:00`);
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function fmtLongDate(iso) {
    return new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  }

  function fmtClock(sec) {
    const s = Math.max(0, Math.round(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function fmtPace(miles, sec) {
    if (!miles || miles < 0.05 || !sec) return "--:--";
    const paceSec = Math.round(sec / miles);
    return `${Math.floor(paceSec / 60)}:${String(paceSec % 60).padStart(2, "0")} /mi`;
  }

  function parseMinSec(str, fallback = 120) {
    const s = String(str || "").trim();
    if (!s) return fallback;
    if (s.includes(":")) {
      const [m, sec] = s.split(":").map(Number);
      return Math.max(5, (m || 0) * 60 + (sec || 0));
    }
    const n = Number(s);
    return Number.isFinite(n) && n > 0 ? Math.round(n * 60) : fallback;
  }

  function bwUid(prefix = "bw") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function isTimedExerciseName(name) {
    const l = String(name || "").toLowerCase();
    return l.includes("(sec)") || l.includes("plank") || l.includes("hang") || l.includes("hold") || l.includes("wall sit");
  }

  function getItemUnit(it) {
    if (!it) return "reps";
    if (it.unit === "sec" || it.unit === "mi" || it.unit === "reps") return it.unit;
    return isTimedExerciseName(it.name) ? "sec" : "reps";
  }

  function guessMoveCategory(name) {
    const l = String(name || "").toLowerCase();
    if (l.includes("pull") || l.includes("chin") || l.includes("row") || l.includes("lat")) return "pull";
    if (l.includes("squat") || l.includes("lunge") || l.includes("calf") || l.includes("leg") || l.includes("bridge") || l.includes("walk") || l.includes("run")) return "legs";
    if (l.includes("plank") || l.includes("sit-up") || l.includes("situp") || l.includes("crunch") || l.includes("core") || l.includes("ab") || l.includes("hollow")) return "core";
    if (l.includes("curl") || l.includes("tricep") || l.includes("bicep")) return "arms";
    return "push";
  }

  function calcDailyCreditForMove(exName, reps, dailyMove) {
    const l = String(exName || "").toLowerCase();
    if (dailyMove === "squats") return l.includes("squat") ? reps : 0;
    if (dailyMove === "pullups") return (l.includes("pull-up") || l.includes("pullup") || l.includes("chin-up") || l.includes("chinup")) ? reps : 0;
    if (dailyMove === "situps") return (l.includes("sit-up") || l.includes("situp") || l.includes("crunch")) ? reps : 0;
    if (l.includes("step-back burpee") || l.includes("step back burpee") || l.includes("no push-up") || l.includes("no pushup") || l.includes("half burpee")) return 0;
    if (l.includes("navy seal") || l.includes("3-push-up") || l.includes("3 push-up") || l.includes("3-pushup") || l.includes("3-pump") || l.includes("3 pump")) return reps * 3;
    if (l.includes("2-push-up") || l.includes("2 push-up") || l.includes("2-pushup") || l.includes("2-pump") || l.includes("2 pump")) return reps * 2;
    if (l.includes("push-up") || l.includes("pushup") || l.includes("burpee") || l.includes("bodybuilder")) return reps;
    return 0;
  }

  let toastTimer = null;
  function showToast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  let AUDIO_CTX = null;
  function playTone(freq = 840, durationMs = 120, count = 1) {
    if (STATE?.settings && STATE.settings.audio_cues === false) return;
    try {
      if (!AUDIO_CTX) AUDIO_CTX = new (window.AudioContext || window.webkitAudioContext)();
      if (AUDIO_CTX.state === "suspended") AUDIO_CTX.resume();
      for (let i = 0; i < count; i++) {
        const osc = AUDIO_CTX.createOscillator();
        const gain = AUDIO_CTX.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = AUDIO_CTX.currentTime + i * ((durationMs + 70) / 1000);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + durationMs / 1000);
        osc.connect(gain);
        gain.connect(AUDIO_CTX.destination);
        osc.start(start);
        osc.stop(start + durationMs / 1000 + 0.02);
      }
    } catch {}
  }

  function speakCue(text) {
    if (!$("chkRunVoice")?.checked) return;
    if (STATE?.settings && STATE.settings.voice_cues === false) return;
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.02;
        window.speechSynthesis.speak(u);
      }
    } catch {}
  }

  function openModal(id) { $(id)?.classList.add("open"); }
  function closeModal(id) { $(id)?.classList.remove("open"); }
  window.closeModal = closeModal;

  async function api(url, method = "GET", body = null) {
    const forceOffline = window.location.protocol === "file:" || window.location.hostname.endsWith("github.io");
    if (forceOffline && window.OfflineAPI) {
      return window.OfflineAPI.request(url, method, body);
    }
    try {
      const opts = { method, headers: { "Content-Type": "application/json" } };
      if (body !== null) opts.body = JSON.stringify(body);
      const res = await fetch(url, opts);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (window.OfflineAPI) return window.OfflineAPI.request(url, method, body);
      throw err;
    }
  }

  function switchTab(tab) {
    const main = tab === "run" ? "run" : tab === "us" ? "us" : tab === "settings" ? "settings" : "today";
    ACTIVE_TAB = main;
    document.querySelectorAll(".nav-btn, .dock-btn, .settings-gear-btn").forEach((x) => {
      x.classList.toggle("active", x.dataset.tab === main);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${main}`);
    });
    if (main === "us") {
      renderUsTab();
      if (STATE?.settings?.show_forest_anim !== false) startForestAnim();
      else stopForestAnim();
    } else {
      stopForestAnim();
    }
  }
  window.switchTab = switchTab;

  // ==================== HIDDEN ON-DEMAND COUNTDOWN (ONLY WHEN ⏱ TAPPED ON TIMED ROW) ====================
  const INLINE_HOLD_TIMER = {
    phase: "idle",
    targetSec: 30,
    elapsedMs: 0,
    prepLeft: 0,
    startedAt: 0,
    lastBeepSec: -1,
    intervalId: null,
    linkedIso: null,
    linkedSetIdx: 0,
    linkedExIdx: null,
    linkedName: ""
  };

  function stopHoldTimerLoop() {
    if (INLINE_HOLD_TIMER.intervalId) {
      clearInterval(INLINE_HOLD_TIMER.intervalId);
      INLINE_HOLD_TIMER.intervalId = null;
    }
  }

  function renderHoldTimerStrip() {
    const el = $("holdTimerStrip");
    if (!el) return;
    el.classList.remove("is-prep", "is-running", "is-done");
    if (INLINE_HOLD_TIMER.phase === "idle") {
      el.style.display = "none";
      el.innerHTML = "";
      return;
    }
    el.style.display = "flex";
    const title = INLINE_HOLD_TIMER.linkedName || `${INLINE_HOLD_TIMER.targetSec}s`;

    if (INLINE_HOLD_TIMER.phase === "prep") {
      el.classList.add("is-prep");
      el.innerHTML = `
        <div class="row" style="gap:10px;align-items:center;">
          <span class="hold-timer-label">Get Ready · ${esc(title)}</span>
          <span class="hold-timer-clock num" id="holdTimerClockVal">${INLINE_HOLD_TIMER.prepLeft}</span>
        </div>
        <div class="hold-timer-btns">
          <button class="btn btn-sm btn-green" type="button" onclick="window._skipHoldPrep()">Go Now</button>
          <button class="btn btn-ghost btn-sm" type="button" onclick="window._resetHoldTimer()">Cancel</button>
        </div>`;
      return;
    }

    const elapsedSec = INLINE_HOLD_TIMER.elapsedMs / 1000;
    const displaySec = Math.max(0, Math.ceil(INLINE_HOLD_TIMER.targetSec - elapsedSec));
    if (INLINE_HOLD_TIMER.phase === "running") el.classList.add("is-running");
    if (INLINE_HOLD_TIMER.phase === "done") el.classList.add("is-done");

    const phaseLabel = INLINE_HOLD_TIMER.phase === "done"
      ? `DONE ✓ · ${title}`
      : INLINE_HOLD_TIMER.phase === "paused"
        ? `PAUSED · ${title}`
        : `TIMER · ${title}`;

    const canCheck = INLINE_HOLD_TIMER.linkedIso && INLINE_HOLD_TIMER.linkedExIdx !== null && Math.round(elapsedSec) >= 1;
    const logSecs = Math.max(1, Math.round(elapsedSec));

    el.innerHTML = `
      <div class="row" style="gap:12px;align-items:center;">
        <div>
          <div class="hold-timer-label">${esc(phaseLabel)}</div>
          <div class="hold-timer-clock num" id="holdTimerClockVal">${fmtClock(displaySec)}</div>
        </div>
      </div>
      <div class="hold-timer-btns">
        ${INLINE_HOLD_TIMER.phase === "running"
          ? `<button class="btn btn-sm btn-amber" type="button" onclick="window._pauseHoldTimer()">Pause</button>`
          : INLINE_HOLD_TIMER.phase === "paused"
            ? `<button class="btn btn-sm btn-green" type="button" onclick="window._resumeHoldTimer()">Resume</button>`
            : `<button class="btn btn-sm btn-green" type="button" onclick="window._restartHoldTimer()">Again</button>`}
        ${canCheck && INLINE_HOLD_TIMER.phase !== "done"
          ? `<button class="btn btn-sm btn-green" type="button" onclick="window._stopAndLogHold()">Done (${logSecs}s)</button>`
          : ""}
        <button class="btn btn-ghost btn-sm" type="button" onclick="window._resetHoldTimer()">Close</button>
      </div>`;
  }

  function completeTimedExerciseItem(iso, setIdx, exIdx, actualSecs) {
    if (!iso || exIdx === null || exIdx === undefined) return;
    const draft = getDraft(iso);
    const ex = draft.sets[setIdx]?.items?.[exIdx];
    if (!ex) return;
    if (!draft.startedAt) draft.startedAt = Date.now();
    ex.done = true;
    if (actualSecs > 0) ex.amount = actualSecs;
    setDraft(iso, draft);
    renderToday();
    showToast(`${ex.name} (${ex.amount}s) checked off ✓`);
  }

  function tickHoldTimer() {
    const now = Date.now();
    if (INLINE_HOLD_TIMER.phase === "prep") {
      const left = Math.ceil((INLINE_HOLD_TIMER.startedAt - now) / 1000);
      if (left <= 0) {
        INLINE_HOLD_TIMER.phase = "running";
        INLINE_HOLD_TIMER.startedAt = now;
        INLINE_HOLD_TIMER.elapsedMs = 0;
        INLINE_HOLD_TIMER.lastBeepSec = -1;
        playTone(980, 220, 1);
        renderHoldTimerStrip();
        return;
      }
      if (left !== INLINE_HOLD_TIMER.prepLeft) {
        INLINE_HOLD_TIMER.prepLeft = left;
        playTone(540, 90, 1);
        const clk = $("holdTimerClockVal");
        if (clk) clk.textContent = String(left);
        else renderHoldTimerStrip();
      }
      return;
    }

    if (INLINE_HOLD_TIMER.phase !== "running") return;
    INLINE_HOLD_TIMER.elapsedMs = now - INLINE_HOLD_TIMER.startedAt;
    const elapsedSec = INLINE_HOLD_TIMER.elapsedMs / 1000;
    const rem = Math.max(0, Math.ceil(INLINE_HOLD_TIMER.targetSec - elapsedSec));
    if (rem <= 3 && rem > 0 && rem !== INLINE_HOLD_TIMER.lastBeepSec) {
      INLINE_HOLD_TIMER.lastBeepSec = rem;
      playTone(620, 80, 1);
    }
    if (rem <= 0) {
      stopHoldTimerLoop();
      INLINE_HOLD_TIMER.phase = "done";
      INLINE_HOLD_TIMER.elapsedMs = INLINE_HOLD_TIMER.targetSec * 1000;
      playTone(1040, 180, 3);
      completeTimedExerciseItem(INLINE_HOLD_TIMER.linkedIso, INLINE_HOLD_TIMER.linkedSetIdx, INLINE_HOLD_TIMER.linkedExIdx, INLINE_HOLD_TIMER.targetSec);
      renderHoldTimerStrip();
      return;
    }
    const clk = $("holdTimerClockVal");
    if (clk) clk.textContent = fmtClock(rem);
  }

  window._startHoldTimer = (sec = 30, iso = null, setIdx = 0, exIdx = null, name = "") => {
    stopHoldTimerLoop();
    INLINE_HOLD_TIMER.targetSec = Math.max(5, Math.min(600, Number(sec) || 30));
    INLINE_HOLD_TIMER.elapsedMs = 0;
    INLINE_HOLD_TIMER.linkedIso = iso;
    INLINE_HOLD_TIMER.linkedSetIdx = Number(setIdx) || 0;
    INLINE_HOLD_TIMER.linkedExIdx = exIdx;
    INLINE_HOLD_TIMER.linkedName = name || "";
    INLINE_HOLD_TIMER.phase = "prep";
    INLINE_HOLD_TIMER.prepLeft = 3;
    INLINE_HOLD_TIMER.startedAt = Date.now() + 3000;
    INLINE_HOLD_TIMER.lastBeepSec = -1;
    playTone(540, 90, 1);
    renderHoldTimerStrip();
    INLINE_HOLD_TIMER.intervalId = setInterval(tickHoldTimer, 200);
  };
  window._skipHoldPrep = () => {
    if (INLINE_HOLD_TIMER.phase !== "prep") return;
    INLINE_HOLD_TIMER.phase = "running";
    INLINE_HOLD_TIMER.startedAt = Date.now();
    INLINE_HOLD_TIMER.elapsedMs = 0;
    playTone(980, 220, 1);
    renderHoldTimerStrip();
  };
  window._pauseHoldTimer = () => {
    if (INLINE_HOLD_TIMER.phase !== "running") return;
    INLINE_HOLD_TIMER.elapsedMs = Date.now() - INLINE_HOLD_TIMER.startedAt;
    INLINE_HOLD_TIMER.phase = "paused";
    stopHoldTimerLoop();
    renderHoldTimerStrip();
  };
  window._resumeHoldTimer = () => {
    if (INLINE_HOLD_TIMER.phase !== "paused") return;
    INLINE_HOLD_TIMER.startedAt = Date.now() - INLINE_HOLD_TIMER.elapsedMs;
    INLINE_HOLD_TIMER.phase = "running";
    renderHoldTimerStrip();
    INLINE_HOLD_TIMER.intervalId = setInterval(tickHoldTimer, 200);
  };
  window._restartHoldTimer = () => {
    window._startHoldTimer(INLINE_HOLD_TIMER.targetSec, INLINE_HOLD_TIMER.linkedIso, INLINE_HOLD_TIMER.linkedSetIdx, INLINE_HOLD_TIMER.linkedExIdx, INLINE_HOLD_TIMER.linkedName);
  };
  window._stopAndLogHold = () => {
    if (INLINE_HOLD_TIMER.phase === "running") INLINE_HOLD_TIMER.elapsedMs = Date.now() - INLINE_HOLD_TIMER.startedAt;
    stopHoldTimerLoop();
    const secs = Math.max(1, Math.round(INLINE_HOLD_TIMER.elapsedMs / 1000));
    completeTimedExerciseItem(INLINE_HOLD_TIMER.linkedIso, INLINE_HOLD_TIMER.linkedSetIdx, INLINE_HOLD_TIMER.linkedExIdx, secs);
    INLINE_HOLD_TIMER.phase = "idle";
    renderHoldTimerStrip();
  };
  window._resetHoldTimer = () => {
    stopHoldTimerLoop();
    INLINE_HOLD_TIMER.phase = "idle";
    INLINE_HOLD_TIMER.elapsedMs = 0;
    INLINE_HOLD_TIMER.linkedIso = null;
    INLINE_HOLD_TIMER.linkedExIdx = null;
    INLINE_HOLD_TIMER.linkedName = "";
    renderHoldTimerStrip();
  };

  // ==================== BUILD WORKOUT DRAFT STORAGE ====================
  function loadAllDrafts() {
    try {
      const raw = localStorage.getItem(FS_DRAFT_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch { return {}; }
  }
  function saveAllDrafts(all) {
    try { localStorage.setItem(FS_DRAFT_KEY, JSON.stringify(all)); } catch {}
  }
  function normalizeDraft(d) {
    if (d && Array.isArray(d.sets)) {
      const sets = d.sets.map((st, idx) => ({
        id: st.id || `set_${idx + 1}`,
        items: Array.isArray(st.items)
          ? st.items.map((it) => {
              const u = getItemUnit(it);
              const rawAmt = Number(it.amount || it.repsPerSet || (u === "mi" ? 1 : u === "sec" ? 30 : 10));
              return {
                id: it.id || bwUid("ex"),
                name: String(it.name || "Exercise"),
                category: it.category || guessMoveCategory(it.name),
                unit: u,
                amount: u === "mi" ? Math.max(0.1, Number(rawAmt.toFixed(2))) : Math.max(1, Math.round(rawAmt)),
                done: Boolean(it.done)
              };
            })
          : []
      }));
      return { title: String(d.title || ""), description: String(d.description || ""), startedAt: d.startedAt || null, sets };
    }
    if (d && Array.isArray(d.items) && d.items.length) {
      return {
        title: String(d.title || ""),
        description: "",
        startedAt: d.startedAt || null,
        sets: [{
          id: "set_1",
          items: d.items.map((it) => ({
            id: bwUid("ex"),
            name: String(it.name || "Exercise"),
            category: it.category || guessMoveCategory(it.name),
            unit: getItemUnit(it),
            amount: Math.max(1, Number(it.repsPerSet || 10)),
            done: Array.isArray(it.sets) && it.sets.length > 0
          }))
        }]
      };
    }
    return { title: "", description: "", startedAt: null, sets: [] };
  }
  function getDraft(iso) {
    return normalizeDraft(loadAllDrafts()[iso]);
  }
  function setDraft(iso, draft) {
    const all = loadAllDrafts();
    if (!draft) {
      delete all[iso];
    } else {
      const norm = normalizeDraft(draft);
      const hasAny = norm.title || norm.sets.length > 0;
      if (!hasAny) delete all[iso];
      else all[iso] = norm;
    }
    saveAllDrafts(all);
  }

  // ==================== TAB 1: WORKOUT (WEEK STRIP + BUILD WORKOUT) ====================
  window._selectMissionDay = (dayIdx) => {
    SELECTED_DAY_IDX = Number(dayIdx);
    BW_OPEN_ADD_SET = null;
    renderToday();
  };

  function renderToday() {
    const s = STATE.stats || {};
    const wkText = `${s.weekly_sessions_count || 0} / ${s.weekly_goal || 4} wk`;
    if ($("weeklyGoalBadgeFs")) $("weeklyGoalBadgeFs").textContent = wkText;

    const todayWd = Number(s.today_weekday ?? ((new Date().getDay() + 6) % 7));
    if (SELECTED_DAY_IDX === null) SELECTED_DAY_IDX = todayWd;
    const mondayStr = s.week_monday || addDaysIso(todayISO(), -todayWd);

    const allDrafts = loadAllDrafts();
    const sessionsByDate = {};
    for (const sess of (STATE.sessions || [])) {
      if (!sess.session_date) continue;
      if (!sessionsByDate[sess.session_date]) sessionsByDate[sess.session_date] = [];
      sessionsByDate[sess.session_date].push(sess);
    }
    const runsByDate = {};
    for (const rl of (STATE.run_logs || [])) {
      if (!rl.run_date) continue;
      if (!runsByDate[rl.run_date]) runsByDate[rl.run_date] = [];
      runsByDate[rl.run_date].push(rl);
    }

    if ($("missionWeekStrip")) {
      $("missionWeekStrip").innerHTML = DAY_SHORTS.map((short, idx) => {
        const iso = addDaysIso(mondayStr, idx);
        const daySessions = sessionsByDate[iso] || [];
        const dayRuns = runsByDate[iso] || [];
        const dayReps = daySessions.reduce((a, x) => a + Number(x.total_reps || 0), 0);
        const dayMiles = dayRuns.reduce((a, x) => a + Number(x.miles || 0), 0);
        const isDone = daySessions.length > 0 || dayRuns.length > 0;
        const isSelected = idx === SELECTED_DAY_IDX;

        const dayDraft = allDrafts[iso] ? normalizeDraft(allDrafts[iso]) : null;
        const hasChecked = Boolean(dayDraft && dayDraft.sets.some((st) => st.items.some((it) => it.done)));
        const hasBuilt = Boolean(dayDraft && dayDraft.sets.some((st) => st.items.length > 0));

        let tag = "Open";
        if (isDone) {
          if (dayMiles > 0 && dayReps > 0) tag = `${dayMiles.toFixed(1)}mi + ${dayReps}`;
          else if (dayMiles > 0) tag = `${dayMiles.toFixed(1)} mi`;
          else if (dayReps > 0) tag = `${dayReps} reps`;
          else tag = "Done";
        } else if (hasChecked) {
          tag = "In Progress";
        } else if (hasBuilt) {
          tag = "Built";
        }

        const kindCls = isDone ? "day-train" : (hasChecked || hasBuilt) ? "day-core" : "day-rest";
        return `
          <div class="week-col ${isSelected ? "is-selected" : ""} ${isDone ? "is-done" : ""}">
            <div class="week-col-head"><span>${esc(short)}</span></div>
            <button type="button" class="week-day ${kindCls} ${isSelected ? "is-selected" : ""} ${isDone ? "is-done" : ""}" onclick="window._selectMissionDay(${idx})" title="${esc(short)}: ${esc(tag)}">
              <div class="week-day-tag">${esc(tag)}</div>
              ${isDone ? `<span class="week-done-check">✓</span>` : ""}
            </button>
          </div>`;
      }).join("");
    }

    if (!$("missionTodayBar")) return;
    const chosenIdx = SELECTED_DAY_IDX;
    const isToday = chosenIdx === todayWd;
    const chosenIso = addDaysIso(mondayStr, chosenIdx);
    const dayLabel = DAY_LONGS[chosenIdx] || "TODAY";
    const dayShort = DAY_SHORTS[chosenIdx] || "Day";

    const draft = getDraft(chosenIso);
    const loggedSessions = sessionsByDate[chosenIso] || [];
    const loggedRuns = runsByDate[chosenIso] || [];
    const savedWorkouts = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts : [];

    const allItems = draft.sets.flatMap((st) => st.items || []);
    const checkedCount = allItems.filter((it) => it.done).length;
    const totalItemsCount = allItems.length;
    const checkedReps = allItems.reduce((a, it) => a + (it.done && getItemUnit(it) === "reps" ? Number(it.amount || 0) : 0), 0);
    const checkedSecs = allItems.reduce((a, it) => a + (it.done && getItemUnit(it) === "sec" ? Number(it.amount || 0) : 0), 0);
    const checkedMiles = allItems.reduce((a, it) => a + (it.done && getItemUnit(it) === "mi" ? Number(it.amount || 0) : 0), 0);
    const hasBuiltExercises = totalItemsCount > 0;

    const summaryParts = [`${checkedCount} / ${totalItemsCount} checked`];
    if (checkedReps > 0) summaryParts.push(`${checkedReps} reps`);
    if (checkedSecs > 0) summaryParts.push(`${checkedSecs}s`);
    if (checkedMiles > 0) summaryParts.push(`${checkedMiles.toFixed(1)} mi`);

    const loggedHtml = (loggedSessions.length || loggedRuns.length) ? `
      <div class="fs-logged-box">
        <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--green);">Logged on ${esc(dayLabel)} ✓</div>
        ${loggedRuns.map((rl) => `
          <div class="fs-logged-item">
            <div><strong>${esc(rl.preset_name || "Walk / Run")}</strong> · <span class="num">${Number(rl.miles || 0).toFixed(2)} mi · ${fmtClock(rl.duration_sec)}</span></div>
            <button class="btn btn-ghost btn-sm" type="button" onclick="window._deleteItem('run_logs','${esc(rl.id)}')">Undo</button>
          </div>`).join("")}
        ${loggedSessions.map((ls) => `
          <div class="fs-logged-item">
            <div><strong>${esc(ls.template_name)}</strong> · <span class="num">${Number(ls.total_reps || 0)} total</span></div>
            <button class="btn btn-ghost btn-sm" type="button" onclick="window._deleteFreestyleSession('${esc(ls.id)}')">Undo</button>
          </div>`).join("")}
      </div>` : "";

    // Saved Workouts Dropdown (your own saved builds — works for Home OR Gym!)
    const selectedSaved = savedWorkouts.find((w) => w.id === BW_SAVED_SELECTED) || savedWorkouts[0] || null;
    if (selectedSaved) BW_SAVED_SELECTED = selectedSaved.id;

    const savedDropdownHtml = savedWorkouts.length ? `
      <div class="bw-prebuilt-picker">
        <div class="row-between" style="align-items:center;">
          <span style="font-size:0.72rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted);">My Saved Workouts</span>
          <span style="font-size:0.72rem;color:var(--muted);">${savedWorkouts.length} saved</span>
        </div>
        <div class="bw-prebuilt-row">
          <select id="bwSavedSelect" class="bw-prebuilt-select" aria-label="Pick a saved workout" onchange="window._bwPickSaved(this.value)">
            ${savedWorkouts.map((w) => {
              const cnt = Array.isArray(w.sets) ? w.sets.length : 1;
              return `<option value="${esc(w.id)}" ${selectedSaved?.id === w.id ? "selected" : ""}>${esc(w.name)} (${cnt} ${cnt === 1 ? "set" : "sets"})</option>`;
            }).join("")}
          </select>
          <button class="btn btn-green btn-sm" type="button" onclick="window._fsLoadSavedWorkout('${esc(chosenIso)}','${esc(selectedSaved.id)}')">Load</button>
          <button class="btn btn-ghost btn-sm" type="button" title="Delete saved workout" onclick="window._fsDeleteSavedWorkout('${esc(selectedSaved.id)}')">✕</button>
        </div>
        ${selectedSaved?.description ? `<p class="bw-prebuilt-desc">${esc(selectedSaved.description)}</p>` : ""}
      </div>` : "";

    const renderExRow = (ex, sIdx, eIdx) => {
      const u = getItemUnit(ex);
      const step = u === "mi" ? "0.25" : "1";
      const min = u === "mi" ? "0.1" : "1";
      const unitLbl = u === "sec" ? "sec" : u === "mi" ? "mi" : "reps";
      return `
        <div class="bw-ex-row ${ex.done ? "is-done" : ""}">
          <div class="bw-ex-left" onclick="window._bwToggleEx('${esc(chosenIso)}',${sIdx},${eIdx})">
            <button type="button" class="bw-check-btn ${ex.done ? "checked" : ""}" aria-label="Mark ${esc(ex.name)} ${ex.done ? "not done" : "done"}">${ex.done ? "✓" : ""}</button>
            <span class="bw-ex-name">${esc(ex.name)}</span>
          </div>
          <div class="bw-ex-right">
            <input type="number" class="bw-amt-input" min="${min}" max="600" step="${step}" value="${Number(ex.amount || 10)}" onchange="window._bwSetAmount('${esc(chosenIso)}',${sIdx},${eIdx},this.value)" />
            <button type="button" class="bw-unit-pill" onclick="window._bwCycleUnit('${esc(chosenIso)}',${sIdx},${eIdx})" title="Tap to switch reps / sec / mi">${unitLbl}</button>
            ${u === "sec" ? `<button type="button" class="btn btn-sm" onclick="window._startHoldTimer(${Number(ex.amount || 30)},'${esc(chosenIso)}',${sIdx},${eIdx},'${esc(ex.name)}')" title="Start countdown">⏱</button>` : ""}
            ${u === "mi" ? `<button type="button" class="btn btn-green btn-sm" onclick="window._bwLaunchGps('${esc(chosenIso)}',${sIdx},${eIdx})" title="Track with GPS">▶ GPS</button>` : ""}
            <button type="button" class="bw-del-btn" onclick="window._bwRemoveEx('${esc(chosenIso)}',${sIdx},${eIdx})" title="Remove">✕</button>
          </div>
        </div>`;
    };

    const renderInlineAddForm = (sIdx) => `
      <div class="bw-inline-add">
        <input type="text" id="bwExName" class="bw-input-full" placeholder="Any exercise (e.g. Air Squats, Bench 135lb, Plank, Walk)" onkeydown="if(event.key==='Enter'){event.preventDefault();window._bwAddExerciseToSet('${esc(chosenIso)}',${sIdx});}" />
        <div class="bw-simple-add-row">
          <input type="number" id="bwExAmt" class="num" min="${BW_UNIT === "mi" ? "0.1" : "1"}" max="600" step="${BW_UNIT === "mi" ? "0.25" : "1"}" value="${BW_UNIT === "sec" ? 30 : BW_UNIT === "mi" ? 2 : 10}" aria-label="Amount" />
          <div class="bw-unit-seg" id="bwUnitSeg">
            <button type="button" class="bw-unit-seg-btn ${BW_UNIT === "reps" ? "active" : ""}" data-u="reps" onclick="window._bwSetUnit('reps')">Reps</button>
            <button type="button" class="bw-unit-seg-btn ${BW_UNIT === "sec" ? "active" : ""}" data-u="sec" onclick="window._bwSetUnit('sec')">Secs</button>
            <button type="button" class="bw-unit-seg-btn ${BW_UNIT === "mi" ? "active" : ""}" data-u="mi" onclick="window._bwSetUnit('mi')">Miles</button>
          </div>
          <button class="btn btn-green bw-add-go-btn" type="button" onclick="window._bwAddExerciseToSet('${esc(chosenIso)}',${sIdx})">+ Add</button>
        </div>
      </div>`;

    const setsHtml = `
      ${draft.sets.length ? `
        <div class="bw-set-list">
          ${draft.sets.map((st, sIdx) => {
            const items = st.items || [];
            const doneCnt = items.filter((x) => x.done).length;
            const isComplete = items.length > 0 && doneCnt === items.length;
            const isAddOpen = BW_OPEN_ADD_SET === sIdx;
            return `
              <div class="bw-set-card ${isComplete ? "is-complete" : ""}">
                <div class="bw-set-head">
                  <div class="bw-set-title-group">
                    <span class="bw-set-title">Set ${sIdx + 1}</span>
                    ${items.length ? `<span class="bw-set-count num">${doneCnt} / ${items.length}</span>` : ""}
                  </div>
                  <div class="bw-set-actions">
                    <button class="btn btn-sm ${isAddOpen ? "btn-green" : ""}" type="button" onclick="window._bwToggleInlineAdd(${sIdx})">${isAddOpen ? "Done" : "+ Exercise"}</button>
                    ${items.length ? `<button class="btn btn-sm" type="button" onclick="window._bwDuplicateSet('${esc(chosenIso)}',${sIdx})" title="Insert copy right below Set ${sIdx + 1}">Duplicate</button>` : ""}
                    <button class="btn btn-ghost btn-sm" type="button" onclick="window._bwDeleteSet('${esc(chosenIso)}',${sIdx})" title="Delete Set ${sIdx + 1}">✕</button>
                  </div>
                </div>
                ${items.length ? `<div class="bw-ex-rows">${items.map((ex, eIdx) => renderExRow(ex, sIdx, eIdx)).join("")}</div>` : ""}
                ${isAddOpen ? renderInlineAddForm(sIdx) : ""}
              </div>`;
          }).join("")}
        </div>` : `<p style="margin:0;font-size:0.86rem;color:var(--muted);">Tap <strong>+ Add Set 1</strong> to build a workout (home, gym, or walk/run) — or load one from My Saved Workouts.</p>`}
      <button class="btn" style="width:100%;" type="button" onclick="window._bwAddSet('${esc(chosenIso)}')">+ Add Set ${draft.sets.length + 1}</button>`;

    const footerHtml = hasBuiltExercises ? `
      <div class="fs-summary-footer">
        <div class="num" style="font-size:0.88rem;font-weight:800;"><span style="color:var(--green);">${esc(summaryParts.join(" · "))}</span></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm" type="button" onclick="window._fsSaveWorkoutTemplate('${esc(chosenIso)}')">Save Workout</button>
          <button class="btn btn-ghost btn-sm" type="button" onclick="window._fsClearDay('${esc(chosenIso)}')">Clear</button>
          <button class="btn btn-green" type="button" ${checkedCount <= 0 ? "disabled" : ""} onclick="window._fsSaveDay('${esc(chosenIso)}')">Finish &amp; Save to ${esc(dayShort)} ✓</button>
        </div>
      </div>` : "";

    $("missionTodayBar").innerHTML = `
      <div class="bw-wrap">
        <div class="fs-head-row">
          <div>
            <div class="meta-kicker">${esc(dayLabel)}${isToday ? " · TODAY" : ""} · BUILD WORKOUT</div>
            <h2 class="mission-hero-title" style="margin-top:2px;">${draft.title ? esc(draft.title) : "Build Workout"}</h2>
          </div>
          <span style="font-size:0.78rem;color:var(--muted);">${esc(fmtLongDate(chosenIso))}</span>
        </div>
        ${draft.description ? `<p class="bw-active-desc">${esc(draft.description)}</p>` : ""}
        ${loggedHtml}
        ${savedDropdownHtml}
        ${setsHtml}
        ${footerHtml}
      </div>`;
  }

  // ==================== BUILD WORKOUT ACTIONS ====================
  window._bwSetUnit = (unit) => {
    BW_UNIT = unit === "sec" ? "sec" : unit === "mi" ? "mi" : "reps";
    const seg = $("bwUnitSeg");
    if (seg) seg.querySelectorAll(".bw-unit-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.u === BW_UNIT));
    const amt = $("bwExAmt");
    if (amt) {
      amt.step = BW_UNIT === "mi" ? "0.25" : "1";
      amt.min = BW_UNIT === "mi" ? "0.1" : "1";
      if (BW_UNIT === "sec") amt.value = "30";
      else if (BW_UNIT === "mi") amt.value = "2";
      else amt.value = "10";
    }
  };
  window._bwPickSaved = (id) => {
    BW_SAVED_SELECTED = id || "";
    renderToday();
  };
  window._bwToggleInlineAdd = (setIdx) => {
    BW_OPEN_ADD_SET = BW_OPEN_ADD_SET === setIdx ? null : setIdx;
    renderToday();
    if (BW_OPEN_ADD_SET !== null) setTimeout(() => $("bwExName")?.focus(), 20);
  };
  window._bwAddSet = (iso) => {
    const draft = getDraft(iso);
    if (!draft.startedAt) draft.startedAt = Date.now();
    draft.sets.push({ id: bwUid("set"), items: [] });
    BW_OPEN_ADD_SET = draft.sets.length - 1;
    setDraft(iso, draft);
    renderToday();
    setTimeout(() => $("bwExName")?.focus(), 20);
  };
  window._bwAddExerciseToSet = (iso, setIdx) => {
    const nameEl = $("bwExName");
    const amtEl = $("bwExAmt");
    const name = (nameEl?.value || "").trim();
    if (!name) { showToast("Enter an exercise name first."); nameEl?.focus(); return; }
    const unit = BW_UNIT;
    const rawAmt = Number(amtEl?.value || (unit === "sec" ? 30 : unit === "mi" ? 2 : 10));
    const amount = unit === "mi" ? Math.max(0.1, Math.min(100, Number(rawAmt.toFixed(2)))) : Math.max(1, Math.min(600, Math.round(rawAmt)));
    const draft = getDraft(iso);
    if (!draft.startedAt) draft.startedAt = Date.now();
    if (!draft.sets[setIdx]) draft.sets.push({ id: bwUid("set"), items: [] });
    const idx = Math.min(setIdx, draft.sets.length - 1);
    draft.sets[idx].items.push({ id: bwUid("ex"), name, category: guessMoveCategory(name), unit, amount, done: false });
    BW_OPEN_ADD_SET = idx;
    setDraft(iso, draft);
    renderToday();
    setTimeout(() => $("bwExName")?.focus(), 20);
    showToast(`Added ${name} to Set ${idx + 1}`);
  };
  window._bwDuplicateSet = (iso, setIdx) => {
    const draft = getDraft(iso);
    const src = draft.sets[setIdx];
    if (!src || !src.items.length) { showToast("Add exercises first before duplicating."); return; }
    const copy = {
      id: bwUid("set"),
      items: src.items.map((it) => ({
        id: bwUid("ex"),
        name: it.name,
        category: it.category || guessMoveCategory(it.name),
        unit: getItemUnit(it),
        amount: Number(it.amount || 10),
        done: false
      }))
    };
    draft.sets.splice(setIdx + 1, 0, copy);
    if (BW_OPEN_ADD_SET !== null && BW_OPEN_ADD_SET > setIdx) BW_OPEN_ADD_SET += 1;
    setDraft(iso, draft);
    renderToday();
    showToast(`Duplicated Set ${setIdx + 1} → Set ${setIdx + 2}`);
  };
  window._bwDeleteSet = (iso, setIdx) => {
    const draft = getDraft(iso);
    draft.sets.splice(setIdx, 1);
    if (BW_OPEN_ADD_SET === setIdx) BW_OPEN_ADD_SET = null;
    else if (BW_OPEN_ADD_SET !== null && BW_OPEN_ADD_SET > setIdx) BW_OPEN_ADD_SET -= 1;
    setDraft(iso, draft);
    renderToday();
  };
  window._bwToggleEx = (iso, setIdx, exIdx) => {
    const draft = getDraft(iso);
    const ex = draft.sets[setIdx]?.items?.[exIdx];
    if (!ex) return;
    if (!draft.startedAt) draft.startedAt = Date.now();
    ex.done = !ex.done;
    setDraft(iso, draft);
    renderToday();
  };
  window._bwSetAmount = (iso, setIdx, exIdx, val) => {
    const draft = getDraft(iso);
    const ex = draft.sets[setIdx]?.items?.[exIdx];
    if (!ex) return;
    const u = getItemUnit(ex);
    ex.amount = u === "mi" ? Math.max(0.1, Math.min(100, Number(Number(val).toFixed(2)) || 1)) : Math.max(1, Math.min(600, Math.round(Number(val)) || 1));
    setDraft(iso, draft);
    renderToday();
  };
  window._bwCycleUnit = (iso, setIdx, exIdx) => {
    const draft = getDraft(iso);
    const ex = draft.sets[setIdx]?.items?.[exIdx];
    if (!ex) return;
    const cur = getItemUnit(ex);
    ex.unit = cur === "reps" ? "sec" : cur === "sec" ? "mi" : "reps";
    if (ex.unit === "mi" && ex.amount > 10) ex.amount = 2;
    setDraft(iso, draft);
    renderToday();
  };
  window._bwRemoveEx = (iso, setIdx, exIdx) => {
    const draft = getDraft(iso);
    if (draft.sets[setIdx]) draft.sets[setIdx].items.splice(exIdx, 1);
    setDraft(iso, draft);
    renderToday();
  };

  window._bwLaunchGps = (iso, setIdx, exIdx) => {
    const draft = getDraft(iso);
    const ex = draft.sets[setIdx]?.items?.[exIdx];
    if (!ex) return;
    const isRun = String(ex.name || "").toLowerCase().includes("run") || String(ex.name || "").toLowerCase().includes("jog");
    const mi = Math.max(0.1, Number(ex.amount || 2));
    loadRunPlan({
      id: `linked_${Date.now()}`,
      name: `${mi} mi ${ex.name}`,
      kind: "simple",
      blocks: [{ kind: isRun ? "run" : "walk", miles: mi }],
      notes: `Synced with ${fmtLongDate(iso)}`
    }, { iso, setIdx, exIdx });
    switchTab("run");
    window.scrollTo({ top: 0, behavior: "instant" });
    showToast(`Loaded ${mi} mi ${ex.name} — tap Start to track with GPS!`);
  };

  window._fsSaveWorkoutTemplate = async (iso) => {
    const draft = getDraft(iso);
    const nonEmptySets = (draft.sets || []).filter((st) => (st.items || []).length > 0);
    if (!nonEmptySets.length) { showToast("Add at least one exercise first."); return; }
    const firstNames = nonEmptySets[0].items.map((x) => x.name).slice(0, 2).join(" + ");
    const defName = draft.title || firstNames;
    const rawName = prompt("Name this workout to save it:", defName);
    if (rawName === null) return;
    const name = rawName.trim() || defName;
    const rawDesc = prompt("Optional short note (how to do it):", draft.description || "");
    const desc = rawDesc === null ? (draft.description || "") : rawDesc.trim();
    const existing = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts.slice() : [];
    const entry = {
      id: `fsw_${Date.now().toString(36)}`,
      name,
      description: desc,
      sets: nonEmptySets.map((st) => ({
        items: st.items.map((it) => ({
          name: it.name,
          category: it.category || guessMoveCategory(it.name),
          unit: getItemUnit(it),
          amount: Number(it.amount || 10)
        }))
      }))
    };
    const sameIdx = existing.findIndex((x) => x.name.toLowerCase() === name.toLowerCase());
    if (sameIdx >= 0) { entry.id = existing[sameIdx].id; existing[sameIdx] = entry; }
    else existing.push(entry);
    draft.title = name;
    draft.description = desc;
    setDraft(iso, draft);
    BW_SAVED_SELECTED = entry.id;
    const res = await api("/api/settings", "POST", { freestyle_workouts: existing });
    STATE = res.state;
    renderToday();
    showToast(`Saved "${name}" to My Saved Workouts ✓`);
  };

  window._fsLoadSavedWorkout = (iso, wid) => {
    const list = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts : [];
    const w = list.find((x) => x.id === wid);
    if (!w) return;
    const cur = getDraft(iso);
    const hasChecked = cur.sets.some((st) => st.items.some((it) => it.done));
    if (hasChecked && !confirm(`Replace your current workout build with "${w.name}"?`)) return;
    let loadedSets = [];
    if (Array.isArray(w.sets) && w.sets.length) {
      loadedSets = w.sets.map((st, idx) => ({
        id: bwUid(`s${idx}`),
        items: (st.items || []).map((m) => ({
          id: bwUid("ex"),
          name: m.name,
          category: m.category || guessMoveCategory(m.name),
          unit: getItemUnit(m),
          amount: Number(m.amount || m.repsPerSet || 10),
          done: false
        }))
      }));
    } else if (Array.isArray(w.items) && w.items.length) {
      const n = Math.max(1, Math.min(20, Math.max(...w.items.map((m) => Number(m.targetSets || 1)))));
      for (let s = 0; s < n; s++) {
        loadedSets.push({
          id: bwUid(`s${s}`),
          items: w.items.map((m) => ({
            id: bwUid("ex"),
            name: m.name,
            category: m.category || guessMoveCategory(m.name),
            unit: getItemUnit(m),
            amount: Number(m.repsPerSet || m.amount || 10),
            done: false
          }))
        });
      }
    }
    const draft = {
      title: w.name,
      description: w.description || "",
      startedAt: cur.startedAt || Date.now(),
      sets: loadedSets
    };
    BW_OPEN_ADD_SET = null;
    setDraft(iso, draft);
    renderToday();
    showToast(`Loaded "${w.name}"`);
  };

  window._fsDeleteSavedWorkout = async (wid) => {
    const list = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts : [];
    const target = list.find((x) => x.id === wid);
    if (!target || !confirm(`Delete saved workout "${target.name}"?`)) return;
    const res = await api("/api/settings", "POST", { freestyle_workouts: list.filter((x) => x.id !== wid) });
    STATE = res.state;
    BW_SAVED_SELECTED = "";
    renderToday();
    showToast(`Removed "${target.name}".`);
  };

  window._fsClearDay = (iso) => {
    if (!confirm("Clear your workout build for this day?")) return;
    BW_OPEN_ADD_SET = null;
    setDraft(iso, null);
    renderToday();
  };

  window._fsSaveDay = async (iso) => {
    const draft = getDraft(iso);
    const rounds = [];
    const mileItems = [];
    const allCheckedNames = [];

    (draft.sets || []).forEach((st) => {
      const doneNonMiles = (st.items || []).filter((it) => it.done && getItemUnit(it) !== "mi");
      const doneMiles = (st.items || []).filter((it) => it.done && getItemUnit(it) === "mi");
      doneMiles.forEach((m) => mileItems.push(m));
      if (!doneNonMiles.length) return;
      rounds.push({
        round: rounds.length + 1,
        done: true,
        moves: doneNonMiles.map((it) => {
          if (!allCheckedNames.includes(it.name)) allCheckedNames.push(it.name);
          return {
            exercise: it.name,
            category: it.category || guessMoveCategory(it.name),
            unit: getItemUnit(it),
            target: Number(it.amount || 1),
            actual: Number(it.amount || 1)
          };
        })
      });
    });

    if (!rounds.length && !mileItems.length) {
      showToast("Check off at least one completed exercise before saving.");
      return;
    }

    const elapsedSec = draft.startedAt
      ? Math.max(60, Math.min(7200, Math.round((Date.now() - draft.startedAt) / 1000)))
      : Math.max(120, Math.max(1, rounds.length) * 90);

    if (rounds.length) {
      const title = draft.title || allCheckedNames.slice(0, 3).join(" · ");
      const res = await api("/api/sessions", "POST", {
        template_id: "build_workout",
        template_name: title,
        session_date: iso,
        duration_sec: elapsedSec,
        rpe: "solid",
        notes: "",
        rounds
      });
      STATE = res.state;
    }

    for (const mi of mileItems) {
      const alreadyHas = (STATE.run_logs || []).some((r) => r.run_date === iso && Math.abs(Number(r.miles) - Number(mi.amount)) < 0.05 && String(r.preset_name).toLowerCase().includes(String(mi.name).toLowerCase()));
      if (!alreadyHas) {
        const res = await api("/api/run_logs", "POST", {
          preset_name: mi.name,
          run_date: iso,
          miles: Number(mi.amount || 1),
          duration_sec: Math.round(Number(mi.amount || 1) * 900),
          notes: "Logged from Build Workout"
        });
        STATE = res.state;
      }
    }

    BW_OPEN_ADD_SET = null;
    setDraft(iso, null);
    renderAll();
    showToast(`Saved to ${fmtLongDate(iso)} ✓`);
  };

  window._deleteFreestyleSession = async (sid) => {
    if (!confirm("Remove this logged workout?")) return;
    const res = await api(`/api/sessions/${encodeURIComponent(sid)}`, "DELETE");
    STATE = res.state;
    renderAll();
    showToast("Workout removed.");
  };

  window._deleteItem = async (kind, id) => {
    if (!confirm("Remove this entry?")) return;
    const res = await api(`/api/${kind}/${encodeURIComponent(id)}`, "DELETE");
    STATE = res.state;
    renderAll();
    showToast("Removed.");
  };

  // ==================== CLEAN MINIMAL DAILY MOVEMENT TRACKER ====================
  function renderDailyChallenge() {
    const card = $("dailyChallengeCard");
    if (!card) return;
    if (STATE.settings?.daily_100_enabled === false) {
      card.style.display = "none";
      return;
    }
    card.style.display = "block";

    const dc = STATE.stats?.daily_challenge || {};
    const goal = Math.max(5, Number(dc.goal || STATE.settings?.daily_100_goal || 100));
    const moveLabel = dc.move_label || "Push-Ups";
    const fromWorkout = Number(dc.today_workout || 0);
    const bonus = Number(dc.today_bonus || 0);
    const total = fromWorkout + bonus;
    const pct = Math.min(100, Math.round((total / goal) * 100));
    const hit = total >= goal;
    const quickSteps = goal >= 80 ? [5, 10, 20, 25] : goal >= 40 ? [5, 10, 15, 20] : [5, 10, 15];

    card.innerHTML = `
      <div class="daily-100-head">
        <div>
          <span class="eyebrow">Daily ${goal} ${esc(moveLabel)}</span>
          <div class="daily-100-sub">
            ${fromWorkout > 0 ? `<span class="num">${fromWorkout}</span> from workout + <span class="num">${bonus}</span> today` : `Counts for today`}
          </div>
        </div>
        <div class="daily-100-counter num ${hit ? "is-hit" : ""}">${total}<span> / ${goal}${hit ? " ✓" : ""}</span></div>
      </div>

      <div class="daily-100-bar-track">
        <div class="daily-100-bar-fill ${hit ? "is-hit" : ""}" style="width:${pct}%;"></div>
      </div>

      <div class="daily-100-actions">
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;">
          ${quickSteps.map((n) => `<button class="btn btn-sm btn-green num" type="button" onclick="window._addDailyChallenge('pushups',${n})">+${n}</button>`).join("")}
          <input type="number" id="dcCustomReps" class="dc-custom-input num" min="1" max="500" placeholder="Qty" />
          <button class="btn btn-sm" type="button" onclick="window._addDailyChallengeCustom()">Add</button>
          ${bonus > 0 ? `<button class="btn btn-ghost btn-sm" type="button" onclick="window._undoDailyChallenge('pushups')">Undo</button>` : ""}
        </div>
      </div>`;
  }

  window._addDailyChallenge = async (kind, reps, overrideDate = null) => {
    const n = Math.max(1, Math.min(500, Number(reps || 0)));
    const logDate = overrideDate || STATE.stats?.today || todayISO();
    const res = await api("/api/daily_challenge", "POST", { kind, reps: n, log_date: logDate });
    STATE = res.state;
    playTone(880, 90, 1);
    renderAll();
    const goal = Number(STATE.stats?.daily_challenge?.goal || 100);
    const moveLbl = STATE.stats?.daily_challenge?.move_short || "reps";
    showToast(`+${n} ${moveLbl} logged ✓`);
  };
  window._addDailyChallengeCustom = (overrideDate = null, inputId = "dcCustomReps") => {
    const el = $(inputId);
    const n = Number(el?.value || 0);
    if (!Number.isFinite(n) || n < 1) { showToast("Enter a number first."); return; }
    el.value = "";
    window._addDailyChallenge("pushups", Math.round(n), overrideDate);
  };
  window._undoDailyChallenge = async (kind, overrideDate = null) => {
    const logDate = overrideDate || STATE.stats?.today || todayISO();
    const res = await api("/api/daily_challenge", "POST", { action: "undo", kind, log_date: logDate });
    STATE = res.state;
    renderAll();
    showToast("Undid last daily log.");
  };

  // ==================== TAB 2: WALK / RUN (3 MODES + LIVE GPS + VOICE CUES) ====================
  const RUN_STATE = {
    plan: { id: "default_walk", name: "2 mi Walk", kind: "simple", blocks: [{ kind: "walk", miles: 2.0 }], notes: "" },
    running: false,
    blockIdx: 0,
    blockStartMiles: 0,
    intSet: 1,
    intPhase: "run",
    secLeft: 300,
    elapsedSec: 0,
    gpsMiles: 0,
    lastPos: null,
    gpsWatchId: null,
    timerId: null,
    wakeLock: null,
    goalAnnounced: false,
    linkedWorkout: null
  };

  function normalizeRunPlan(p) {
    if (!p) return { id: "default", name: "Open Walk", kind: "simple", blocks: [{ kind: "walk", miles: 0 }], notes: "" };
    if (p.kind === "simple" || p.kind === "blocks") {
      return { ...p, blocks: Array.isArray(p.blocks) && p.blocks.length ? p.blocks : [{ kind: "walk", miles: 0 }] };
    }
    if (p.kind === "intervals" && p.intervals) return p;
    const ph = p.phases?.[0];
    if (ph && Number(ph.run_sec || 0) > 0 && Number(ph.walk_sec || 0) > 0) {
      return {
        id: p.id, name: p.name, notes: p.notes || "", kind: "intervals",
        intervals: { run_sec: Number(ph.run_sec), walk_sec: Number(ph.walk_sec), sets: Math.max(1, Number(ph.target_rounds || 8)) }
      };
    }
    return {
      id: p.id, name: p.name, notes: p.notes || "", kind: "simple",
      blocks: [{ kind: Number(ph?.run_sec || 0) <= 0 ? "walk" : "run", miles: Number(ph?.target_miles || 0) }]
    };
  }

  function loadRunPlan(plan, linkedWorkout = null) {
    stopRunEngine(false);
    const norm = normalizeRunPlan(plan);
    RUN_STATE.plan = norm;
    RUN_STATE.blockIdx = 0;
    RUN_STATE.blockStartMiles = 0;
    RUN_STATE.intSet = 1;
    RUN_STATE.intPhase = norm.intervals?.run_sec > 0 ? "run" : "walk";
    RUN_STATE.secLeft = norm.kind === "intervals" ? Number(norm.intervals?.run_sec || norm.intervals?.walk_sec || 300) : 0;
    RUN_STATE.elapsedSec = 0;
    RUN_STATE.gpsMiles = 0;
    RUN_STATE.goalAnnounced = false;
    RUN_STATE.linkedWorkout = linkedWorkout;
    renderRunUI();
  }

  function startRunEngine() {
    if (!RUN_STATE.plan) return;
    RUN_STATE.running = true;
    playTone(880, 140, 2);
    if (RUN_STATE.plan.kind === "intervals") {
      speakCue(RUN_STATE.intPhase === "run" ? `Set ${RUN_STATE.intSet}, Run` : "Walk");
    } else {
      const blk = RUN_STATE.plan.blocks?.[RUN_STATE.blockIdx];
      const lbl = blk?.kind === "run" ? "Run" : "Walk";
      speakCue(blk?.miles > 0 ? `${lbl} ${blk.miles} ${blk.miles === 1 ? "mile" : "miles"}` : lbl);
    }

    if ($("chkRunGps")?.checked && navigator.geolocation) {
      RUN_STATE.lastPos = null;
      RUN_STATE.gpsWatchId = navigator.geolocation.watchPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        if (RUN_STATE.lastPos) {
          const R = 3958.8;
          const dLat = (latitude - RUN_STATE.lastPos.lat) * Math.PI / 180;
          const dLon = (longitude - RUN_STATE.lastPos.lon) * Math.PI / 180;
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(RUN_STATE.lastPos.lat * Math.PI / 180) * Math.cos(latitude * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
          const d = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          if (d < 0.25) {
            RUN_STATE.gpsMiles += d;
            checkDistanceBlockProgress();
          }
        }
        RUN_STATE.lastPos = { lat: latitude, lon: longitude };
        renderRunClockOnly();
      }, () => {}, { enableHighAccuracy: true });
    }

    if ("wakeLock" in navigator) {
      navigator.wakeLock.request("screen").then((wl) => { RUN_STATE.wakeLock = wl; }).catch(() => {});
    }

    RUN_STATE.timerId = setInterval(() => {
      RUN_STATE.elapsedSec += 1;
      if (RUN_STATE.plan.kind === "intervals") {
        RUN_STATE.secLeft -= 1;
        if (RUN_STATE.secLeft <= 3 && RUN_STATE.secLeft > 0) playTone(620, 70, 1);
        if (RUN_STATE.secLeft <= 0) stepIntervalPhase();
      }
      renderRunClockOnly();
    }, 1000);

    renderRunUI();
  }

  function stopRunEngine(doRender = true) {
    RUN_STATE.running = false;
    clearInterval(RUN_STATE.timerId);
    RUN_STATE.timerId = null;
    if (RUN_STATE.gpsWatchId != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(RUN_STATE.gpsWatchId);
      RUN_STATE.gpsWatchId = null;
    }
    if (RUN_STATE.wakeLock) {
      RUN_STATE.wakeLock.release().catch(() => {});
      RUN_STATE.wakeLock = null;
    }
    if (doRender) renderRunUI();
  }

  function checkDistanceBlockProgress() {
    if (RUN_STATE.plan.kind === "intervals") return;
    const blocks = RUN_STATE.plan.blocks || [];
    const cur = blocks[RUN_STATE.blockIdx];
    if (!cur || !cur.miles || cur.miles <= 0) return;
    if (RUN_STATE.gpsMiles - RUN_STATE.blockStartMiles >= cur.miles) {
      if (RUN_STATE.blockIdx + 1 < blocks.length) {
        advanceRunBlock(true);
      } else if (!RUN_STATE.goalAnnounced) {
        RUN_STATE.goalAnnounced = true;
        playTone(1046, 180, 3);
        speakCue(`Goal reached! ${RUN_STATE.gpsMiles.toFixed(1)} miles complete.`);
        showToast("Distance goal reached! Tap Finish & Save when ready ✓");
        renderRunUI();
      }
    }
  }

  function advanceRunBlock(auto = false) {
    if (RUN_STATE.plan.kind === "intervals") { stepIntervalPhase(); return; }
    const blocks = RUN_STATE.plan.blocks || [];
    if (RUN_STATE.blockIdx + 1 < blocks.length) {
      RUN_STATE.blockIdx += 1;
      RUN_STATE.blockStartMiles = RUN_STATE.gpsMiles;
      const nxt = blocks[RUN_STATE.blockIdx];
      const lbl = nxt.kind === "run" ? "Run" : "Walk";
      playTone(nxt.kind === "run" ? 920 : 560, 160, 2);
      speakCue(`Switch to ${lbl}${nxt.miles > 0 ? `, ${nxt.miles} ${nxt.miles === 1 ? "mile" : "miles"}` : ""}`);
      renderRunUI();
    } else if (!auto) {
      showToast("Already on the final block — tap Finish & Save when done!");
    }
  }

  function stepIntervalPhase() {
    const iv = RUN_STATE.plan.intervals || { run_sec: 300, walk_sec: 120, sets: 10 };
    if (RUN_STATE.intPhase === "run" && iv.walk_sec > 0) {
      RUN_STATE.intPhase = "walk";
      RUN_STATE.secLeft = iv.walk_sec;
      playTone(520, 160, 2);
      speakCue("Walk");
    } else {
      if (RUN_STATE.intSet >= iv.sets) {
        stopRunEngine(false);
        RUN_STATE.secLeft = 0;
        playTone(1046, 180, 3);
        speakCue("Session complete!");
        showToast("All interval sets complete! Tap Finish & Save ✓");
        renderRunUI();
        return;
      }
      RUN_STATE.intSet += 1;
      RUN_STATE.intPhase = iv.run_sec > 0 ? "run" : "walk";
      RUN_STATE.secLeft = iv.run_sec > 0 ? iv.run_sec : iv.walk_sec;
      playTone(880, 150, 2);
      speakCue(`Set ${RUN_STATE.intSet}, ${RUN_STATE.intPhase === "run" ? "Run" : "Walk"}`);
    }
    renderRunUI();
  }

  function renderRunClockOnly() {
    const p = RUN_STATE.plan;
    if ($("runClock")) {
      if (p?.kind === "intervals") {
        $("runClock").textContent = fmtClock(RUN_STATE.secLeft);
      } else {
        const blk = p?.blocks?.[RUN_STATE.blockIdx];
        const blockMi = Math.max(0, RUN_STATE.gpsMiles - RUN_STATE.blockStartMiles);
        $("runClock").textContent = blk?.miles > 0 ? `${blockMi.toFixed(2)} / ${Number(blk.miles).toFixed(1)} mi` : fmtClock(RUN_STATE.elapsedSec);
      }
    }
    if ($("runElapsed")) $("runElapsed").textContent = fmtClock(RUN_STATE.elapsedSec);
    if ($("runGpsMiles")) $("runGpsMiles").textContent = `${RUN_STATE.gpsMiles.toFixed(2)} mi`;
    if ($("runPaceLive")) $("runPaceLive").textContent = fmtPace(RUN_STATE.gpsMiles, RUN_STATE.elapsedSec);
    if ($("runIntervalsDone") && p?.kind === "intervals") {
      $("runIntervalsDone").textContent = `${RUN_STATE.intSet} / ${p.intervals?.sets || 1}`;
    }
  }

  function renderRunBuilder() {
    const body = $("wrBuilderBody");
    if (!body) return;
    document.querySelectorAll(".wr-mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.wrmode === WR_BUILDER_MODE));

    if (WR_BUILDER_MODE === "simple") {
      body.innerHTML = `
        <div class="bw-level-bar">
          <button type="button" class="bw-level-btn ${WR_SIMPLE_KIND === "walk" ? "active" : ""}" onclick="window._wrSetSimpleKind('walk')">Walk</button>
          <button type="button" class="bw-level-btn ${WR_SIMPLE_KIND === "run" ? "active" : ""}" onclick="window._wrSetSimpleKind('run')">Run</button>
        </div>
        <div class="field">
          <label for="wrSimpleMiles">Distance Goal in Miles (leave blank for open)</label>
          <input type="number" id="wrSimpleMiles" step="0.25" min="0" value="${esc(WR_SIMPLE_MILES)}" placeholder="e.g. 2.0" oninput="window._wrSimpleMilesChange(this.value)" />
        </div>
        <button class="btn btn-green" type="button" onclick="window._wrApplySimple()">Load Into Tracker</button>`;
      return;
    }

    if (WR_BUILDER_MODE === "blocks") {
      body.innerHTML = `
        <div class="stack" style="gap:6px;">
          ${WR_BLOCKS_DRAFT.map((b, i) => `
            <div class="wr-block-row">
              <select onchange="window._wrUpdateBlock(${i},'kind',this.value)">
                <option value="run" ${b.kind === "run" ? "selected" : ""}>Block ${i + 1}: Run</option>
                <option value="walk" ${b.kind === "walk" ? "selected" : ""}>Block ${i + 1}: Walk</option>
              </select>
              <input type="number" step="0.25" min="0.25" value="${Number(b.miles || 1)}" onchange="window._wrUpdateBlock(${i},'miles',this.value)" aria-label="Miles" />
              <button type="button" class="bw-del-btn" onclick="window._wrRemoveBlock(${i})" ${WR_BLOCKS_DRAFT.length <= 1 ? "disabled" : ""}>✕</button>
            </div>`).join("")}
        </div>
        <button class="btn btn-sm" type="button" onclick="window._wrAddBlock()">+ Add Block</button>
        <div class="row" style="gap:8px;">
          <button class="btn btn-green" style="flex:1;" type="button" onclick="window._wrApplyBlocks(false)">Load Into Tracker</button>
          <button class="btn btn-sm" type="button" onclick="window._wrApplyBlocks(true)">Save Plan</button>
        </div>`;
      return;
    }

    body.innerHTML = `
      <div class="wr-interval-grid">
        <div><label class="bw-field-label" for="wrIntRun">Run (m:s)</label><input type="text" id="wrIntRun" value="${esc(WR_INT_RUN)}" placeholder="5:00" /></div>
        <div><label class="bw-field-label" for="wrIntWalk">Walk (m:s)</label><input type="text" id="wrIntWalk" value="${esc(WR_INT_WALK)}" placeholder="2:00" /></div>
        <div><label class="bw-field-label" for="wrIntSets">Sets</label><input type="number" id="wrIntSets" min="1" max="50" value="${Number(WR_INT_SETS || 10)}" /></div>
      </div>
      <div class="row" style="gap:8px;">
        <button class="btn btn-green" style="flex:1;" type="button" onclick="window._wrApplyIntervals(false)">Load Into Tracker</button>
        <button class="btn btn-sm" type="button" onclick="window._wrApplyIntervals(true)">Save Plan</button>
      </div>`;
  }

  window._wrSetSimpleKind = (k) => { WR_SIMPLE_KIND = k === "run" ? "run" : "walk"; renderRunBuilder(); };
  window._wrSimpleMilesChange = (v) => { WR_SIMPLE_MILES = v; };
  window._wrApplySimple = () => {
    const mi = Math.max(0, Number(WR_SIMPLE_MILES || 0));
    const lbl = WR_SIMPLE_KIND === "run" ? "Run" : "Walk";
    loadRunPlan({ id: `simple_${Date.now()}`, name: mi > 0 ? `${mi} mi ${lbl}` : `Open ${lbl}`, kind: "simple", blocks: [{ kind: WR_SIMPLE_KIND, miles: mi }], notes: mi > 0 ? `GPS target: ${mi} miles` : "Open GPS session" });
    showToast(`Loaded ${RUN_STATE.plan.name}`);
  };
  window._wrAddBlock = () => {
    const last = WR_BLOCKS_DRAFT[WR_BLOCKS_DRAFT.length - 1];
    WR_BLOCKS_DRAFT.push({ kind: last?.kind === "run" ? "walk" : "run", miles: 1.0 });
    renderRunBuilder();
  };
  window._wrUpdateBlock = (idx, key, val) => {
    if (!WR_BLOCKS_DRAFT[idx]) return;
    WR_BLOCKS_DRAFT[idx][key] = key === "miles" ? Math.max(0.1, Number(val) || 1) : (val === "run" ? "run" : "walk");
  };
  window._wrRemoveBlock = (idx) => {
    if (WR_BLOCKS_DRAFT.length <= 1) return;
    WR_BLOCKS_DRAFT.splice(idx, 1);
    renderRunBuilder();
  };
  window._wrApplyBlocks = async (save = false) => {
    const blocks = WR_BLOCKS_DRAFT.map((b) => ({ kind: b.kind === "run" ? "run" : "walk", miles: Math.max(0.1, Number(b.miles) || 1) }));
    const summary = blocks.map((b) => `${b.kind === "run" ? "Run" : "Walk"} ${b.miles}mi`).join(" → ");
    const totalMi = blocks.reduce((a, b) => a + b.miles, 0);
    let name = summary;
    if (save) {
      const entered = prompt("Name this Walk / Run plan:", `${totalMi.toFixed(1)} mi (${summary})`);
      if (entered === null) return;
      name = entered.trim() || summary;
      const res = await api("/api/run_presets", "POST", { name, kind: "blocks", blocks, notes: summary });
      STATE = res.state;
      showToast(`Saved "${name}" ✓`);
    }
    loadRunPlan({ id: `blk_${Date.now()}`, name, kind: "blocks", blocks, notes: `${totalMi.toFixed(1)} mi total · ${summary}` });
    if (!save) showToast("Loaded distance blocks into tracker!");
  };
  window._wrApplyIntervals = async (save = false) => {
    WR_INT_RUN = ($("wrIntRun")?.value || "5:00").trim();
    WR_INT_WALK = ($("wrIntWalk")?.value || "2:00").trim();
    WR_INT_SETS = Math.max(1, Math.min(50, Number($("wrIntSets")?.value || 10)));
    const runSec = parseMinSec(WR_INT_RUN, 300);
    const walkSec = parseMinSec(WR_INT_WALK, 120);
    const desc = `Run ${WR_INT_RUN} / Walk ${WR_INT_WALK} × ${WR_INT_SETS} sets`;
    let name = desc;
    if (save) {
      const entered = prompt("Name this interval plan:", desc);
      if (entered === null) return;
      name = entered.trim() || desc;
      const res = await api("/api/run_presets", "POST", { name, kind: "intervals", intervals: { run_sec: runSec, walk_sec: walkSec, sets: WR_INT_SETS }, notes: desc });
      STATE = res.state;
      showToast(`Saved "${name}" ✓`);
    }
    loadRunPlan({ id: `int_${Date.now()}`, name, kind: "intervals", intervals: { run_sec: runSec, walk_sec: walkSec, sets: WR_INT_SETS }, notes: desc });
    if (!save) showToast("Loaded intervals into tracker!");
  };
  window._selectRunPreset = (pid) => {
    const p = (STATE.run_presets || []).find((x) => x.id === pid);
    if (!p) return;
    loadRunPlan(p);
    showToast(`Loaded "${p.name}"`);
  };

  function renderRunUI() {
    const p = RUN_STATE.plan;
    if (p) {
      $("runActiveTitle").textContent = p.name;
      $("runActiveSub").textContent = p.notes || "Live GPS distance and voice cues over music.";
      const isIntervals = p.kind === "intervals";
      const isBlocks = p.kind === "blocks" && (p.blocks || []).length > 1;
      const curBlk = p.blocks?.[RUN_STATE.blockIdx];
      const activeMode = isIntervals ? RUN_STATE.intPhase : (curBlk?.kind || "walk");
      if ($("runActionBadge")) $("runActionBadge").textContent = RUN_STATE.running ? (activeMode === "run" ? "RUN" : "WALK") : "READY";
      if ($("runStageLabel")) {
        if (isIntervals) $("runStageLabel").textContent = `Set ${RUN_STATE.intSet} of ${p.intervals?.sets || 1} · ${RUN_STATE.intPhase === "run" ? "Run" : "Walk"}`;
        else if (isBlocks) $("runStageLabel").textContent = `Block ${RUN_STATE.blockIdx + 1} of ${p.blocks.length} · ${curBlk.kind === "run" ? "Run" : "Walk"} ${curBlk.miles} mi`;
        else $("runStageLabel").textContent = curBlk?.miles > 0 ? `Goal: ${curBlk.miles} mi ${curBlk.kind === "run" ? "Run" : "Walk"}` : `Open ${curBlk?.kind === "run" ? "Run" : "Walk"}`;
      }
      if ($("runConsole")) $("runConsole").className = `run-console ${RUN_STATE.running ? (activeMode === "run" ? "state-run" : "state-walk") : ""}`;
      if ($("btnRunStartPause")) $("btnRunStartPause").textContent = RUN_STATE.running ? "Pause" : (RUN_STATE.elapsedSec > 0 ? "Resume" : "Start");
      if ($("btnRunNextStage")) {
        $("btnRunNextStage").style.display = (isBlocks || isIntervals) ? "inline-flex" : "none";
        $("btnRunNextStage").textContent = isIntervals ? "Skip →" : "Next Block →";
      }
      if ($("runStepStatWrap")) $("runStepStatWrap").style.display = isIntervals ? "inline" : "none";
      if ($("runPhasePreview")) {
        if (isIntervals) {
          const iv = p.intervals;
          $("runPhasePreview").innerHTML = `<div><strong>Run ${fmtClock(iv.run_sec)}</strong> / <strong>Walk ${fmtClock(iv.walk_sec)}</strong> · ${iv.sets} sets</div>`;
        } else {
          $("runPhasePreview").innerHTML = (p.blocks || []).map((b, i) => `
            <div style="${i === RUN_STATE.blockIdx ? "color:var(--ink);font-weight:700;" : "color:var(--muted);"}">
              ${i === RUN_STATE.blockIdx ? "▶ " : ""}${b.kind === "run" ? "Run" : "Walk"}${b.miles > 0 ? ` ${b.miles} mi` : " (Open)"}
            </div>`).join("");
        }
      }
    }
    renderRunClockOnly();
    renderRunBuilder();

    if ($("runPresetsList")) {
      const presets = STATE.run_presets || [];
      $("runPresetsList").innerHTML = presets.length
        ? presets.map((rp) => `
            <div class="row-between" style="padding:8px 10px;background:var(--bg);border:1px solid ${RUN_STATE.plan?.id === rp.id ? "var(--crimson-bright)" : "var(--hairline)"};border-radius:4px;gap:8px;">
              <div style="cursor:pointer;flex:1;" onclick="window._selectRunPreset('${esc(rp.id)}')">
                <strong style="font-size:0.88rem;">${esc(rp.name)}</strong>
                ${rp.notes ? `<div style="font-size:0.74rem;color:var(--muted);margin-top:2px;">${esc(rp.notes)}</div>` : ""}
              </div>
              <div class="row" style="gap:4px;">
                <button class="btn btn-sm" type="button" onclick="window._selectRunPreset('${esc(rp.id)}')">Load</button>
                <button class="btn btn-sm btn-ghost" type="button" onclick="window._deleteItem('run_presets','${esc(rp.id)}')">✕</button>
              </div>
            </div>`).join("")
        : `<div style="font-size:0.82rem;color:var(--muted);">No saved plans yet.</div>`;
    }

    if ($("runHistoryList")) {
      $("runHistorySub").textContent = `${STATE.stats?.total_miles || 0} total miles · ${STATE.stats?.week_miles || 0} mi this week`;
      const logs = (STATE.run_logs || []).slice(0, 25);
      $("runHistoryList").innerHTML = logs.length
        ? logs.map((rl) => `
            <div class="row-between" style="padding:10px 12px;background:var(--bg);border:1px solid var(--hairline);border-radius:4px;">
              <div>
                <strong style="font-size:0.9rem;">${esc(rl.preset_name)}</strong>
                <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">${esc(rl.run_date)} · <span class="num">${Number(rl.miles || 0).toFixed(2)} mi · ${fmtClock(rl.duration_sec)} (${fmtPace(rl.miles, rl.duration_sec)})</span></div>
              </div>
              <button class="btn btn-sm btn-ghost" type="button" onclick="window._deleteItem('run_logs','${esc(rl.id)}')">✕</button>
            </div>`).join("")
        : `<div style="font-size:0.85rem;color:var(--muted);">No walks or runs logged yet.</div>`;
    }
  }

  // ==================== TAB 3: US (BUCK & DOE LIVING PIXEL FOREST + INTERACTIVE MONTH CALENDAR) ====================
  function computeSevenDayVitality() {
    const today = STATE.stats?.today || todayISO();
    const activeSet = new Set();
    const cut = addDaysIso(today, -6);
    for (const s of (STATE.sessions || [])) {
      if (s.session_date >= cut && s.session_date <= today) activeSet.add(s.session_date);
    }
    for (const r of (STATE.run_logs || [])) {
      if (r.run_date >= cut && r.run_date <= today) activeSet.add(r.run_date);
    }
    for (const d of (STATE.stats?.daily_challenge?.last30 || [])) {
      if (d.date >= cut && d.date <= today && d.hit) activeSet.add(d.date);
    }
    const days = activeSet.size;
    // Stage 0..4
    const stage = days === 0 ? 0 : days === 1 ? 1 : days === 2 ? 2 : days === 3 ? 3 : 4;
    return { days, stage };
  }

  function drawPixelSprite(ctx, rows, x0, y0, ps, palette) {
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === "." || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x0 + c * ps, y0 + r * ps, ps, ps);
      }
    }
  }

  const PIXEL_BUCK = [
    "....G..G..G...",
    ".....G.G.G....",
    "......GG......",
    "....KK..KK....",
    "...KWWKKKK....",
    "....KKWWKWWK..",
    ".....KKWKKWWK.",
    ".K....KKWWKK..",
    ".KK...KKKK....",
    "..KKKKKKKK....",
    "..KKKKKKKK....",
    "...KK..KK.....",
    "...K....K....."
  ];

  const PIXEL_DOE = [
    "..............",
    "..............",
    "..............",
    "....KK..KK....",
    "...KKKKWWK....",
    ".KWWKKWWKK....",
    ".KWWKKWKK.....",
    "..KKWWKK....K.",
    "....KKKK...KK.",
    "....KKGGKKK...",
    "....KGGKKKK...",
    ".....KK..KK...",
    ".....K....K..."
  ];

  function drawUsForest() {
    const canvas = $("usForestCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const W = canvas.width;
    const H = canvas.height;
    const { stage } = computeSevenDayVitality();
    const f = FOREST_FRAME;

    // Sky palette shifts from faded gray (stage 0) → lush deep starry twilight (stage 4)
    const skyColors = ["#1c1e1d", "#182019", "#132219", "#0f2018", "#0c1b15"];
    const hillBack = ["#242624", "#212b1f", "#1e301d", "#1b361c", "#183d1b"];
    const hillFront = ["#2a2c29", "#263322", "#223b20", "#1f4520", "#1c5021"];
    const groundCol = ["#262724", "#23301f", "#1f391d", "#1d441d", "#1b4e1e"];

    ctx.fillStyle = skyColors[stage];
    ctx.fillRect(0, 0, W, H);

    // Subtle pixel stars (appear stage 2+)
    if (stage >= 2) {
      const stars = [[28, 16], [70, 24], [118, 14], [210, 18], [260, 26], [295, 14], [48, 36], [244, 38]];
      stars.forEach(([sx, sy], i) => {
        const twinkle = (f + i) % 4 === 0 ? "#c4aa78" : "#f3efe4";
        ctx.fillStyle = twinkle;
        ctx.fillRect(sx, sy, 2, 2);
      });
    }

    // Center Pixel Star above Buck & Doe (bright gold at stage 3+, glowing pulse at stage 4!)
    if (stage >= 3) {
      const starCol = stage === 4 && f % 2 === 0 ? "#f5d78e" : "#c4aa78";
      const sx = 158, sy = 20;
      ctx.fillStyle = starCol;
      ctx.fillRect(sx + 2, sy, 2, 10);
      ctx.fillRect(sx - 2, sy + 4, 10, 2);
      ctx.fillRect(sx, sy + 2, 6, 6);
    }

    // Distant rolling hills (contour feel)
    ctx.fillStyle = hillBack[stage];
    for (let x = 0; x < W; x += 4) {
      const y = 78 + Math.round(Math.sin(x * 0.025) * 10);
      ctx.fillRect(x, y, 4, H - y);
    }
    ctx.fillStyle = hillFront[stage];
    for (let x = 0; x < W; x += 4) {
      const y = 94 + Math.round(Math.cos(x * 0.03 + 1) * 7);
      ctx.fillRect(x, y, 4, H - y);
    }

    // Meadow ground
    ctx.fillStyle = groundCol[stage];
    ctx.fillRect(0, 106, W, H - 106);

    // Flowing brook (stage 3+)
    if (stage >= 3) {
      ctx.fillStyle = "#2b6b7a";
      ctx.fillRect(0, 126, W, 8);
      ctx.fillStyle = "#62b5c9";
      for (let x = ((f * 6) % 24) - 24; x < W; x += 24) {
        ctx.fillRect(x, 128, 10, 2);
        ctx.fillRect(x + 12, 131, 6, 2);
      }
    }

    // Pine trees (bare dark trunks at stage 0, full vibrant pines at stage 2-4!)
    const trees = [22, 54, 86, 234, 266, 296];
    const leafCol = stage === 0 ? "#363834" : stage === 1 ? "#2b4227" : stage === 2 ? "#275225" : "#226b2a";
    const hiCol = stage >= 3 ? "#348a3b" : leafCol;
    trees.forEach((tx, idx) => {
      const th = idx % 2 === 0 ? 34 : 26;
      const base = 108;
      ctx.fillStyle = "#4a3828";
      ctx.fillRect(tx - 2, base - 8, 4, 8);
      if (stage === 0) {
        // Bare winter branches
        ctx.fillStyle = "#474a45";
        ctx.fillRect(tx - 1, base - th, 2, th - 6);
        ctx.fillRect(tx - 6, base - th + 8, 12, 2);
        ctx.fillRect(tx - 8, base - th + 16, 16, 2);
      } else {
        ctx.fillStyle = leafCol;
        ctx.fillRect(tx - 4, base - th, 8, 6);
        ctx.fillRect(tx - 8, base - th + 6, 16, 8);
        ctx.fillRect(tx - 12, base - th + 14, 24, 10);
        ctx.fillStyle = hiCol;
        ctx.fillRect(tx - 2, base - th + 2, 4, 4);
        ctx.fillRect(tx - 6, base - th + 8, 6, 4);
      }
    });

    // Wildflowers (stage 3+)
    if (stage >= 3) {
      const flowers = [[40, 114], [76, 118], [108, 116], [216, 116], [250, 119], [282, 114]];
      flowers.forEach(([fx, fy], i) => {
        ctx.fillStyle = i % 2 === 0 ? "#e8c670" : "#f3efe4";
        ctx.fillRect(fx, fy, 3, 3);
      });
    }

    // Campfire between Buck & Doe
    const cx = 156, cy = 112;
    ctx.fillStyle = "#5c4a38";
    ctx.fillRect(cx - 4, cy + 2, 14, 3);
    ctx.fillStyle = "#6e6a62";
    ctx.fillRect(cx - 6, cy + 4, 4, 3);
    ctx.fillRect(cx + 8, cy + 4, 4, 3);
    if (stage >= 1) {
      const flicker = f % 2 === 0;
      ctx.fillStyle = "#d95b26";
      ctx.fillRect(cx, cy - (stage >= 2 ? 4 : 1), 6, stage >= 2 ? 6 : 3);
      ctx.fillStyle = "#f5b841";
      ctx.fillRect(cx + (flicker ? 1 : 2), cy - (stage >= 2 ? 7 : 2), 3, stage >= 2 ? 5 : 2);
    }

    // Draw Buck (left) and Doe (right) — closer together as vitality rises!
    const sep = stage === 0 ? 34 : stage <= 2 ? 22 : 14;
    const bob = f % 4 === 0 ? -1 : 0;
    const pal = { K: "#0a0a0a", W: "#f3f1eb", G: "#c49a52" };
    drawPixelSprite(ctx, PIXEL_BUCK, 152 - sep - 28, 82 + bob, 2, pal);
    drawPixelSprite(ctx, PIXEL_DOE, 168 + sep, 82 + (f % 4 === 2 ? -1 : 0), 2, pal);

    // Fireflies (stage 4!)
    if (stage === 4) {
      const flies = [
        [100 + ((f * 3) % 16), 66 + (f % 2) * 3],
        [205 - ((f * 2) % 14), 60 + ((f + 1) % 2) * 4],
        [145 + (f % 3) * 4, 48 - (f % 2) * 2],
        [178 - (f % 3) * 3, 54 + (f % 2) * 2]
      ];
      ctx.fillStyle = "#f5d78e";
      flies.forEach(([fx, fy]) => ctx.fillRect(fx, fy, 2, 2));
    }
  }

  function startForestAnim() {
    stopForestAnim();
    drawUsForest();
    FOREST_TIMER = setInterval(() => {
      FOREST_FRAME = (FOREST_FRAME + 1) % 24;
      drawUsForest();
    }, 550);
  }
  function stopForestAnim() {
    if (FOREST_TIMER) { clearInterval(FOREST_TIMER); FOREST_TIMER = null; }
  }

  function getAllDailyByDate() {
    const map = {};
    const dailyMove = STATE.settings?.daily_move || "pushups";
    for (const s of (STATE.sessions || [])) {
      const iso = s.session_date;
      if (!iso) continue;
      let credit = 0;
      let sawMoves = false;
      for (const rd of (s.rounds || [])) {
        if (rd.done === false) continue;
        for (const mv of (rd.moves || [])) {
          sawMoves = true;
          const r = Math.max(0, Number(mv.actual ?? mv.target ?? 0));
          if (r > 0) credit += calcDailyCreditForMove(mv.exercise, r, dailyMove);
        }
      }
      if (!sawMoves && (dailyMove === "pushups" || dailyMove === "knee_pushups")) {
        credit = Number(s.pushups || 0);
      }
      if (!map[iso]) map[iso] = { workout: 0, bonus: 0, total: 0 };
      map[iso].workout += credit;
      map[iso].total = map[iso].workout + map[iso].bonus;
    }
    for (const c of (STATE.daily_challenge_logs || [])) {
      if (c.kind === "band_pulls") continue;
      const iso = c.log_date;
      if (!iso) continue;
      if (!map[iso]) map[iso] = { workout: 0, bonus: 0, total: 0 };
      map[iso].bonus += Number(c.reps || 0);
      map[iso].total = map[iso].workout + map[iso].bonus;
    }
    return map;
  }

  function renderUsTab() {
    if (!STATE) return;
    const s = STATE.settings || {};
    const showForest = s.show_forest_anim !== false;
    if ($("usForestHeader")) $("usForestHeader").style.display = showForest ? "" : "none";
    if ($("usForestWrap")) $("usForestWrap").style.display = showForest ? "" : "none";

    if (showForest) {
      const { days, stage } = computeSevenDayVitality();
      const stageMeta = [
        { badge: "FADING", sub: "The woods are quiet — log a workout or walk to light the fire." },
        { badge: "SPARK LIT", sub: "A spark is lit — keep showing up to grow the meadow." },
        { badge: "GROWING", sub: "The meadow is waking up — steady progress!" },
        { badge: "ALIVE", sub: "Strong & steady — your forest is alive!" },
        { badge: "THRIVING", sub: "Built to Last — your forest is thriving!" }
      ][stage];

      if ($("usForestBadge")) {
        $("usForestBadge").textContent = stageMeta.badge;
        $("usForestBadge").className = `badge num ${stage >= 3 ? "green" : ""}`;
      }
      if ($("usForestSub")) $("usForestSub").textContent = stageMeta.sub;
      if ($("usForestCaption")) $("usForestCaption").textContent = `${days} of last 7 days active`;
      drawUsForest();
    } else {
      stopForestAnim();
    }

    // Partner Cards (Your live card + Partner card ready for live sync)
    const grid = $("usPartnerGrid");
    if (grid) {
      const myRole = s.profile_role === "hers" ? "hers" : "his";
      const myName = s.athlete_name || (myRole === "hers" ? "Doe" : "Buck");
      const displayMode = s.us_display_mode || "all";
      const today = STATE.stats?.today || todayISO();
      const todaySessions = (STATE.sessions || []).filter((x) => x.session_date === today);
      const todayRuns = (STATE.run_logs || []).filter((x) => x.run_date === today);
      const dc = STATE.stats?.daily_challenge || {};
      const dailyTotal = Number(dc.today_total || 0);
      const dailyGoal = Number(dc.goal || s.daily_100_goal || 100);
      const dailyHit = dailyTotal >= dailyGoal;
      const didWorkoutToday = todaySessions.length > 0 || todayRuns.length > 0;
      const wkCount = STATE.stats?.weekly_sessions_count || 0;
      const wkGoal = STATE.stats?.weekly_goal || 4;

      let badgeText = "";
      let badgeGreen = false;
      let myStatus = "";
      let cardActive = false;

      if (displayMode === "none") {
        badgeText = "Hidden";
        myStatus = "Activity display is turned off in Settings.";
      } else if (displayMode === "workouts_days") {
        badgeText = `${wkCount}/${wkGoal} days this wk`;
        badgeGreen = didWorkoutToday;
        cardActive = didWorkoutToday;
        myStatus = didWorkoutToday ? "Worked out today ✓" : "No workout logged today";
      } else if (displayMode === "workouts_detail") {
        badgeText = `${wkCount}/${wkGoal} days this wk`;
        badgeGreen = didWorkoutToday;
        cardActive = didWorkoutToday;
        const parts = [];
        if (todayRuns.length) parts.push(`${todayRuns.reduce((a, r) => a + Number(r.miles || 0), 0).toFixed(1)} mi Walk/Run`);
        if (todaySessions.length) parts.push(todaySessions[0].template_name);
        myStatus = parts.length ? parts.join(" · ") : "No workout logged today";
      } else if (displayMode === "daily_only") {
        badgeText = dailyHit ? "Daily ✓" : `${dailyTotal}/${dailyGoal}`;
        badgeGreen = dailyHit;
        cardActive = dailyHit;
        myStatus = dailyHit
          ? `Completed ${dailyTotal}/${dailyGoal} ${dc.move_short || "Daily"} ✓`
          : `${dailyTotal}/${dailyGoal} ${dc.move_short || "Daily"} today`;
      } else {
        const didToday = didWorkoutToday || dailyHit;
        badgeText = `${wkCount}/${wkGoal} days this wk`;
        badgeGreen = didToday;
        cardActive = didToday;
        const parts = [];
        if (todayRuns.length) parts.push(`${todayRuns.reduce((a, r) => a + Number(r.miles || 0), 0).toFixed(1)} mi Walk/Run`);
        if (todaySessions.length) parts.push(todaySessions[0].template_name);
        if (dailyTotal > 0) parts.push(`${dailyTotal}/${dailyGoal} ${dc.move_short || "Daily"}`);
        myStatus = parts.length ? parts.join(" · ") : "Nothing logged yet today";
      }

      const myCard = `
        <div class="us-partner-card ${cardActive ? "is-active-today" : ""}">
          <img src="./btl-${myRole}.png?v=23.1" alt="${esc(myName)}" />
          <div style="min-width:0;flex:1;">
            <div class="row-between" style="gap:6px;">
              <strong style="font-size:0.94rem;">${esc(myName)} (You)</strong>
              <span class="badge num ${badgeGreen ? "green" : ""}">${esc(badgeText)}</span>
            </div>
            <div style="font-size:0.78rem;color:var(--muted);margin-top:3px;">${esc(myStatus)}</div>
          </div>
        </div>`;

      const partnerRole = myRole === "his" ? "hers" : "his";
      const partnerTitle = partnerRole === "hers" ? "Doe" : "Buck";
      const partnerCard = `
        <div class="us-partner-card">
          <img src="./btl-${partnerRole}.png?v=23.1" alt="${esc(partnerTitle)}" />
          <div style="min-width:0;flex:1;">
            <div class="row-between" style="gap:6px;">
              <strong style="font-size:0.94rem;">${esc(partnerTitle)}</strong>
              <span class="badge">Not Linked</span>
            </div>
            <div style="font-size:0.78rem;color:var(--muted);margin-top:3px;">Ready for Couple Sync whenever you want to link both phones.</div>
          </div>
        </div>`;

      grid.innerHTML = myRole === "his" ? myCard + partnerCard : partnerCard + myCard;
    }

    renderUsCalendar();
  }

  function renderUsCalendar() {
    const today = STATE.stats?.today || todayISO();
    if (!CAL_SELECTED_ISO) CAL_SELECTED_ISO = today;

    if ($("calMonthTitle")) $("calMonthTitle").textContent = `${MONTH_NAMES[CAL_MONTH]} ${CAL_YEAR}`;

    const monthPrefix = `${CAL_YEAR}-${String(CAL_MONTH + 1).padStart(2, "0")}`;
    const dailyMap = getAllDailyByDate();
    const goal = Math.max(5, Number(STATE.stats?.daily_challenge?.goal || STATE.settings?.daily_100_goal || 100));
    const moveLabel = STATE.stats?.daily_challenge?.move_short || "Daily";

    const sessByDate = {};
    let monthWorkouts = 0;
    for (const s of (STATE.sessions || [])) {
      if (!s.session_date) continue;
      if (!sessByDate[s.session_date]) sessByDate[s.session_date] = [];
      sessByDate[s.session_date].push(s);
      if (s.session_date.startsWith(monthPrefix)) monthWorkouts += 1;
    }

    const runsByDate = {};
    let monthMiles = 0;
    for (const r of (STATE.run_logs || [])) {
      if (!r.run_date) continue;
      if (!runsByDate[r.run_date]) runsByDate[r.run_date] = [];
      runsByDate[r.run_date].push(r);
      if (r.run_date.startsWith(monthPrefix)) monthMiles += Number(r.miles || 0);
    }

    let monthDailyTotal = 0;
    let monthDailyHits = 0;
    for (const [iso, d] of Object.entries(dailyMap)) {
      if (iso.startsWith(monthPrefix)) {
        monthDailyTotal += Number(d.total || 0);
        if (d.total >= goal) monthDailyHits += 1;
      }
    }

    if ($("calTallies")) {
      $("calTallies").innerHTML = `
        <div class="cal-tally-box">
          <div class="cal-tally-val num">${monthWorkouts}</div>
          <div class="cal-tally-lbl">Workouts</div>
        </div>
        <div class="cal-tally-box">
          <div class="cal-tally-val num">${monthMiles.toFixed(1)} mi</div>
          <div class="cal-tally-lbl">Walk / Run</div>
        </div>
        <div class="cal-tally-box">
          <div class="cal-tally-val num">${monthDailyTotal.toLocaleString()}</div>
          <div class="cal-tally-lbl">${esc(moveLabel)} (${monthDailyHits}d✓)</div>
        </div>`;
    }

    const firstDow = new Date(CAL_YEAR, CAL_MONTH, 1).getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(CAL_YEAR, CAL_MONTH + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(`<div class="cal-cell is-empty"></div>`);

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${monthPrefix}-${String(day).padStart(2, "0")}`;
      const hasWo = Boolean(sessByDate[iso]?.length);
      const hasWr = Boolean(runsByDate[iso]?.length);
      const dEntry = dailyMap[iso];
      const dTot = Number(dEntry?.total || 0);
      const dHit = dTot >= goal;
      const hasAny = hasWo || hasWr || dHit;
      const isToday = iso === today;
      const isSel = iso === CAL_SELECTED_ISO;

      cells.push(`
        <button type="button" class="cal-cell ${hasAny ? "has-activity" : ""} ${isToday ? "is-today" : ""} ${isSel ? "is-selected" : ""}" onclick="window._selectCalDay('${iso}')">
          <span class="cal-day-num num">${day}</span>
          <div class="cal-badges">
            ${(hasWo || hasWr) ? `<span class="cal-dot-row">${hasWo ? `<span class="cal-dot wo"></span>` : ""}${hasWr ? `<span class="cal-dot wr"></span>` : ""}</span>` : ""}
            ${dTot > 0 ? `<span class="cal-daily-tag num ${dHit ? "hit" : ""}">${dTot}${dHit ? "✓" : ""}</span>` : ""}
          </div>
        </button>`);
    }

    if ($("calGrid")) $("calGrid").innerHTML = cells.join("");

    // Render Selected Day Detail Box
    const detailEl = $("calDayDetail");
    if (!detailEl) return;
    const selIso = CAL_SELECTED_ISO;
    const selSess = sessByDate[selIso] || [];
    const selRuns = runsByDate[selIso] || [];
    const selDaily = dailyMap[selIso] || { workout: 0, bonus: 0, total: 0 };

    const sessHtml = selSess.map((ls) => {
      const moveLines = (ls.rounds || []).map((rd, idx) => {
        const mvTxt = (rd.moves || []).map((m) => `${m.actual ?? m.target}${m.unit === "sec" ? "s" : ""} ${m.exercise}`).join(" · ");
        return `<div style="font-size:0.76rem;color:var(--muted);">Set ${idx + 1}: ${esc(mvTxt)}</div>`;
      }).join("");
      return `
        <div class="cal-detail-item">
          <div class="row-between" style="gap:8px;">
            <strong style="font-size:0.9rem;">${esc(ls.template_name)}</strong>
            <button class="btn btn-ghost btn-sm" type="button" onclick="window._deleteFreestyleSession('${esc(ls.id)}')">Undo</button>
          </div>
          <div style="font-size:0.76rem;color:var(--green);" class="num">${ls.total_reps || 0} total · ${fmtClock(ls.duration_sec)}</div>
          ${moveLines}
        </div>`;
    }).join("");

    const runHtml = selRuns.map((rl) => `
      <div class="cal-detail-item">
        <div class="row-between" style="gap:8px;">
          <strong style="font-size:0.9rem;">${esc(rl.preset_name || "Walk / Run")}</strong>
          <button class="btn btn-ghost btn-sm" type="button" onclick="window._deleteItem('run_logs','${esc(rl.id)}')">Undo</button>
        </div>
        <div style="font-size:0.78rem;color:var(--ocp-tan);" class="num">${Number(rl.miles || 0).toFixed(2)} mi · ${fmtClock(rl.duration_sec)} (${fmtPace(rl.miles, rl.duration_sec)})</div>
      </div>`).join("");

    detailEl.innerHTML = `
      <div class="row-between" style="align-items:center;gap:8px;">
        <strong style="font-size:0.94rem;">${esc(fmtLongDate(selIso))}</strong>
        <span class="num" style="font-size:0.82rem;color:${selDaily.total >= goal ? "var(--green)" : "var(--muted)"};font-weight:800;">
          ${esc(moveLabel)}: ${selDaily.total} / ${goal}${selDaily.total >= goal ? " ✓" : ""}
        </span>
      </div>
      ${runHtml}
      ${sessHtml}
      ${(!selSess.length && !selRuns.length && selDaily.total === 0) ? `<div style="font-size:0.82rem;color:var(--muted);">Nothing logged on this day.</div>` : ""}
      <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--hairline);">
        <span style="font-size:0.76rem;color:var(--muted);">Add ${esc(moveLabel)} for this day:</span>
        <input type="number" id="calDailyQty" class="dc-custom-input num" min="1" max="500" placeholder="Qty" />
        <button class="btn btn-sm btn-green" type="button" onclick="window._addDailyChallengeCustom('${esc(selIso)}','calDailyQty')">+ Add</button>
        ${selDaily.bonus > 0 ? `<button class="btn btn-ghost btn-sm" type="button" onclick="window._undoDailyChallenge('pushups','${esc(selIso)}')">Undo</button>` : ""}
      </div>`;
  }

  window._selectCalDay = (iso) => {
    CAL_SELECTED_ISO = iso;
    renderUsCalendar();
  };

  // ==================== TAB 4: SETTINGS ====================
  window._selectProfileRole = (role) => {
    const r = role === "hers" ? "hers" : "his";
    if ($("setProfileRole")) $("setProfileRole").value = r;
    document.querySelectorAll(".btl-role-card").forEach((c) => c.classList.toggle("active", c.dataset.role === r));
    if (r === "hers") {
      if ($("setDailyMove") && $("setDailyMove").value === "pushups") $("setDailyMove").value = "knee_pushups";
      if ($("setDailyGoal") && Number($("setDailyGoal").value) === 100) $("setDailyGoal").value = "30";
    } else {
      if ($("setDailyMove") && $("setDailyMove").value === "knee_pushups") $("setDailyMove").value = "pushups";
      if ($("setDailyGoal") && Number($("setDailyGoal").value) === 30) $("setDailyGoal").value = "100";
    }
  };

  function renderSettings() {
    const s = STATE.settings || {};
    const role = s.profile_role === "hers" ? "hers" : "his";
    const avatarSrc = role === "hers" ? "./btl-hers.png?v=23.1" : "./btl-his.png?v=23.1";
    if ($("profileChipImg")) $("profileChipImg").src = avatarSrc;
    if ($("profileChipName")) $("profileChipName").textContent = s.athlete_name || (role === "hers" ? "Doe" : "Buck");
    if ($("setProfileRole")) $("setProfileRole").value = role;
    document.querySelectorAll(".btl-role-card").forEach((c) => c.classList.toggle("active", c.dataset.role === role));
    if ($("setAthleteName")) $("setAthleteName").value = s.athlete_name || "Joshua";
    if ($("setDailyMove")) $("setDailyMove").value = s.daily_move || "pushups";
    if ($("setDailyGoal")) $("setDailyGoal").value = Number(s.daily_100_goal || 100);
    if ($("setWeeklyGoal")) $("setWeeklyGoal").value = String(s.weekly_goal || 4);
    if ($("setUsDisplayMode")) $("setUsDisplayMode").value = s.us_display_mode || "all";
    if ($("setShowForestAnim")) $("setShowForestAnim").checked = s.show_forest_anim !== false;
    if ($("setDaily100Enabled")) $("setDaily100Enabled").checked = s.daily_100_enabled !== false;
    if ($("setAudioCues")) $("setAudioCues").checked = s.audio_cues !== false;
    if ($("setVoiceCues")) $("setVoiceCues").checked = s.voice_cues !== false;
  }

  function renderAll() {
    renderToday();
    renderHoldTimerStrip();
    renderDailyChallenge();
    renderRunUI();
    renderSettings();
    if (ACTIVE_TAB === "us") renderUsTab();
  }

  async function loadState() {
    STATE = await api("/api/state");
    renderAll();
  }

  // ==================== EVENTS ====================
  function bindEvents() {
    function applyTheme(theme) {
      const t = theme === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = t;
      try { localStorage.setItem("mr_theme", t); } catch {}
      $("btnThemeDark")?.classList.toggle("active", t === "dark");
      $("btnThemeLight")?.classList.toggle("active", t === "light");
      if ($("metaThemeColor")) $("metaThemeColor").setAttribute("content", t === "light" ? "#d8d1c2" : "#0e120d");
    }
    applyTheme(document.documentElement.dataset.theme || "dark");
    $("btnThemeDark")?.addEventListener("click", () => applyTheme("dark"));
    $("btnThemeLight")?.addEventListener("click", () => applyTheme("light"));

    document.querySelectorAll(".nav-btn, .dock-btn, .settings-gear-btn").forEach((b) => {
      b.addEventListener("click", () => {
        switchTab(b.dataset.tab);
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    });

    // Calendar month navigation
    $("btnCalPrev")?.addEventListener("click", () => {
      CAL_MONTH -= 1;
      if (CAL_MONTH < 0) { CAL_MONTH = 11; CAL_YEAR -= 1; }
      renderUsCalendar();
    });
    $("btnCalNext")?.addEventListener("click", () => {
      CAL_MONTH += 1;
      if (CAL_MONTH > 11) { CAL_MONTH = 0; CAL_YEAR += 1; }
      renderUsCalendar();
    });

    // Walk / Run Mode Tabs
    document.querySelectorAll(".wr-mode-btn").forEach((b) => {
      b.addEventListener("click", () => {
        WR_BUILDER_MODE = b.dataset.wrmode || "simple";
        renderRunBuilder();
      });
    });

    // Walk / Run Console Controls
    $("btnRunStartPause")?.addEventListener("click", () => {
      if (RUN_STATE.running) stopRunEngine(true);
      else startRunEngine();
    });
    $("btnRunNextStage")?.addEventListener("click", () => advanceRunBlock(false));
    $("btnRunReset")?.addEventListener("click", () => loadRunPlan(RUN_STATE.plan, RUN_STATE.linkedWorkout));
    $("btnRunFinishLog")?.addEventListener("click", async () => {
      stopRunEngine(false);
      const linked = RUN_STATE.linkedWorkout;
      const defaultMi = RUN_STATE.gpsMiles > 0.05
        ? Number(RUN_STATE.gpsMiles.toFixed(2))
        : Number((RUN_STATE.plan?.blocks || []).reduce((a, b) => a + Number(b.miles || 0), 0).toFixed(2));
      const enteredMi = prompt("Confirm total miles for this Walk / Run:", String(defaultMi || 1.0));
      if (enteredMi === null) { renderRunUI(); return; }
      const miles = Math.max(0, Number(enteredMi) || 0);
      const runDate = linked?.iso || todayISO();
      const res = await api("/api/run_logs", "POST", {
        preset_name: RUN_STATE.plan?.name || "Walk / Run",
        run_date: runDate,
        miles,
        duration_sec: Math.max(60, RUN_STATE.elapsedSec),
        notes: ""
      });
      STATE = res.state;

      if (linked && linked.iso) {
        const draft = getDraft(linked.iso);
        const ex = draft.sets[linked.setIdx]?.items?.[linked.exIdx];
        if (ex) {
          ex.done = true;
          if (miles > 0) ex.amount = miles;
          setDraft(linked.iso, draft);
        }
        RUN_STATE.linkedWorkout = null;
        showToast(`Logged ${miles.toFixed(2)} mi & checked off in Workout ✓`);
        switchTab("today");
      } else {
        showToast(`Saved ${miles.toFixed(2)} mi to ${fmtLongDate(runDate)} ✓`);
      }

      RUN_STATE.elapsedSec = 0;
      RUN_STATE.gpsMiles = 0;
      RUN_STATE.blockIdx = 0;
      RUN_STATE.blockStartMiles = 0;
      RUN_STATE.intSet = 1;
      RUN_STATE.goalAnnounced = false;
      renderAll();
    });

    // Manual Walk / Run Log Modal
    $("btnManualLogRun")?.addEventListener("click", () => {
      if ($("mrDate")) $("mrDate").value = todayISO();
      openModal("manualRunModal");
    });
    $("manualRunForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await api("/api/run_logs", "POST", {
        preset_name: $("mrName").value.trim() || "Walk / Run",
        run_date: $("mrDate").value || todayISO(),
        miles: Math.max(0, Number($("mrMiles").value || 0)),
        duration_sec: Math.max(60, Math.round(Number($("mrMin").value || 20) * 60)),
        notes: $("mrNotes").value.trim()
      });
      STATE = res.state;
      closeModal("manualRunModal");
      renderAll();
      showToast("Walk / Run logged ✓");
    });

    // Settings Form
    $("settingsProfileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const role = $("setProfileRole")?.value === "hers" ? "hers" : "his";
      const dailyGoalVal = Math.max(5, Math.min(500, Number($("setDailyGoal")?.value || 100)));
      const res = await api("/api/settings", "POST", {
        profile_role: role,
        athlete_name: $("setAthleteName").value.trim() || (role === "hers" ? "Doe" : "Buck"),
        daily_move: $("setDailyMove")?.value || "pushups",
        daily_100_goal: dailyGoalVal,
        daily_pushup_goal: dailyGoalVal,
        weekly_goal: Math.max(1, Number($("setWeeklyGoal").value || 4)),
        us_display_mode: $("setUsDisplayMode")?.value || "all",
        show_forest_anim: $("setShowForestAnim") ? $("setShowForestAnim").checked : true,
        daily_100_enabled: $("setDaily100Enabled") ? $("setDaily100Enabled").checked : true,
        audio_cues: $("setAudioCues") ? $("setAudioCues").checked : true,
        voice_cues: $("setVoiceCues") ? $("setVoiceCues").checked : true
      });
      STATE = res.state;
      renderAll();
      showToast("Settings saved ✓");
    });

    // Check for Update + Backup/Import
    $("btnCheckPwaUpdate")?.addEventListener("click", async () => {
      showToast("Checking for latest update...");
      try {
        if ("serviceWorker" in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          for (const r of regs) await r.update().catch(() => {});
        }
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      } catch {}
      setTimeout(() => window.location.reload(), 250);
    });
    $("btnExportBackup")?.addEventListener("click", async () => {
      const payload = await api("/api/export");
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `built-to-last-backup-${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Backup exported ✓");
    });
    $("btnImportBackup")?.addEventListener("click", () => $("importBackupFile")?.click());
    $("importBackupFile")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const res = await api("/api/import", "POST", parsed);
        STATE = res.state || (await api("/api/state"));
        renderAll();
        showToast("Backup restored ✓");
      } catch (err) {
        showToast(`Import failed: ${err.message || "Invalid JSON file"}`);
      } finally {
        e.target.value = "";
      }
    });

    document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(b.dataset.close)));
    document.querySelectorAll(".modal-backdrop").forEach((bd) => bd.addEventListener("click", (e) => {
      if (e.target === bd) bd.classList.remove("open");
    }));
  }

  bindEvents();
  loadState();
  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
