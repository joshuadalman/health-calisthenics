/* HEALTH & CALISTHENICS — Offline-First LocalStorage API Engine
 * 100% parity with server.py so the exact same app runs offline on iPhone PWA (GitHub Pages)
 * with zero laptop dependency and zero personal data ever leaving the device.
 */
(() => {
  "use strict";

  const STORE_KEY = "hc_offline_db_v1";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function isoDaysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function nowIso() {
    return new Date().toISOString().slice(0, 19);
  }

  function uid(prefix) {
    return `${prefix}_${Math.random().toString(16).slice(2, 10)}`;
  }

  function getSeed() {
    return window.OFFLINE_SEED || {
      default_settings: {},
      equipment_meta: [],
      exercise_library: [],
      exercise_cues: [],
      program_tracks: {},
      ladders_meta: {},
      joint_primer: [],
      default_templates: [],
      default_run_presets: []
    };
  }

  function loadDb() {
    const seed = getSeed();
    let db = null;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) db = JSON.parse(raw);
    } catch {}
    if (!db || typeof db !== "object") {
      db = {
        settings: clone(seed.default_settings || {}),
        rep_logs: [],
        daily_challenge_logs: [],
        templates: clone(seed.default_templates || []),
        sessions: [],
        checkins: [],
        run_presets: clone(seed.default_run_presets || []),
        run_logs: []
      };
      saveDb(db);
      return db;
    }

    // Merge newly added default settings/templates/run presets seamlessly on app updates without wiping user data!
    db.settings = { ...clone(seed.default_settings || {}), ...(db.settings || {}) };
    db.rep_logs = Array.isArray(db.rep_logs) ? db.rep_logs : [];
    db.daily_challenge_logs = Array.isArray(db.daily_challenge_logs) ? db.daily_challenge_logs : [];
    db.templates = Array.isArray(db.templates) ? db.templates : [];
    db.sessions = Array.isArray(db.sessions) ? db.sessions : [];
    db.checkins = Array.isArray(db.checkins) ? db.checkins : [];
    db.run_presets = Array.isArray(db.run_presets) ? db.run_presets : [];
    db.run_logs = Array.isArray(db.run_logs) ? db.run_logs : [];

    let dirty = false;
    const TARGET_TPL_VER = 212;
    const shouldRefreshDefaults = Number(db.template_version || 0) < TARGET_TPL_VER;
    // Remove retired legacy templates and migrate any saved schedule references
    const retiredIds = new Set(["tpl_josh_10x", "tpl_simple_10x_grinder", "tpl_100_band_chinups"]);
    const beforeLen = db.templates.length;
    db.templates = db.templates.filter((t) => !retiredIds.has(t.id));
    if (db.templates.length !== beforeLen) dirty = true;
    if (Array.isArray(db.settings?.custom_schedule)) {
      for (const d of db.settings.custom_schedule) {
        if (d && d.ref === "tpl_josh_10x") {
          d.ref = "tpl_barbara_scaled";
          d.label = "'Barbara' 5-Round Full-Body Benchmark";
          dirty = true;
        }
      }
    }
    const tplById = new Map(db.templates.map((t, i) => [t.id, i]));
    for (const dt of (seed.default_templates || [])) {
      if (!tplById.has(dt.id)) {
        db.templates.push(clone(dt));
        dirty = true;
      } else if (shouldRefreshDefaults) {
        db.templates[tplById.get(dt.id)] = clone(dt);
        dirty = true;
      }
    }
    if (shouldRefreshDefaults) {
      db.template_version = TARGET_TPL_VER;
      dirty = true;
    }
    const rpIds = new Set(db.run_presets.map((p) => p.id));
    for (const dr of (seed.default_run_presets || [])) {
      if (!rpIds.has(dr.id)) {
        db.run_presets.push(clone(dr));
        dirty = true;
      }
    }
    if (dirty) saveDb(db);
    return db;
  }

  function saveDb(db) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(db));
    } catch (e) {
      console.error("Offline storage save failed:", e);
    }
  }

  function computeStats(db) {
    const s = db.settings || {};
    const goal = Math.max(5, Number(s.daily_100_goal || s.daily_pushup_goal || 100));
    const tIso = todayIso();
    const nowD = new Date(`${tIso}T12:00:00`);
    const todayWd = (nowD.getDay() + 6) % 7; // Mon=0..Sun=6
    const monD = new Date(nowD);
    monD.setDate(nowD.getDate() - todayWd);
    const monIso = `${monD.getFullYear()}-${String(monD.getMonth() + 1).padStart(2, "0")}-${String(monD.getDate()).padStart(2, "0")}`;

    const dailyPush = {};
    const dailyAll = {};
    const exTotals = {};
    const exBestSet = {};

    for (const r of db.rep_logs) {
      const d = r.log_date;
      const reps = Number(r.reps || 0);
      const ex = String(r.exercise || "");
      const exL = ex.toLowerCase();
      dailyAll[d] = (dailyAll[d] || 0) + reps;
      exTotals[ex] = (exTotals[ex] || 0) + reps;
      if (reps > (exBestSet[ex] || 0)) exBestSet[ex] = reps;
      if (exL.includes("push-up") || exL.includes("pushup") || exL.includes("burpee") || exL.includes("bodybuilder")) {
        dailyPush[d] = (dailyPush[d] || 0) + reps;
      }
    }

    const todayPushups = dailyPush[tIso] || 0;
    const last14 = [];
    for (let off = 13; off >= 0; off--) {
      const day = isoDaysAgo(off);
      last14.push({
        date: day,
        pushups: dailyPush[day] || 0,
        total_reps: dailyAll[day] || 0,
        hit_goal: (dailyPush[day] || 0) >= goal
      });
    }

    const weekCut = isoDaysAgo(6);
    const weekPush = Object.entries(dailyPush).reduce((acc, [k, v]) => (k >= weekCut ? acc + v : acc), 0);
    const totalPushups = Object.values(dailyPush).reduce((a, b) => a + b, 0);
    const totalPullups = Object.entries(exTotals).reduce((acc, [k, v]) => {
      const l = k.toLowerCase();
      return (l.includes("pull-up") || l.includes("pullup") || l.includes("chin-up")) ? acc + v : acc;
    }, 0);

    // Effective Weekly Working Sets (1.0x for <=5 sets, 0.7x for 6-7, 0.4x for 8+ light micro-rounds)
    let weekPushEff = 0, weekPullEff = 0, weekLegEff = 0, weekCoreEff = 0, weekPullReps = 0;
    const weekActiveDates = new Set();
    const grouped = new Map();
    for (const r of db.rep_logs) {
      if (r.log_date < weekCut) continue;
      weekActiveDates.add(r.log_date);
      const gkey = `${r.log_date}||${(r.notes || "").trim()}||${(r.exercise || "").trim().toLowerCase()}`;
      if (!grouped.has(gkey)) grouped.set(gkey, []);
      grouped.get(gkey).push(r);
    }
    for (const [gkey, rows] of grouped.entries()) {
      const n = rows.length;
      const w = n <= 5 ? 1.0 : n <= 7 ? 0.7 : 0.4;
      const eff = n * w;
      const exL = gkey.split("||")[2] || "";
      const catL = String(rows[0].category || "").toLowerCase();
      const repsSum = rows.reduce((a, x) => a + Number(x.reps || 0), 0);
      if (["pull-up", "pullup", "chin-up", "row", "face pull", "pull-apart", "scapular", "prone", "superman", "towel", "lat"].some((k) => exL.includes(k)) || catL === "pull") {
        weekPullEff += eff;
        weekPullReps += repsSum;
      } else if (["push-up", "pushup", "dip", "chest press", "bodybuilder", "burpee", "pike", "dive-bomber"].some((k) => exL.includes(k)) || catL === "push") {
        weekPushEff += eff;
      } else if (["squat", "lunge", "bridge", "deadlift", "rdl", "swing", "hamstring", "leg"].some((k) => exL.includes(k)) || catL === "legs") {
        weekLegEff += eff;
      } else if (["plank", "hollow", "flutter", "core", "v-up", "sit-up", "climber", "quadraplex", "side bridge", "dead bug", "bird-dog"].some((k) => exL.includes(k)) || catL === "core") {
        weekCoreEff += eff;
      }
    }
    const weekPushSets = Math.round(weekPushEff);
    const weekPullSets = Math.round(weekPullEff);
    const weekLegSets = Math.round(weekLegEff);
    const weekCoreSets = Math.round(weekCoreEff);

    let pushPullRatio = 0;
    let pushPullStatus = "no_data";
    if (weekPushSets === 0 && weekPullSets === 0) {
      pushPullRatio = 0;
      pushPullStatus = "no_data";
    } else if (weekActiveDates.size < 2 || weekPushSets < 16) {
      pushPullRatio = weekPullSets > 0 ? Number((weekPushSets / weekPullSets).toFixed(2)) : weekPushSets;
      pushPullStatus = (weekPullSets > 0 && pushPullRatio <= 2.2) ? "balanced" : "building";
    } else if (weekPullSets === 0) {
      pushPullRatio = weekPushSets;
      pushPullStatus = "push_heavy";
    } else {
      pushPullRatio = Number((weekPushSets / weekPullSets).toFixed(2));
      pushPullStatus = pushPullRatio <= 2.2 ? "balanced" : "push_heavy";
    }

    // Weekly completed days
    const weekDoneDays = {};
    let weeklySessCount = 0;
    for (const ws of db.sessions) {
      if (ws.session_date >= monIso) {
        weekDoneDays[ws.session_date] = ws.template_name;
        weeklySessCount += 1;
      }
    }
    for (const wr of db.run_logs) {
      if (wr.run_date >= monIso) {
        weekDoneDays[wr.run_date] = wr.preset_name;
        weeklySessCount += 1;
      }
    }
    const weeklyGoal = Math.max(1, Number(s.weekly_goal || 4));

    // Readiness benchmarks
    const bestPushSet = Math.max(
      0,
      ...db.checkins.map((c) => Number(c.max_pushups || 0)),
      Number(exBestSet["Push-Ups"] || 0),
      Number(exBestSet["Standard Push-Up"] || 0)
    );
    const bestPullSet = Math.max(
      0,
      ...db.checkins.map((c) => Number(c.max_pullups || 0)),
      Number(exBestSet["Wide-Grip Pull-Ups"] || 0),
      Number(exBestSet["Wide-Grip Pull-Up"] || 0),
      Number(exBestSet["Pull-Ups"] || 0)
    );

    let bestRunPaceSec = 0;
    let totalMiles = 0;
    let weekMiles = 0;
    let prevWeekMiles = 0;
    const prevWeekStart = isoDaysAgo(13);
    const prevWeekEnd = isoDaysAgo(7);
    for (const rr of db.run_logs) {
      const mi = Number(rr.miles || 0);
      const sec = Number(rr.duration_sec || 0);
      totalMiles += mi;
      if (rr.run_date >= weekCut) weekMiles += mi;
      else if (rr.run_date >= prevWeekStart && rr.run_date <= prevWeekEnd) prevWeekMiles += mi;
      if (mi >= 1.5 && sec > 0) {
        const pace = Math.round(sec / mi);
        if (bestRunPaceSec === 0 || pace < bestRunPaceSec) bestRunPaceSec = pace;
      }
    }
    totalMiles = Number(totalMiles.toFixed(2));
    weekMiles = Number(weekMiles.toFixed(2));
    prevWeekMiles = Number(prevWeekMiles.toFixed(2));
    const safeCapMiles = Number(Math.max(4.0, prevWeekMiles * 1.15).toFixed(1));
    const mileageGuard = (prevWeekMiles >= 3.0 && weekMiles > safeCapMiles) ? "caution" : "safe";

    // 72h Local Muscle Recovery
    const recCut = isoDaysAgo(3);
    const mLoad = { chest: 0, shoulders: 0, back: 0, arms: 0, core: 0, legs: 0 };
    for (const r of db.rep_logs) {
      if (r.log_date < recCut) continue;
      const dObj = new Date(`${r.log_date}T12:00:00`);
      const ageDays = Math.max(0, Math.round((nowD - dObj) / 86400000));
      const decay = ({ 0: 1.0, 1: 0.65, 2: 0.35, 3: 0.15 })[ageDays] ?? 0.1;
      const exL = String(r.exercise || "").toLowerCase();
      const catL = String(r.category || "").toLowerCase();
      const reps = Number(r.reps || 0);
      if (exL.includes("push-up") || exL.includes("pushup") || exL.includes("floor press") || exL.includes("dip")) {
        mLoad.chest += reps * 1.0 * decay;
        mLoad.shoulders += reps * 0.55 * decay;
        mLoad.arms += reps * 0.5 * decay;
      } else if (exL.includes("pike") || exL.includes("overhead") || exL.includes("dive")) {
        mLoad.shoulders += reps * 1.3 * decay;
        mLoad.arms += reps * 0.6 * decay;
      } else if (exL.includes("pull-up") || exL.includes("chin-up") || exL.includes("row") || exL.includes("face pull") || exL.includes("pull-apart") || exL.includes("scapular") || catL === "pull") {
        mLoad.back += reps * 1.8 * decay;
        mLoad.arms += reps * 0.8 * decay;
      } else if (exL.includes("curl") || exL.includes("tricep") || exL.includes("sphinx") || catL === "arms") {
        mLoad.arms += reps * 1.1 * decay;
      } else if (exL.includes("squat") || exL.includes("lunge") || exL.includes("deadlift") || exL.includes("bridge") || exL.includes("swing") || catL === "legs") {
        mLoad.legs += reps * 0.9 * decay;
      } else if (exL.includes("plank") || exL.includes("hollow") || exL.includes("crunch") || exL.includes("flutter") || exL.includes("climber") || exL.includes("dead bug") || exL.includes("bird-dog") || catL === "core") {
        mLoad.core += reps * 0.8 * decay;
      } else if (exL.includes("burpee") || exL.includes("bodybuilder")) {
        mLoad.chest += reps * 1.0 * decay;
        mLoad.legs += reps * 1.0 * decay;
        mLoad.core += reps * 0.8 * decay;
      }
    }
    const muscleRecovery = {};
    for (const [k, load] of Object.entries(mLoad)) {
      const pct = Math.max(20, Math.min(100, Math.round(100 - load * 1.2)));
      muscleRecovery[k] = {
        pct,
        status: pct >= 80 ? "fresh" : pct >= 55 ? "moderate" : "fatigued"
      };
    }

    const DAILY_MOVE_META = {
      pushups: { label: "Push-Ups", short: "Push-Ups" },
      knee_pushups: { label: "Knee Push-Ups", short: "Knee Push-Ups" },
      squats: { label: "Air Squats", short: "Air Squats" },
      pullups: { label: "Pull-Ups / Chin-Ups", short: "Pull-Ups" },
      situps: { label: "Sit-Ups", short: "Sit-Ups" }
    };

    function normalizeDailyExercises(settings) {
      if (Array.isArray(settings?.daily_exercises) && settings.daily_exercises.length) {
        return settings.daily_exercises
          .filter((x) => x && String(x.name || "").trim())
          .map((x, idx) => ({
            id: String(x.id || `daily_${idx}`),
            name: String(x.name).trim(),
            goal: Math.max(5, Math.min(1000, Number(x.goal || 50)))
          }));
      }
      const legacyKey = DAILY_MOVE_META[settings?.daily_move] ? settings.daily_move : "pushups";
      const meta = DAILY_MOVE_META[legacyKey] || { label: "Push-Ups" };
      return [{ id: legacyKey, name: meta.label, goal: Math.max(5, Number(settings?.daily_100_goal || settings?.daily_pushup_goal || 100)) }];
    }

    function calcPushupCredit(exName, reps) {
      const l = String(exName || "").toLowerCase();
      if (l.includes("step-back burpee") || l.includes("step back burpee") || l.includes("no push-up") || l.includes("no pushup") || l.includes("half burpee")) return 0;
      if (l.includes("navy seal") || l.includes("3-push-up") || l.includes("3 push-up") || l.includes("3-pushup") || l.includes("3-pump") || l.includes("3 pump")) return reps * 3;
      if (l.includes("2-push-up") || l.includes("2 push-up") || l.includes("2-pushup") || l.includes("2-pump") || l.includes("2 pump")) return reps * 2;
      if (l.includes("push-up") || l.includes("pushup") || l.includes("burpee") || l.includes("bodybuilder")) return reps;
      return 0;
    }

    function calcDailyExerciseCredit(exName, reps, item) {
      const l = String(exName || "").trim().toLowerCase();
      const target = String(item?.name || item?.id || "").trim().toLowerCase();
      const id = String(item?.id || "").trim().toLowerCase();
      if (!l || reps <= 0) return 0;
      const targetSingular = target.length > 3 && target.endsWith("s") ? target.slice(0, -1) : target;
      if (target && (l === target || l.includes(target) || (targetSingular.length >= 2 && l.includes(targetSingular)))) {
        if (l.includes("navy seal") || l.includes("3-push-up") || l.includes("3 push-up") || l.includes("3-pump")) return reps * 3;
        if (l.includes("2-push-up") || l.includes("2 push-up") || l.includes("2-pump")) return reps * 2;
        return reps;
      }
      const isPushTarget = id === "pushups" || id === "knee_pushups" || target.includes("push-up") || target.includes("pushup") || target === "p/u" || target === "pu";
      if (isPushTarget) {
        if (l === "p/u" || l.includes("p/u") || /\bpu\b/.test(l)) return reps;
        return calcPushupCredit(exName, reps);
      }
      if (id === "squats" || target.includes("squat")) {
        return l.includes("squat") ? reps : 0;
      }
      if (id === "pullups" || target.includes("pull-up") || target.includes("pullup") || target.includes("chin-up")) {
        return (l.includes("pull-up") || l.includes("pullup") || l.includes("chin-up") || l.includes("chinup")) ? reps : 0;
      }
      if (id === "situps" || target.includes("sit-up") || target.includes("situp")) {
        return (l.includes("sit-up") || l.includes("situp") || l.includes("crunch")) ? reps : 0;
      }
      return 0;
    }

    // Multi-Exercise Daily Tracker (auto-credits matching exercises from workouts!)
    const dailyList = normalizeDailyExercises(s);
    const primaryDaily = dailyList[0] || { id: "pushups", name: "Push-Ups", goal: 100 };
    const dailyMove = DAILY_MOVE_META[s.daily_move] ? s.daily_move : primaryDaily.id;
    const dcCut = isoDaysAgo(29);

    // Map per-item workout + manual totals across last 30 days
    const itemWorkoutByDate = {};
    const itemBonusByDate = {};
    for (const it of dailyList) {
      itemWorkoutByDate[it.id] = {};
      itemBonusByDate[it.id] = {};
    }

    for (const ws of db.sessions) {
      if (ws.session_date < dcCut) continue;
      for (const it of dailyList) {
        let credit = 0;
        let sawMoves = false;
        for (const rd of (ws.rounds || [])) {
          if (rd.done === false) continue;
          for (const mv of (rd.moves || [])) {
            sawMoves = true;
            const r = Math.max(0, Number(mv.actual ?? mv.target ?? 0));
            if (r > 0) credit += calcDailyExerciseCredit(mv.exercise, r, it);
          }
        }
        if (!sawMoves && (it.id === "pushups" || it.id === "knee_pushups")) {
          credit = Number(ws.pushups || 0);
        }
        if (credit > 0) {
          itemWorkoutByDate[it.id][ws.session_date] = (itemWorkoutByDate[it.id][ws.session_date] || 0) + credit;
        }
      }
    }

    const dcBandPulls = {};
    let dcCanUndo = false;
    let dcCanUndoBand = false;
    let dcMaxLog = 0;
    const validIds = new Set(dailyList.map((it) => it.id));
    for (const c of db.daily_challenge_logs) {
      const reps = Number(c.reps || 0);
      if (c.kind === "band_pulls") {
        if (c.log_date >= dcCut) {
          dcBandPulls[c.log_date] = (dcBandPulls[c.log_date] || 0) + reps;
          if (c.log_date === tIso) dcCanUndoBand = true;
        }
        continue;
      }
      if (reps > dcMaxLog) dcMaxLog = reps;
      // Match exact id, or map legacy "pushups" logs to the first configured daily item
      const targetId = validIds.has(c.kind) ? c.kind : (c.kind === "pushups" || !c.kind ? primaryDaily.id : null);
      if (targetId && c.log_date >= dcCut) {
        itemBonusByDate[targetId][c.log_date] = (itemBonusByDate[targetId][c.log_date] || 0) + reps;
        if (c.log_date === tIso && targetId === primaryDaily.id) dcCanUndo = true;
      }
    }

    const dailyItemsSummary = dailyList.map((it) => {
      const wToday = itemWorkoutByDate[it.id][tIso] || 0;
      const bToday = itemBonusByDate[it.id][tIso] || 0;
      const totToday = wToday + bToday;
      return {
        id: it.id,
        name: it.name,
        goal: it.goal,
        today_workout: wToday,
        today_bonus: bToday,
        today_total: totToday,
        hit: totToday >= it.goal,
        can_undo: bToday > 0
      };
    });

    const dcLast30 = [];
    let dcDaysHit30 = 0;
    let dcTotal30 = 0;
    for (let off = 29; off >= 0; off--) {
      const dIso = isoDaysAgo(off);
      let dayTot = 0;
      let dayWork = 0;
      let dayBonus = 0;
      let allHit = dailyList.length > 0;
      for (const it of dailyList) {
        const w = itemWorkoutByDate[it.id][dIso] || 0;
        const b = itemBonusByDate[it.id][dIso] || 0;
        dayWork += w;
        dayBonus += b;
        dayTot += w + b;
        if ((w + b) < it.goal) allHit = false;
      }
      if (allHit) dcDaysHit30 += 1;
      dcTotal30 += dayTot;
      dcLast30.push({
        date: dIso,
        day_num: Number(dIso.slice(8)),
        workout: dayWork,
        bonus: dayBonus,
        total: dayTot,
        band_pulls: dcBandPulls[dIso] || 0,
        hit: allHit
      });
    }
    let dcStreak = 0;
    const todayAllHit = dailyItemsSummary.length > 0 && dailyItemsSummary.every((x) => x.hit);
    let sOff = todayAllHit ? 0 : 1;
    while (sOff < 365) {
      const cIso = isoDaysAgo(sOff);
      const hitOnDay = dailyList.length > 0 && dailyList.every((it) => ((itemWorkoutByDate[it.id][cIso] || 0) + (itemBonusByDate[it.id][cIso] || 0)) >= it.goal);
      if (hitOnDay) { dcStreak += 1; sOff += 1; }
      else break;
    }

    const bestDensity = Math.max(0, ...db.sessions.map((x) => Number(x.reps_per_min || 0)));
    const bestPullSession = Math.max(0, ...db.sessions.map((x) => Number(x.pullups || 0)));
    const pSummary = dailyItemsSummary[0] || { today_workout: 0, today_bonus: 0, today_total: 0, goal: goal, name: "Push-Ups" };

    return {
      today: tIso,
      today_weekday: todayWd,
      week_monday: monIso,
      week_done_days: weekDoneDays,
      weekly_sessions_count: weeklySessCount,
      weekly_goal: weeklyGoal,
      muscle_recovery: muscleRecovery,
      daily_challenge: {
        goal: pSummary.goal,
        move: dailyMove,
        move_label: pSummary.name,
        move_short: pSummary.name,
        today_workout: pSummary.today_workout,
        today_bonus: pSummary.today_bonus,
        today_total: pSummary.today_total,
        all_hit_today: todayAllHit,
        items: dailyItemsSummary,
        today_band_pulls: dcBandPulls[tIso] || 0,
        best_single_set: Math.max(dcMaxLog, bestPushSet),
        can_undo: dcCanUndo,
        can_undo_band: dcCanUndoBand,
        streak: dcStreak,
        days_hit_30: dcDaysHit30,
        total_30: dcTotal30,
        last30: dcLast30
      },
      prev_week_miles: prevWeekMiles,
      safe_cap_miles: safeCapMiles,
      mileage_guard: mileageGuard,
      daily_pushup_goal: goal,
      today_pushups: todayPushups,
      streak_days: dcStreak,
      week_pushups: weekPush,
      week_push_sets: weekPushSets,
      week_pull_sets: weekPullSets,
      week_leg_sets: weekLegSets,
      week_core_sets: weekCoreSets,
      week_pull_reps: weekPullReps,
      push_pull_ratio: pushPullRatio,
      push_pull_status: pushPullStatus,
      total_pushups: totalPushups,
      total_pullups: totalPullups,
      best_density: Number(bestDensity.toFixed(1)),
      best_pullup_session: bestPullSession,
      total_miles: totalMiles,
      week_miles: weekMiles,
      exercise_totals: exTotals,
      exercise_best_set: exBestSet,
      last14
    };
  }

  function buildState(db) {
    const seed = getSeed();
    const tIso = todayIso();
    return {
      settings: db.settings,
      equipment_meta: seed.equipment_meta || [],
      exercise_library: seed.exercise_library || [],
      ladders_meta: seed.ladders_meta || {},
      program_tracks: seed.program_tracks || {},
      joint_primer: seed.joint_primer || [],
      exercise_cues: seed.exercise_cues || [],
      stats: computeStats(db),
      today_logs: db.rep_logs.filter((r) => r.log_date === tIso).slice().reverse(),
      templates: db.templates,
      sessions: db.sessions,
      checkins: db.checkins.slice(0, 30),
      run_presets: db.run_presets,
      run_logs: db.run_logs,
      daily_challenge_logs: db.daily_challenge_logs
    };
  }

  async function request(url, method = "GET", body = null) {
    const db = loadDb();
    const m = String(method || "GET").toUpperCase();
    const path = String(url || "").split("?")[0];
    const now = nowIso();
    const tIso = todayIso();

    if (m === "GET" && path === "/api/state") {
      return buildState(db);
    }

    if (m === "GET" && path === "/api/export") {
      return {
        app: "Health & Calisthenics",
        exported_at: now,
        offline_db: db,
        data: buildState(db)
      };
    }

    if (m === "POST" && path === "/api/import") {
      const payload = body?.offline_db || body?.data || body || {};
      if (payload.settings && typeof payload.settings === "object") {
        db.settings = { ...db.settings, ...payload.settings };
      }
      if (Array.isArray(payload.sessions)) db.sessions = payload.sessions;
      if (Array.isArray(payload.checkins)) db.checkins = payload.checkins;
      if (Array.isArray(payload.run_logs)) db.run_logs = payload.run_logs;
      if (Array.isArray(payload.rep_logs)) db.rep_logs = payload.rep_logs;
      if (Array.isArray(payload.daily_challenge_logs)) db.daily_challenge_logs = payload.daily_challenge_logs;
      if (Array.isArray(payload.templates) && payload.templates.length) db.templates = payload.templates;
      if (Array.isArray(payload.run_presets) && payload.run_presets.length) db.run_presets = payload.run_presets;
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/settings") {
      db.settings = { ...db.settings, ...(body || {}) };
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/daily_challenge") {
      const action = String(body?.action || "add").toLowerCase();
      const rawKind = String(body?.kind || "pushups").trim() || "pushups";
      const logDate = String(body?.log_date || tIso);
      const firstId = (Array.isArray(db.settings?.daily_exercises) && db.settings.daily_exercises[0]?.id) || db.settings?.daily_move || "pushups";
      if (action === "undo") {
        for (let i = db.daily_challenge_logs.length - 1; i >= 0; i--) {
          const item = db.daily_challenge_logs[i];
          const matchesKind = item.kind === rawKind || (rawKind === firstId && (item.kind === "pushups" || !item.kind));
          if (item.log_date === logDate && matchesKind) {
            db.daily_challenge_logs.splice(i, 1);
            break;
          }
        }
        saveDb(db);
        return { state: buildState(db) };
      }
      const reps = Math.max(1, Math.min(1000, Number(body?.reps || 10)));
      db.daily_challenge_logs.push({ id: uid("dc"), log_date: logDate, kind: rawKind, reps, created_at: now });
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/reps") {
      db.rep_logs.push({
        id: body?.id || uid("rep"),
        log_date: String(body?.log_date || tIso),
        exercise: String(body?.exercise || "Push-Ups"),
        category: String(body?.category || "push").toLowerCase(),
        reps: Math.max(1, Number(body?.reps || 0)),
        notes: String(body?.notes || ""),
        created_at: now
      });
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/templates") {
      const tid = body?.id || uid("custom");
      const item = {
        id: tid,
        name: String(body?.name || "Custom Workout").trim(),
        category: String(body?.category || "Full Body"),
        gear: String(body?.gear || "zero").toLowerCase(),
        mode: String(body?.mode || "density").toLowerCase(),
        rest_sec: Math.max(15, Number(body?.rest_sec || 45)),
        est_min: Math.max(5, Number(body?.est_min || 15)),
        notes: String(body?.notes || ""),
        rounds: Array.isArray(body?.rounds) ? body.rounds : []
      };
      const idx = db.templates.findIndex((t) => t.id === tid);
      if (idx >= 0) db.templates[idx] = item;
      else db.templates.push(item);
      saveDb(db);
      return { state: buildState(db), id: tid };
    }

    if (m === "DELETE" && path.startsWith("/api/templates/")) {
      const tid = decodeURIComponent(path.split("/api/templates/")[1] || "");
      db.templates = db.templates.filter((t) => t.id !== tid);
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/sessions") {
      const rounds = Array.isArray(body?.rounds) ? body.rounds : [];
      const doneRounds = rounds.filter((r) => r.done !== false);
      const tname = String(body?.template_name || "Workout");
      const sdate = String(body?.session_date || tIso);
      const durSec = Math.max(1, Number(body?.duration_sec || 60));
      let totalReps = 0, pushSum = 0, pullSum = 0, squatSum = 0, bandSum = 0;

      for (const rd of doneRounds) {
        for (const mv of (rd.moves || [])) {
          const reps = Math.max(0, Number(mv.actual ?? mv.target ?? 0));
          if (reps <= 0) continue;
          const ex = String(mv.exercise || "Exercise");
          const exL = ex.toLowerCase();
          const cat = String(mv.category || "push").toLowerCase();
          totalReps += reps;
          if (exL.includes("step-back burpee") || exL.includes("step back burpee") || exL.includes("no push-up") || exL.includes("half burpee")) {
            // beginner no-push-up burpee: 0 push-ups
          } else if (exL.includes("navy seal") || exL.includes("3-push-up") || exL.includes("3 push-up") || exL.includes("3-pump") || exL.includes("3 pump")) {
            pushSum += reps * 3;
          } else if (exL.includes("2-push-up") || exL.includes("2 push-up") || exL.includes("2-pump") || exL.includes("2 pump")) {
            pushSum += reps * 2;
          } else if (exL.includes("push-up") || exL.includes("pushup") || exL.includes("burpee") || exL.includes("bodybuilder")) {
            pushSum += reps;
          }
          if (exL.includes("pull-up") || exL.includes("pullup") || exL.includes("chin-up")) pullSum += reps;
          if (exL.includes("squat") || exL.includes("lunge")) squatSum += reps;
          if (exL.includes("band") || exL.includes("tricep") || exL.includes("bicep")) bandSum += reps;
          db.rep_logs.push({
            id: uid("rep"),
            log_date: sdate,
            exercise: ex,
            category: cat,
            reps,
            notes: tname,
            created_at: now
          });
        }
      }
      const rpm = Number((totalReps / Math.max(0.5, durSec / 60)).toFixed(1));
      const prev = db.sessions.find((s) => s.template_name === tname) || null;
      const comparison = prev ? {
        prev_date: prev.session_date,
        prev_reps: Number(prev.total_reps || 0),
        delta_reps: totalReps - Number(prev.total_reps || 0),
        prev_rpm: Number(prev.reps_per_min || 0),
        delta_rpm: Number((rpm - Number(prev.reps_per_min || 0)).toFixed(1))
      } : null;

      const sess = {
        id: uid("sess"),
        session_date: sdate,
        template_id: String(body?.template_id || ""),
        template_name: tname,
        total_reps: totalReps,
        pushups: pushSum,
        pullups: pullSum,
        squats: squatSum,
        band_reps: bandSum,
        duration_sec: durSec,
        reps_per_min: rpm,
        rpe: String(body?.rpe || "solid"),
        vest_lbs: 0,
        notes: String(body?.notes || ""),
        rounds,
        created_at: now
      };
      db.sessions.unshift(sess);
      saveDb(db);
      return {
        state: buildState(db),
        summary: {
          template_id: sess.template_id,
          template_name: tname,
          rounds_done: doneRounds.length,
          total_reps: totalReps,
          pushups: pushSum,
          pullups: pullSum,
          squats: squatSum,
          band_reps: bandSum,
          duration_sec: durSec,
          reps_per_min: rpm,
          rpe: sess.rpe,
          comparison
        }
      };
    }

    if (m === "DELETE" && path.startsWith("/api/sessions/")) {
      const sid = decodeURIComponent(path.split("/api/sessions/")[1] || "");
      db.sessions = db.sessions.filter((s) => s.id !== sid);
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/checkins") {
      db.checkins.unshift({
        id: uid("chk"),
        check_date: String(body?.check_date || tIso),
        weight_lbs: body?.weight_lbs != null ? Number(body.weight_lbs) : null,
        waist_in: body?.waist_in != null ? Number(body.waist_in) : null,
        max_pushups: Number(body?.max_pushups || 0),
        max_pullups: Number(body?.max_pullups || 0),
        notes: String(body?.notes || ""),
        created_at: now
      });
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "DELETE" && path.startsWith("/api/checkins/")) {
      const cid = decodeURIComponent(path.split("/api/checkins/")[1] || "");
      db.checkins = db.checkins.filter((c) => c.id !== cid);
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/run_presets") {
      const pid = body?.id || uid("runp");
      const item = {
        id: pid,
        name: String(body?.name || "Custom Walk / Run").trim(),
        notes: String(body?.notes || ""),
        kind: String(body?.kind || "phases"),
        phases: Array.isArray(body?.phases) ? body.phases : [],
        blocks: Array.isArray(body?.blocks) ? body.blocks : undefined,
        intervals: body?.intervals && typeof body.intervals === "object" ? body.intervals : undefined
      };
      const idx = db.run_presets.findIndex((p) => p.id === pid);
      if (idx >= 0) db.run_presets[idx] = item;
      else db.run_presets.push(item);
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "DELETE" && path.startsWith("/api/run_presets/")) {
      const pid = decodeURIComponent(path.split("/api/run_presets/")[1] || "");
      db.run_presets = db.run_presets.filter((p) => p.id !== pid);
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "POST" && path === "/api/run_logs") {
      db.run_logs.unshift({
        id: uid("run"),
        run_date: String(body?.run_date || tIso),
        preset_name: String(body?.preset_name || "Run / Walk"),
        miles: Number(Number(body?.miles || 0).toFixed(2)),
        duration_sec: Math.max(1, Number(body?.duration_sec || 60)),
        intervals_done: Number(body?.intervals_done || 0),
        ruck_lbs: 0,
        notes: String(body?.notes || ""),
        created_at: now
      });
      saveDb(db);
      return { state: buildState(db) };
    }

    if (m === "DELETE" && path.startsWith("/api/run_logs/")) {
      const rid = decodeURIComponent(path.split("/api/run_logs/")[1] || "");
      db.run_logs = db.run_logs.filter((r) => r.id !== rid);
      saveDb(db);
      return { state: buildState(db) };
    }

    return { state: buildState(db) };
  }

  window.OfflineAPI = { request };
})();
