/* HEALTH & CALISTHENICS — Personal Longevity, RIR Wave, Science Gap-Filler, Sore Swaps & GPS Run/Walk */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  let STATE = {
    settings: {
      athlete_name: "Joshua",
      equipment: ["pullup_bar", "bands"],
      pr_pushups: 35,
      pr_pullups: 8,
      pr_squats: 16,
      pr_plank: 90,
      use_531_scaling: true,
      cycle_week: 1,
      winter_no_run: false,
      off_days: [5, 6],
      auto_rest_timer: false,
      ladders: { push: 0, pull: 0, legs: 0, bands: 0 }
    },
    ladders_meta: {},
    stats: { last14: [], muscle_recovery: {} },
    templates: [],
    sessions: [],
    checkins: [],
    run_presets: [],
    run_logs: [],
    exercise_library: []
  };

  let ACTIVE_GEAR = "my_gear";
  let ACTIVE_CAT = "all";
  let ACTIVE_EX_CAT = "all";
  let EX_SEARCH = "";
  let ACTIVE_WORKOUT = null;
  let REST_LEFT = 0;
  let REST_TIMER = null;
  let SELECTED_ANCHORS = new Set(["tpl_barbara_scaled", "tpl_navy_seal_burpees"]);
  let ACTIVE_SORE_AREA = "back";
  let SELECTED_DAY_IDX = null;
  let ACTIVE_MODIFY_TAB = "sore";
  let ACTIVE_GOAL_PLAN = "";
  let PENDING_SWAP_PROMPT = null;
  const FS_DRAFT_KEY = "dp_freestyle_draft_v21";

  const PREBUILT_WORKOUTS = [
    // FULL BODY (Prison-Cell / Bodyweight Grit)
    {
      id: "pb_navy_seal_burpees",
      category: "full",
      name: "Navy Seal Burpees",
      desc: "Classic prison-cell grinder. Drop down, do 3 push-ups with a knee drive between each, then stand up = 1 rep. Zero jumping, all grit. Change reps per set to match your energy.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Navy Seal Burpees", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_10_count_bodybuilders",
      category: "full",
      name: "10-Count Bodybuilders",
      desc: "Smooth prison-yard conditioning flow: squat down, kick back, push-up, plank jack out-in, hop up, stand tall. Steady breathing, zero wasted motion.",
      sets: Array.from({ length: 5 }, () => [
        { name: "10-Count Bodybuilders", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_6_count_burpees_100",
      category: "full",
      name: "100 Burpee Breakdown (10 × 10)",
      desc: "Simple mental-toughness session. Knock out 10 crisp 6-count burpees (squat, plank, push-up, stand), catch your breath, check it off, and repeat.",
      sets: Array.from({ length: 10 }, () => [
        { name: "6-Count Burpees", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_prison_basics_3",
      category: "full",
      name: "Prison Cell Basics (Squat · Push · Pull)",
      desc: "Hit air squats, push-ups, and band pull-ups back to back, rest as needed, then check off the set. Tap Duplicate if you feel like going for 10 rounds.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 },
        { name: "Push-Ups", category: "push", unit: "reps", amount: 20 },
        { name: "Band Pull-Ups", category: "pull", unit: "reps", amount: 5 }
      ])
    },

    // UPPER
    {
      id: "pb_prison_push_pull",
      category: "upper",
      name: "Prison Push & Pull",
      desc: "Balanced chest and back superset. Do your band push-ups, step right to the bar or bands for pull-ups, rest as needed. Keeps shoulders healthy and strong.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Band Push-Ups", category: "push", unit: "reps", amount: 20 },
        { name: "Wide-Arm Band Pull-Ups", category: "pull", unit: "reps", amount: 5 }
      ])
    },
    {
      id: "pb_back_chin_rows",
      category: "upper",
      name: "Bar & Band Back Builder",
      desc: "Focused pulling strength for lats, upper back, and grip. Strict controlled reps on chin-ups followed right away by band rows.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Band Chin-Ups", category: "pull", unit: "reps", amount: 5 },
        { name: "Band Rows", category: "pull", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_pushup_pyramid",
      category: "upper",
      name: "Push-Up Pyramid (10-15-20-15-10)",
      desc: "Classic bodyweight chest ladder. Work up to a peak set of 20, then come back down. Adjust any set's reps to match how your arms feel today.",
      sets: [
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 10 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 15 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 20 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 15 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 10 }]
      ]
    },
    {
      id: "pb_band_arm_pump",
      category: "upper",
      name: "Quick Band Arm Pump",
      desc: "Fast 10-minute arm session with resistance bands. Alternate curls and tricep pushdowns with short rest for a clean pump.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Band Curls", category: "arms", unit: "reps", amount: 15 },
        { name: "Band Triceps", category: "arms", unit: "reps", amount: 15 }
      ])
    },

    // LOWER
    {
      id: "pb_squat_lunge_burner",
      category: "lower",
      name: "Prison Squat & Lunge Burner",
      desc: "No-equipment leg session. Controlled air squats followed immediately by alternating lunges. Burns fast without beating up your lower back.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 },
        { name: "Alternating Lunges", category: "legs", unit: "reps", amount: 20 }
      ])
    },
    {
      id: "pb_wallsit_squats",
      category: "lower",
      name: "Wall Sit & Squat Grinder",
      desc: "Hold the wall sit with thighs parallel, then stand straight up and knock out air squats. Tap ⏱ on the Wall Sit row if you want a countdown.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Wall Sit", category: "legs", unit: "sec", amount: 45 },
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 }
      ])
    },
    {
      id: "pb_100_air_squats",
      category: "lower",
      name: "100 Air Squats (5 × 20)",
      desc: "Fast, simple lower-body flush. Five sets of 20 crisp bodyweight squats — great on days you feel stiff or just want blood flow in your legs.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 }
      ])
    },

    // CORE
    {
      id: "pb_prison_core",
      category: "core",
      name: "Prison Cell Core (Plank & Sit-Ups)",
      desc: "Straightforward ab and lower-back brace. Hold a tight plank, then knock out controlled sit-ups. Adjust seconds or reps anytime.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Plank", category: "core", unit: "sec", amount: 30 },
        { name: "Sit-Ups", category: "core", unit: "reps", amount: 20 }
      ])
    },
    {
      id: "pb_hang_plank",
      category: "core",
      name: "Dead Hang & Plank Toughness",
      desc: "Grip strength, shoulder decompression, and rock-solid core bracing. Hang loose on the bar to open your shoulders, then drop straight into a strict plank.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Dead Hang", category: "pull", unit: "sec", amount: 30 },
        { name: "Plank", category: "core", unit: "sec", amount: 45 }
      ])
    },
    {
      id: "pb_quick_core_flush",
      category: "core",
      name: "Quick 5-Min Core Flush",
      desc: "Low-impact core brace you can do anywhere. Great as a light recovery day or quick morning wake-up.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Plank", category: "core", unit: "sec", amount: 30 },
        { name: "Glute Bridges", category: "legs", unit: "reps", amount: 15 },
        { name: "Flutter Kicks", category: "core", unit: "reps", amount: 20 }
      ])
    }
  ];

  const PREBUILT_CAT_LABELS = {
    full: "Full Body",
    upper: "Upper",
    lower: "Lower",
    core: "Core"
  };

  function isTimedExerciseName(name) {
    const l = String(name || "").toLowerCase();
    return l.includes("(sec)") || l.includes("plank") || l.includes("hang") || l.includes("hold") || l.includes("wall sit");
  }

  function isTimedItem(it) {
    if (!it) return false;
    if (it.unit === "sec") return true;
    if (it.unit === "reps") return false;
    return isTimedExerciseName(it.name);
  }

  let BW_UNIT = "reps";
  let BW_EXTRA_UNIT = "reps";
  let BW_TARGET_SET = "last";
  let BW_PREBUILT_CAT = "full";
  let BW_PREBUILT_OPEN = false;

  function bwUid(prefix = "bw") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  // Active Countdown Helper (hidden completely unless tapped on a timed exercise row)
  const INLINE_HOLD_TIMER = {
    phase: "idle", // idle | prep | running | paused | done
    mode: "countdown", // countdown | stopwatch
    targetSec: 30,
    elapsedMs: 0,
    prepLeft: 0,
    startedAt: 0,
    lastBeepSec: -1,
    intervalId: null,
    linkedIso: null,
    linkedKind: "set",
    linkedSetIdx: 0,
    linkedExIdx: null,
    linkedName: ""
  };

  function fmtHoldClock(sec) {
    const s = Math.max(0, Math.round(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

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
          <div class="hold-timer-clock num" id="holdTimerClockVal">${fmtHoldClock(displaySec)}</div>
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

  function completeTimedExerciseItem(iso, kind, setIdx, exIdx, actualSecs) {
    if (!iso || exIdx === null || exIdx === undefined) return;
    const draft = getFreestyleDraft(iso);
    const list = kind === "extra" ? draft.extras : (draft.sets[setIdx]?.items || []);
    const ex = list[exIdx];
    if (!ex) return;
    if (!draft.startedAt) draft.startedAt = Date.now();
    ex.done = true;
    if (actualSecs > 0) ex.amount = actualSecs;
    setFreestyleDraft(iso, draft);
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
      completeTimedExerciseItem(
        INLINE_HOLD_TIMER.linkedIso,
        INLINE_HOLD_TIMER.linkedKind,
        INLINE_HOLD_TIMER.linkedSetIdx,
        INLINE_HOLD_TIMER.linkedExIdx,
        INLINE_HOLD_TIMER.targetSec
      );
      renderHoldTimerStrip();
      return;
    }
    const clk = $("holdTimerClockVal");
    if (clk) clk.textContent = fmtHoldClock(rem);
  }

  window._startHoldTimer = (sec = 30, mode = "countdown", iso = null, kind = "set", setIdx = 0, exIdx = null, name = "") => {
    stopHoldTimerLoop();
    INLINE_HOLD_TIMER.mode = "countdown";
    INLINE_HOLD_TIMER.targetSec = Math.max(5, Math.min(600, Number(sec) || 30));
    INLINE_HOLD_TIMER.elapsedMs = 0;
    INLINE_HOLD_TIMER.linkedIso = iso;
    INLINE_HOLD_TIMER.linkedKind = kind || "set";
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
    window._startHoldTimer(
      INLINE_HOLD_TIMER.targetSec,
      "countdown",
      INLINE_HOLD_TIMER.linkedIso,
      INLINE_HOLD_TIMER.linkedKind,
      INLINE_HOLD_TIMER.linkedSetIdx,
      INLINE_HOLD_TIMER.linkedExIdx,
      INLINE_HOLD_TIMER.linkedName
    );
  };

  window._stopAndLogHold = () => {
    if (INLINE_HOLD_TIMER.phase === "running") {
      INLINE_HOLD_TIMER.elapsedMs = Date.now() - INLINE_HOLD_TIMER.startedAt;
    }
    stopHoldTimerLoop();
    const secs = Math.max(1, Math.round(INLINE_HOLD_TIMER.elapsedMs / 1000));
    completeTimedExerciseItem(
      INLINE_HOLD_TIMER.linkedIso,
      INLINE_HOLD_TIMER.linkedKind,
      INLINE_HOLD_TIMER.linkedSetIdx,
      INLINE_HOLD_TIMER.linkedExIdx,
      secs
    );
    INLINE_HOLD_TIMER.phase = "idle";
    renderHoldTimerStrip();
  };

  window._resetHoldTimer = () => {
    stopHoldTimerLoop();
    INLINE_HOLD_TIMER.phase = "idle";
    INLINE_HOLD_TIMER.elapsedMs = 0;
    INLINE_HOLD_TIMER.linkedIso = null;
    INLINE_HOLD_TIMER.linkedKind = "set";
    INLINE_HOLD_TIMER.linkedSetIdx = 0;
    INLINE_HOLD_TIMER.linkedExIdx = null;
    INLINE_HOLD_TIMER.linkedName = "";
    renderHoldTimerStrip();
  };

  function loadAllFreestyleDrafts() {
    try {
      const raw = localStorage.getItem(FS_DRAFT_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  function saveAllFreestyleDrafts(all) {
    try { localStorage.setItem(FS_DRAFT_KEY, JSON.stringify(all)); } catch {}
  }
  function normalizeDraft(d) {
    if (d && Array.isArray(d.sets)) {
      const sets = d.sets.length
        ? d.sets.map((st, idx) => ({
            id: st.id || `set_${idx + 1}`,
            items: Array.isArray(st.items)
              ? st.items.map((it) => ({
                  id: it.id || bwUid("ex"),
                  name: String(it.name || "Exercise"),
                  category: it.category || guessMoveCategory(it.name),
                  unit: it.unit === "sec" ? "sec" : "reps",
                  amount: Math.max(1, Number(it.amount || it.repsPerSet || 10)),
                  done: Boolean(it.done)
                }))
              : []
          }))
        : [{ id: "set_1", items: [] }];
      const extras = Array.isArray(d.extras)
        ? d.extras.map((it) => ({
            id: it.id || bwUid("ext"),
            name: String(it.name || "Exercise"),
            category: it.category || guessMoveCategory(it.name),
            unit: it.unit === "sec" ? "sec" : "reps",
            amount: Math.max(1, Number(it.amount || 10)),
            done: Boolean(it.done)
          }))
        : [];
      return { title: String(d.title || ""), description: String(d.description || ""), startedAt: d.startedAt || null, sets, extras };
    }
    // Backwards-compatible migration from older flat items draft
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
            unit: isTimedItem(it) ? "sec" : "reps",
            amount: Math.max(1, Number(it.repsPerSet || 10)),
            done: Array.isArray(it.sets) && it.sets.length > 0
          }))
        }],
        extras: []
      };
    }
    return { title: "", description: "", startedAt: null, sets: [{ id: "set_1", items: [] }], extras: [] };
  }
  function getFreestyleDraft(iso) {
    const all = loadAllFreestyleDrafts();
    return normalizeDraft(all[iso]);
  }
  function setFreestyleDraft(iso, draft) {
    const all = loadAllFreestyleDrafts();
    if (!draft) {
      delete all[iso];
    } else {
      const norm = normalizeDraft(draft);
      const hasAny = norm.title || norm.sets.length > 1 || norm.sets.some((s) => s.items.length > 0) || norm.extras.length > 0;
      if (!hasAny) delete all[iso];
      else all[iso] = norm;
    }
    saveAllFreestyleDrafts(all);
  }
  function guessMoveCategory(name) {
    const l = String(name || "").toLowerCase();
    if (l.includes("pull") || l.includes("chin") || l.includes("row") || l.includes("lat")) return "pull";
    if (l.includes("squat") || l.includes("lunge") || l.includes("calf") || l.includes("leg") || l.includes("bridge")) return "legs";
    if (l.includes("plank") || l.includes("sit-up") || l.includes("situp") || l.includes("crunch") || l.includes("core") || l.includes("ab") || l.includes("hollow")) return "core";
    if (l.includes("curl") || l.includes("tricep") || l.includes("bicep")) return "arms";
    return "push";
  }
  function isPlanViewEnabled() {
    return Boolean(STATE.settings?.show_workout_plan);
  }

  const GOAL_PLANS = [
    {
      id: "joint_longevity",
      title: "Longevity & Joint Resilience",
      tag: "Low Impact · Back-Safe",
      bestFor: "Best if you want pain-free strength, lower-back protection, better posture, and steady sustainable energy.",
      splitPills: ["Upper 1:1", "Single-Leg", "Mobility Flush", "Back & Rotators", "Spine-Safe Core"],
      workouts: ["tpl_strength_upper", "tpl_split_squat_legs", "tpl_joint_flush", "tpl_shoulder_armor_pull", "tpl_mcgill_core"],
      zeroFallbacks: ["tpl_overhead_armor", "tpl_split_squat_legs", "tpl_joint_flush", "tpl_zero_bar_back", "tpl_mcgill_core"],
      cardioRef: "run_pure_walk_30"
    },
    {
      id: "lean_conditioning",
      title: "Fat Loss & Conditioning",
      tag: "High Pace · Sweat & Stamina",
      bestFor: "Best if you want to lean out, build work capacity, and keep your cardio engine sharp for PT tests.",
      splitPills: ["Barbara 5-Rd", "Spine-Safe Core", "Legs & Glutes", "Back & Posture", "12-Rd Cindy"],
      workouts: ["tpl_barbara_scaled", "tpl_mcgill_core", "tpl_strength_lower", "tpl_shoulder_armor_pull", "tpl_cindy_12"],
      zeroFallbacks: ["tpl_century_club", "tpl_mcgill_core", "tpl_split_squat_legs", "tpl_zero_bar_back", "tpl_juarez_valley"],
      cardioRef: "run_tactical_30"
    },
    {
      id: "arm_hypertrophy",
      title: "Arms & Upper-Body Size",
      tag: "Hypertrophy · Elbow-Safe Pump",
      bestFor: "Best if you want bigger biceps, triceps, chest, and shoulders — spaced 48h apart so elbows stay healthy.",
      splitPills: ["Upper Strength", "Legs & Glutes", "Dedicated Arms", "Spine-Safe Core", "Wide Pull & Push"],
      workouts: ["tpl_strength_upper", "tpl_strength_lower", "tpl_bar_arms", "tpl_mcgill_core", "tpl_wide_pull_builder"],
      zeroFallbacks: ["tpl_push_matrix", "tpl_split_squat_legs", "tpl_prison_arms_zero", "tpl_mcgill_core", "tpl_zero_bar_back"],
      cardioRef: "run_zone2_walk"
    },
    {
      id: "pullup_strength",
      title: "Pull-Up & All-Around Strength",
      tag: "Max Pull-Ups · Balanced Base",
      bestFor: "Best if your #1 goal is driving your pull-up numbers higher while keeping strong legs, core, and pressing.",
      splitPills: ["Pull-Up Pyramid", "Legs & Glutes", "Spine-Safe Core", "Wide Pull-Ups", "Upper 1:1"],
      workouts: ["tpl_armstrong_pyramid", "tpl_strength_lower", "tpl_mcgill_core", "tpl_wide_pull_builder", "tpl_strength_upper"],
      zeroFallbacks: ["tpl_zero_bar_back", "tpl_posterior_sprint", "tpl_mcgill_core", "tpl_split_squat_legs", "tpl_overhead_armor"],
      cardioRef: "run_zone2_walk"
    }
  ];

  const WAVE_META = {
    1: { pct: 0.65, label: "WEEK 1 · BASE", desc: "Groove strict form and build steady momentum." },
    2: { pct: 0.75, label: "WEEK 2 · BUILD", desc: "Sweet spot for strength & muscle — crisp controlled reps." },
    3: { pct: 0.85, label: "WEEK 3 · PEAK", desc: "Hardest week — push high-effort sets before recovery week." },
    4: { pct: 0.55, label: "WEEK 4 · LIGHT", desc: "Light recovery week — let joints, shoulders, and lower back rebound stronger." }
  };

  let RUN_STATE = {
    preset: null, running: false, phaseIdx: 0, phaseRound: 1, phaseStartMiles: 0,
    mode: "run", secLeft: 180, elapsedSec: 0, intervalsDone: 0, gpsMiles: 0,
    lastPos: null, gpsWatchId: null, wakeLock: null, timerId: null
  };

  function showToast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => t.classList.remove("show"), 2600);
  }
  window.showToast = showToast;
  function openModal(id) { $(id)?.classList.add("open"); }
  function closeModal(id) { $(id)?.classList.remove("open"); }

  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  function fmtMinSecHuman(sec) {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m > 0 && r > 0) return `${m}:${String(r).padStart(2, "0")}`;
    return m > 0 ? `${m}:00` : `${r}s`;
  }
  function fmtPace(miles, sec) {
    if (!miles || miles <= 0 || !sec || sec <= 0) return "—";
    const spm = sec / miles;
    return `${Math.floor(spm / 60)}:${String(Math.round(spm % 60)).padStart(2, "0")} /mi`;
  }

  function playTone(freq = 880, durMs = 150, count = 1) {
    if (STATE.settings?.audio_cues === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = playTone._ctx || (playTone._ctx = new AC());
      if (ctx.state === "suspended") ctx.resume();
      for (let i = 0; i < count; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * ((durMs + 90) / 1000);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + durMs / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + durMs / 1000 + 0.02);
      }
    } catch {}
  }

  function speakCue(text) {
    if (!$("chkRunVoice")?.checked) return;
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.05;
        window.speechSynthesis.speak(u);
      }
    } catch {}
  }

  const IS_STATIC_HOST = (() => {
    const h = window.location.hostname;
    if (window.location.protocol === "file:") return true;
    if (h === "localhost" || h === "127.0.0.1" || h.startsWith("192.168.") || h.startsWith("10.") || h.endsWith(".local")) return false;
    return true;
  })();

  async function api(url, method = "GET", body = null) {
    if (IS_STATIC_HOST && window.OfflineAPI) {
      return window.OfflineAPI.request(url, method, body);
    }
    const opts = { method, headers: {} };
    if (body !== null) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    try {
      const res = await fetch(url, opts);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      return data;
    } catch (err) {
      if (window.OfflineAPI) return window.OfflineAPI.request(url, method, body);
      throw err;
    }
  }

  async function loadState() {
    STATE = await api("/api/state");
    if (!RUN_STATE.preset && STATE.run_presets?.length) {
      selectRunPreset(STATE.run_presets[0].id, false);
    }
    renderAll();
  }

  // ==================== NAVIGATION (4 CLEAN TABS + SUB-TABS) ====================
  function switchSubTab(group, sub) {
    const panel = $(`tab-${group}`);
    if (!panel) return;
    panel.querySelectorAll(".sub-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.sub === `${group}:${sub}`));
    panel.querySelectorAll(".sub-panel").forEach((p) => p.classList.toggle("active", p.id === `sub-${group}-${sub}`));
  }

  function switchTab(tab, sub = null) {
    let main = tab;
    let subTarget = sub;
    if (tab === "progress") { main = "profile"; subTarget = null; }
    else if (tab === "settings") { main = "settings"; subTarget = null; }
    else if (tab === "exercises") { main = "train"; subTarget = "skills"; }
    document.querySelectorAll(".nav-btn, .dock-btn, .settings-gear-btn").forEach((x) => x.classList.toggle("active", x.dataset.tab === main));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${main}`));
    if (subTarget) switchSubTab(main, subTarget);
  }

  // ==================== 4-WEEK WAVE CALISTHENICS AUTO-SCALER ====================
  function getCycleWeek() {
    const w = Number(STATE.settings?.cycle_week || 1);
    return WAVE_META[w] ? w : 1;
  }

  function getCycleNumber() {
    const fromState = Number(STATE.settings?.cycle_number || 0);
    if (fromState >= 1) return fromState;
    try {
      const saved = Number(localStorage.getItem("dp_cycle_number") || 1);
      return saved >= 1 ? saved : 1;
    } catch { return 1; }
  }

  function scaleMoveTarget531(exName, baseTarget, roundCount, overrideWeek = null) {
    const s = STATE.settings || {};
    const week = (overrideWeek && WAVE_META[overrideWeek]) ? overrideWeek : getCycleWeek();
    const wave = WAVE_META[week];
    const base = Math.max(1, Number(baseTarget || 10));
    if (!s.use_531_scaling) return base;

    const ex = String(exName || "").toLowerCase();
    const prPush = Math.max(5, Number(s.pr_pushups || 35));
    const prPull = Math.max(1, Number(s.pr_pullups || 8));
    const prSplit = Math.max(4, Number(s.pr_squats || 16));
    const prPlank = Math.max(20, Number(s.pr_plank || 90));

    // Plank & core isometric holds scale cleanly from Strict Plank Hold (sec)
    if (ex.includes("side plank")) {
      return Math.max(15, Math.round((prPlank * 0.5 * wave.pct) / 5) * 5);
    }
    if (ex.includes("plank") && (ex.includes("(sec)") || ex.includes("hold"))) {
      return Math.max(20, Math.round((prPlank * wave.pct) / 5) * 5);
    }
    if (ex.includes("(sec)") || ex.includes("hold")) {
      return Math.max(15, Math.round((base * (wave.pct / 0.75)) / 5) * 5);
    }

    // Divide working volume cleanly by round count so 10-round circuits stay crisp and 3-5 round strength days push harder
    const setDivisor = roundCount >= 8 ? 3.2 : roundCount >= 5 ? 2.2 : 1.55;

    if ((ex.includes("pull-up") || ex.includes("pullup") || ex.includes("chin-up")) && !ex.includes("scapular")) {
      // Science leverage adjustment: wide-grip / explosive / archer / L-sit pull-ups are ~65% of standard pull-up max; chin-ups ~110%
      const isHardPull = ex.includes("wide") || ex.includes("archer") || ex.includes("chest-to-bar") || ex.includes("explosive") || ex.includes("l-sit") || ex.includes("commando") || ex.includes("towel");
      const isChin = ex.includes("chin-up") || ex.includes("underhand") || ex.includes("neutral");
      const effPull = isHardPull ? prPull * 0.65 : (isChin ? prPull * 1.1 : prPull);
      return Math.max(1, Math.round((effPull * wave.pct) / (roundCount >= 8 ? 2.8 : 1.45)));
    }
    if (ex.includes("push-up") || ex.includes("pushup")) {
      // Scale harder leverage variations down appropriately so targets stay realistic and joint-safe
      const isHardPush = ex.includes("diamond") || ex.includes("pike") || ex.includes("dive") || ex.includes("pseudo") || ex.includes("decline") || ex.includes("archer") || ex.includes("tempo") || ex.includes("close");
      const effPush = isHardPush ? prPush * 0.58 : prPush;
      return Math.max(3, Math.round((effPush * wave.pct) / setDivisor));
    }
    if (ex.includes("split squat") || ex.includes("lunge") || ex.includes("pistol")) {
      // Unilateral lower-body movements scale directly from Split Squats per leg
      return Math.max(4, Math.round((prSplit * wave.pct) / (roundCount >= 8 ? 2.4 : 1.35)));
    }
    if (ex.includes("squat")) {
      // Bilateral bodyweight squats scale gently relative to split squat strength
      const isHardSquat = ex.includes("pause") || ex.includes("goblet") || ex.includes("tempo");
      const effSquat = isHardSquat ? prSplit * 1.25 : prSplit * 1.85;
      return Math.max(6, Math.round((effSquat * wave.pct) / setDivisor));
    }
    // Everything else (bands, burpees, dead bugs, bird-dogs, rows) scales cleanly with the RIR wave relative to Week 2 (75%)
    return Math.max(1, Math.round(base * (wave.pct / 0.75)));
  }

  function hasEquipmentForTemplate(t) {
    const g = (t.gear || "zero").toLowerCase();
    if (g === "zero") return true;
    const owned = new Set(STATE.settings.equipment || []);
    if (g === "kettlebell" || g === "dumbbells" || g === "curl_bar") return owned.has(g);
    const allEx = (t.rounds || []).flatMap((r) => (r.moves || []).map((m) => String(m.exercise || "").toLowerCase()));
    const needsBar = allEx.some((x) => x.includes("pull-up") || x.includes("chin-up") || x.includes("hanging") || x.includes("scapular"));
    const needsBand = allEx.some((x) => x.includes("band"));
    if (needsBar && !owned.has("pullup_bar")) return false;
    if (needsBand && !owned.has("bands")) return false;
    if (!needsBar && !needsBand && !owned.has("pullup_bar") && !owned.has("bands")) return false;
    return true;
  }

  function findExerciseByName(name) {
    const lib = STATE.exercise_library || [];
    const n = String(name || "").trim().toLowerCase();
    if (!n) return null;
    let found = lib.find((e) => e.name.toLowerCase() === n || (e.aliases || []).some((a) => a.toLowerCase() === n));
    if (found) return found;
    return lib.find((e) => n.includes(e.name.toLowerCase()) || e.name.toLowerCase().includes(n) || (e.aliases || []).some((a) => n.includes(a.toLowerCase())));
  }

  function getCueForMove(exName) {
    const ex = findExerciseByName(exName);
    if (ex?.key_cue) return ex.key_cue;
    const l = String(exName || "").toLowerCase();
    for (const [k, v] of (STATE.exercise_cues || [])) {
      if (l.includes(k)) return v;
    }
    return "Controlled lower · full lockout · crisp form";
  }

  function getOwnedGearWeights(gearKey) {
    const gw = STATE.settings?.gear_weights || {};
    const arr = Array.isArray(gw[gearKey]) ? gw[gearKey] : [];
    return arr.map(Number).filter((x) => x > 0).sort((a, b) => a - b);
  }

  function inferMoveGearKey(exName, tplGear) {
    const l = String(exName || "").toLowerCase();
    if (l.includes("kettlebell") || l.includes("kb ") || tplGear === "kettlebell") return "kettlebell";
    if (l.includes("ez-bar") || l.includes("curl bar") || tplGear === "curl_bar") return "curl_bar";
    if (l.includes("dumbbell") || l.includes("db ") || tplGear === "dumbbells") return "dumbbells";
    return "";
  }

  function inferMoveGearWeight(exName, tplGear) {
    const gk = inferMoveGearKey(exName, tplGear);
    if (!gk) return 0;
    const wts = getOwnedGearWeights(gk);
    return wts.length ? wts[Math.floor(wts.length / 2)] : 0;
  }

  // ==================== "WHAT THIS WORKOUT DID FOR ME" IMPACT ANALYZER ====================
  function describeSessionImpact(sess) {
    const parts = [];
    const push = Number(sess.pushups || 0);
    const pull = Number(sess.pullups || 0);
    const legs = Number(sess.squats || 0);
    const bands = Number(sess.band_reps || 0);
    const total = Number(sess.total_reps || 0);
    if (push > 0) parts.push(`Chest, front delts & triceps (${push} push reps)`);
    if (pull > 0) parts.push(`Lats, upper back & grip (${pull} pull-ups)`);
    if (bands > 0) parts.push(`Rotator cuff & arm endurance (${bands} band/arm reps)`);
    if (legs > 0) parts.push(`Quads, glutes & work capacity (${legs} leg reps)`);
    if (!parts.length && total > 0) parts.push(`Core stability, conditioning & total-body durability (${total} reps)`);

    const benefits = [];
    if (push > 0 && pull > 0) benefits.push("Balanced 1:1 upper-body strength");
    else if (push >= 50 && pull === 0) benefits.push("High push endurance — hit a Pull or Band Face Pull session next to protect your shoulders");
    if (legs >= 40) benefits.push("Lower-body stamina & knee stability");
    if (Number(sess.reps_per_min || 0) >= 12) benefits.push("High metabolic conditioning density");
    if (Number(sess.vest_lbs || 0) > 0) benefits.push(`Loaded durability (+${sess.vest_lbs} lb)`);
    return {
      muscles: parts.join(" · ") || "Full-body conditioning",
      benefit: benefits.join(" · ") || "Consistent bodyweight strength & movement quality"
    };
  }

  // ==================== TODAY'S MISSION, RECOVERY PULSE & LAST WORKOUT IMPACT ====================
  function getActiveTrack() {
    const tracks = STATE.program_tracks || {};
    const ap = STATE.settings?.active_program || "strength_yard_4";
    const winter = Boolean(STATE.settings?.winter_no_run);
    let baseTrack = null;
    if (ap === "custom_plan" && Array.isArray(STATE.settings?.custom_schedule) && STATE.settings.custom_schedule.length === 7) {
      baseTrack = {
        id: "custom_plan",
        name: STATE.settings.cycle_name || "My Custom 4-Week Plan",
        summary: `${winter ? "Winter Mode (Indoor Cardio) · " : ""}Custom rules & science-balanced weekly schedule.`,
        days: STATE.settings.custom_schedule
      };
    } else {
      baseTrack = tracks[ap] || tracks.strength_yard_4 || Object.values(tracks)[0];
    }
    if (!baseTrack) return null;
    if (!winter) return baseTrack;
    const hasRunDay = (baseTrack.days || []).some((d) => d.type === "run");
    if (!hasRunDay) return baseTrack;
    return {
      ...baseTrack,
      summary: `${baseTrack.summary} Winter Mode active — outdoor runs swapped to Indoor Low-Impact Cardio Conditioning.`,
      days: (baseTrack.days || []).map((d) =>
        d.type === "run"
          ? { ...d, type: "workout", ref: "tpl_indoor_cardio", label: "Indoor Low-Impact Cardio Conditioning" }
          : d
      )
    };
  }

  // ==================== PLAN START DATE (Day 1 lands on the chosen date, not always Monday) ====================
  const DAY_SHORTS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const DAY_LONGS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  function isoWeekdayIdx(iso) {
    const d = new Date(`${iso}T12:00:00`);
    return (d.getDay() + 6) % 7; // Mon=0..Sun=6
  }

  function addDaysIso(iso, n) {
    const d = new Date(`${iso}T12:00:00`);
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function fmtLongDate(iso) {
    return new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  }

  function getPlanStartIso() {
    const inp = $("planStartDate")?.value;
    if (inp && /^\d{4}-\d{2}-\d{2}$/.test(inp)) return inp;
    const saved = STATE.settings?.plan_start_date;
    if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved;
    return todayISO();
  }

  // Places workouts in order (Day 1, Day 2, ...) on training days, starting from the start weekday and wrapping around the week.
  function layoutQueueFromStart(queue, offSet, startWd) {
    const sched = new Array(7);
    let q = 0;
    for (let k = 0; k < 7; k++) {
      const idx = (startWd + k) % 7;
      if (offSet.has(idx)) {
        sched[idx] = { day: idx, short: DAY_SHORTS[idx], label: "Rest / Off Day", type: "recovery", ref: "" };
        continue;
      }
      const item = queue[q++] || { type: "recovery", ref: "", label: "Rest / Off Day" };
      sched[idx] = { day: idx, short: DAY_SHORTS[idx], label: item.label, type: item.type, ref: item.ref || "" };
    }
    return sched;
  }

  function _overrideStoreKey() {
    return `hc_day_overrides_${STATE.stats?.week_monday || "current"}`;
  }
  function getDayOverrides() {
    try {
      const raw = localStorage.getItem(_overrideStoreKey());
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }
  function saveDayOverrides(map) {
    try { localStorage.setItem(_overrideStoreKey(), JSON.stringify(map)); } catch {}
  }

  function getDayFocusLabel(d, tpl) {
    if (!d) return "Rest";
    if (d.type === "prestart") return "Not Started";
    if (d.type === "skipped") return "Rest";
    if (d.type === "recovery") return "Rest";
    if (d.type === "run") return "Run / Walk";
    if (tpl) {
      if (tpl.id === "tpl_joint_flush") return "Mobility";
      if (tpl.id === "tpl_indoor_cardio" || String(tpl.category || "") === "Cardio") return "Indoor Cardio";
      if (tpl.id === "tpl_strength_upper" || tpl.id === "tpl_db_upper") return "Upper Body";
      const cat = String(tpl.category || "");
      if (cat === "Arms") return "Arms";
      if (cat === "Legs") return "Legs";
      if (cat === "Pull / Back") return "Back & Pull";
      if (cat === "Push / Chest") return "Chest & Push";
      if (cat === "Core") return "Core";
      if (cat === "Full Body") return "Full Body";
    }
    const lbl = String(d.label || "").toLowerCase();
    if (lbl.includes("upper")) return "Upper Body";
    if (lbl.includes("lower") || lbl.includes("leg")) return "Legs";
    if (lbl.includes("pull") || lbl.includes("back")) return "Back & Pull";
    if (lbl.includes("arm")) return "Arms";
    if (lbl.includes("core")) return "Core";
    return "Full Body";
  }

  function describeWorkoutPurpose(tpl) {
    if (!tpl) return "Rest and recovery day so your muscles, joints, and nervous system adapt and come back stronger.";
    const cat = String(tpl.category || "");
    if (tpl.id === "tpl_indoor_cardio" || cat === "Cardio") {
      return "Sustains cardiovascular fitness, aerobic base, and caloric burn indoors — zero running, zero jumping, and zero lower-back impact.";
    }
    if (tpl.id === "tpl_joint_flush") {
      return "Gentle zero-impact mobility, scapular activation, and light blood flow — relieves lower-back tightness and stiffness without adding fatigue.";
    }
    if (tpl.id === "tpl_strength_upper") {
      return "Builds balanced chest, back, shoulder, and arm strength with a 1:1 push-to-pull ratio to keep your shoulders healthy and posture strong.";
    }
    if (cat === "Arms") {
      return "Targets biceps, triceps, and forearms for upper-arm hypertrophy and elbow tendon resilience without stressing your lower back.";
    }
    if (cat === "Pull / Back") {
      return "Strengthens lats, upper back, rear delts, and pulling grip — counteracts daily slouching and protects shoulder joints.";
    }
    if (cat === "Push / Chest") {
      return "Develops chest, front shoulders, and triceps pressing strength and muscular endurance with strict bodyweight control.";
    }
    if (cat === "Legs") {
      return "Builds quad, glute, and hamstring strength plus single-leg knee and hip stability — back-friendly lower-body foundation.";
    }
    if (cat === "Core") {
      return "Reinforces deep trunk bracing, spinal stability, and abdominal endurance to protect your lower back during daily life and training.";
    }
    return "Full-body calisthenics conditioning combining strength, work capacity, and cardiovascular stamina in one efficient session.";
  }

  window._selectMissionDay = (dayIdx) => {
    SELECTED_DAY_IDX = Number(dayIdx);
    renderToday();
  };

  window._launchMission = (type, ref) => {
    if (type === "workout" && ref) {
      window._startCircuit(ref);
      return;
    }
    if (type === "run") {
      switchTab("run");
      if (ref) selectRunPreset(ref, true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    showToast("Scheduled Rest Day — recover well, or click Modify to pick a light session.");
  };

  window._openModifyModal = (defaultTab = "sore") => {
    const todayWd = Number(STATE.stats?.today_weekday ?? ((new Date().getDay() + 6) % 7));
    const selIdx = SELECTED_DAY_IDX !== null ? SELECTED_DAY_IDX : todayWd;
    const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    if ($("modifyModalDayKicker")) {
      $("modifyModalDayKicker").textContent = `MODIFYING ${dayNames[selIdx] ? dayNames[selIdx].toUpperCase() : "SESSION"}`;
    }
    renderSoreSuggestions(ACTIVE_SORE_AREA);
    renderModifyOtherWorkouts();
    window._switchModifyTab(defaultTab);
    openModal("soreModal");
  };

  window._switchModifyTab = (tabKey) => {
    ACTIVE_MODIFY_TAB = tabKey;
    document.querySelectorAll("[data-mod-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.modTab === tabKey);
    });
    ["sore", "other", "skip"].forEach((k) => {
      const el = $(`modPanel-${k}`);
      if (el) el.style.display = k === tabKey ? "flex" : "none";
    });
  };

  window._applyDayOverride = (type, ref) => {
    const todayWd = Number(STATE.stats?.today_weekday ?? ((new Date().getDay() + 6) % 7));
    const selIdx = SELECTED_DAY_IDX !== null ? SELECTED_DAY_IDX : todayWd;
    const track = getActiveTrack();
    const overrides = getDayOverrides();

    // Capture what was originally scheduled on selIdx before changing it
    const origDay = (track?.days || []).find((d) => d.day === selIdx);
    const prevEff = overrides[String(selIdx)] || (origDay ? { type: origDay.type, ref: origDay.ref || "" } : null);
    const prevTpl = prevEff?.type === "workout" ? (STATE.templates || []).find((t) => t.id === prevEff.ref) : null;
    const prevFocus = prevEff ? getDayFocusLabel(prevEff, prevTpl) : "Rest";

    overrides[String(selIdx)] = { type, ref };
    saveDayOverrides(overrides);

    // Check for direct back-to-back muscle focus collision with tomorrow (or yesterday if Sunday)
    PENDING_SWAP_PROMPT = null;
    const newTpl = type === "workout" ? (STATE.templates || []).find((t) => t.id === ref) : null;
    const newFocus = getDayFocusLabel({ type, ref }, newTpl);
    const collisionFocuses = new Set(["Upper Body", "Legs", "Back & Pull", "Arms", "Chest & Push", "Full Body"]);
    const nextIdx = selIdx < 6 ? selIdx + 1 : selIdx - 1;
    const nextOrig = (track?.days || []).find((d) => d.day === nextIdx);
    const nextEff = overrides[String(nextIdx)] || (nextOrig ? { type: nextOrig.type, ref: nextOrig.ref || "" } : null);
    const nextTpl = nextEff?.type === "workout" ? (STATE.templates || []).find((t) => t.id === nextEff.ref) : null;
    const nextFocus = nextEff ? getDayFocusLabel(nextEff, nextTpl) : "Rest";

    if (
      collisionFocuses.has(newFocus) &&
      nextFocus === newFocus &&
      prevEff &&
      prevEff.type === "workout" &&
      prevEff.ref &&
      prevFocus !== newFocus
    ) {
      const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
      const shortNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      PENDING_SWAP_PROMPT = {
        fromDay: selIdx,
        toDay: nextIdx,
        fromShort: shortNames[selIdx],
        toShort: shortNames[nextIdx],
        targetDayName: dayNames[nextIdx],
        focus: newFocus,
        swapType: prevEff.type,
        swapRef: prevEff.ref,
        swapFocus: prevFocus
      };
    }

    closeModal("soreModal");
    renderToday();
    showToast(newTpl ? `Swapped to ${newTpl.name} — preview below, click Start Workout when ready.` : "Session updated.");
  };

  window._acceptCollisionSwap = () => {
    if (!PENDING_SWAP_PROMPT) return;
    const p = PENDING_SWAP_PROMPT;
    const overrides = getDayOverrides();
    overrides[String(p.toDay)] = { type: p.swapType, ref: p.swapRef };
    saveDayOverrides(overrides);
    PENDING_SWAP_PROMPT = null;
    renderToday();
    showToast(`Swapped ${p.targetDayName} to ${p.swapFocus} — 48h recovery preserved!`);
  };

  window._dismissCollisionSwap = () => {
    PENDING_SWAP_PROMPT = null;
    renderToday();
  };

  window._markSelectedDaySkipped = () => {
    const todayWd = Number(STATE.stats?.today_weekday ?? ((new Date().getDay() + 6) % 7));
    const selIdx = SELECTED_DAY_IDX !== null ? SELECTED_DAY_IDX : todayWd;
    const overrides = getDayOverrides();
    overrides[String(selIdx)] = { type: "skipped", ref: "" };
    saveDayOverrides(overrides);
    closeModal("soreModal");
    renderToday();
    showToast("Full Rest Day saved — recover well and come back fresher.");
  };

  window._clearDayOverride = () => {
    const todayWd = Number(STATE.stats?.today_weekday ?? ((new Date().getDay() + 6) % 7));
    const selIdx = SELECTED_DAY_IDX !== null ? SELECTED_DAY_IDX : todayWd;
    const overrides = getDayOverrides();
    delete overrides[String(selIdx)];
    saveDayOverrides(overrides);
    renderToday();
    showToast("Restored scheduled workout.");
  };

  function renderModifyOtherWorkouts() {
    const wrap = $("modifyOtherList");
    if (!wrap) return;
    const owned = (STATE.templates || []).filter(hasEquipmentForTemplate);
    wrap.innerHTML = owned.map((t) => {
      const moves = [...new Set((t.rounds || []).flatMap((r) => (r.moves || []).map((m) => m.exercise)))].slice(0, 4).join(" · ");
      return `
        <div class="swap-opt-btn" onclick="window._applyDayOverride('workout', '${esc(t.id)}');">
          <div>
            <strong style="font-size:0.92rem;">${esc(t.name)}</strong>
            <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${esc(getDayFocusLabel({ type: "workout" }, t))} · ~${t.est_min} min · ${esc(moves)}</div>
          </div>
          <span class="btn btn-sm btn-green">Select</span>
        </div>`;
    }).join("");
  }

  function renderToday() {
    const track = getActiveTrack();
    const week = getCycleWeek();
    const wave = WAVE_META[week];

    // Wave pills & Cycle badge
    document.querySelectorAll("[data-week]").forEach((b) => b.classList.toggle("active", Number(b.dataset.week) === week));
    if ($("cycleWeekSelect")) $("cycleWeekSelect").value = String(week);
    if ($("cycleNumBadge")) $("cycleNumBadge").textContent = `C${getCycleNumber()}`;

    // Track selector
    const sel = $("programTrackSelect");
    if (sel) {
      const tracks = Object.values(STATE.program_tracks || {});
      const hasCustom = Array.isArray(STATE.settings?.custom_schedule) && STATE.settings.custom_schedule.length === 7;
      sel.innerHTML = [
        hasCustom ? `<option value="custom_plan" ${track?.id === "custom_plan" ? "selected" : ""}>My Custom 4-Week Plan</option>` : "",
        ...tracks.map((tr) => `<option value="${esc(tr.id)}" ${track?.id === tr.id ? "selected" : ""}>${esc(tr.name)}</option>`)
      ].join("");
    }

    const s = STATE.stats || {};
    const wkText = `${s.weekly_sessions_count || 0} / ${s.weekly_goal || 4} wk`;
    if ($("weeklyGoalBadge")) $("weeklyGoalBadge").textContent = wkText;
    if ($("weeklyGoalBadgeFs")) $("weeklyGoalBadgeFs").textContent = wkText;

    const todayWd = Number(s.today_weekday ?? ((new Date().getDay() + 6) % 7));
    if (SELECTED_DAY_IDX === null) SELECTED_DAY_IDX = todayWd;
    const weekDone = s.week_done_days || {};
    const mondayStr = s.week_monday || "";
    const overrides = getDayOverrides();

    const showPlan = isPlanViewEnabled();
    if ($("planControlsRow")) {
      $("planControlsRow").style.display = showPlan ? "flex" : "none";
    }
    if ($("freestyleTopRow")) {
      $("freestyleTopRow").style.display = showPlan ? "none" : "flex";
    }

    const planStart = STATE.settings?.plan_start_date || "";
    const effectiveDays = (track?.days || []).map((d) => {
      if (planStart && mondayStr && addDaysIso(mondayStr, d.day) < planStart) {
        return { ...d, type: "prestart", ref: "", _modified: false, _prestart: true };
      }
      const ov = overrides[String(d.day)];
      if (!ov) return { ...d, _modified: false };
      return { ...d, type: ov.type, ref: ov.ref || "", _modified: true };
    });

    const allDrafts = loadAllFreestyleDrafts();
    const sessionsByDate = {};
    for (const sess of (STATE.sessions || [])) {
      if (!sess.session_date) continue;
      if (!sessionsByDate[sess.session_date]) sessionsByDate[sess.session_date] = [];
      sessionsByDate[sess.session_date].push(sess);
    }

    if ($("missionWeekStrip") && track) {
      $("missionWeekStrip").innerHTML = effectiveDays.map((d) => {
        let iso = "";
        if (mondayStr) {
          const dt = new Date(`${mondayStr}T12:00:00`);
          dt.setDate(dt.getDate() + d.day);
          iso = dt.toISOString().slice(0, 10);
        }
        const isDone = Boolean(iso && weekDone[iso]);
        const isSelected = d.day === SELECTED_DAY_IDX;
        const daySessions = iso ? (sessionsByDate[iso] || []) : [];
        const dayReps = daySessions.reduce((a, x) => a + Number(x.total_reps || 0), 0);
        const dayDraft = iso && allDrafts[iso] ? normalizeDraft(allDrafts[iso]) : null;
        const hasChecked = Boolean(dayDraft && (dayDraft.sets.some((st) => st.items.some((it) => it.done)) || dayDraft.extras.some((it) => it.done)));
        const hasBuilt = Boolean(dayDraft && (dayDraft.sets.some((st) => st.items.length > 0) || dayDraft.extras.length > 0));

        if (!showPlan) {
          const tag = isDone
            ? (dayReps > 0 ? `${dayReps} reps` : "Done")
            : hasChecked
              ? "In Progress"
              : hasBuilt
                ? "Built"
                : "Open";
          const kindCls = isDone ? "day-train" : (hasChecked || hasBuilt) ? "day-core" : "day-rest";
          return `
            <div class="week-col ${isSelected ? "is-selected" : ""} ${isDone ? "is-done" : ""}">
              <div class="week-col-head"><span>${esc(d.short)}</span></div>
              <button type="button" class="week-day ${kindCls} ${isSelected ? "is-selected" : ""} ${isDone ? "is-done" : ""}" onclick="window._selectMissionDay(${d.day})" title="${esc(d.short)}: ${esc(tag)}">
                <div class="week-day-tag">${esc(tag)}</div>
                ${isDone ? `<span class="week-done-check">✓</span>` : ""}
              </button>
            </div>`;
        }

        const tpl = d.type === "workout" ? (STATE.templates || []).find((t) => t.id === d.ref) : null;
        const focusTag = getDayFocusLabel(d, tpl);
        const ftLow = focusTag.toLowerCase();
        const kindCls = (d.type === "recovery" || d.type === "skipped" || d.type === "prestart" || ftLow === "rest")
          ? "day-rest"
          : (d.type === "run" || ftLow.includes("run") || ftLow.includes("walk") || ftLow.includes("cardio"))
            ? "day-run"
            : ftLow.includes("leg") || ftLow.includes("lower")
              ? "day-legs"
              : ftLow.includes("core") || ftLow.includes("mobility")
                ? "day-core"
                : "day-train";
        return `
          <div class="week-col ${isSelected ? "is-selected" : ""} ${isDone ? "is-done" : ""}">
            <div class="week-col-head">
              <span>${esc(d.short)}</span>
            </div>
            <button type="button" class="week-day ${kindCls} ${isSelected ? "is-selected" : ""} ${isDone ? "is-done" : ""}" onclick="window._selectMissionDay(${d.day})" title="Click to preview ${esc(d.short)}: ${esc(focusTag)}">
              <div class="week-day-tag">${esc(focusTag)}</div>
              ${isDone ? `<span class="week-done-check">✓</span>` : ""}
            </button>
          </div>`;
      }).join("");
    }

    if ($("missionTodayBar") && track) {
      const fullDayNames = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
      const chosenDay = effectiveDays.find((d) => d.day === SELECTED_DAY_IDX) || effectiveDays[0];
      const isToday = chosenDay?.day === todayWd;
      const chosenIso = (() => {
        if (!mondayStr) return todayISO();
        const dt = new Date(`${mondayStr}T12:00:00`);
        dt.setDate(dt.getDate() + (chosenDay?.day ?? 0));
        return dt.toISOString().slice(0, 10);
      })();

      if (!showPlan) {
        const dayLabel = fullDayNames[chosenDay?.day ?? 0];
        const draft = getFreestyleDraft(chosenIso);
        const loggedToday = sessionsByDate[chosenIso] || [];
        const savedWorkouts = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts : [];

        const builtAllItems = draft.sets.flatMap((st) => st.items || []);
        const allCheckItems = [...builtAllItems, ...(draft.extras || [])];
        const checkedCount = allCheckItems.filter((it) => it.done).length;
        const totalItemsCount = allCheckItems.length;
        const checkedReps = allCheckItems.reduce((a, it) => a + (it.done && !isTimedItem(it) ? Number(it.amount || 0) : 0), 0);
        const checkedSecs = allCheckItems.reduce((a, it) => a + (it.done && isTimedItem(it) ? Number(it.amount || 0) : 0), 0);
        const hasBuiltExercises = builtAllItems.length > 0;

        const summaryParts = [`${checkedCount} / ${totalItemsCount} checked`];
        if (checkedReps > 0) summaryParts.push(`${checkedReps} reps`);
        if (checkedSecs > 0) summaryParts.push(`${checkedSecs}s`);

        // Resolve default target set selection
        const lastSetIdx = Math.max(0, draft.sets.length - 1);
        let selectedTarget = BW_TARGET_SET;
        if (selectedTarget === "last") selectedTarget = String(lastSetIdx);
        else if (selectedTarget !== "all" && Number(selectedTarget) >= draft.sets.length) selectedTarget = String(lastSetIdx);

        const loggedHtml = loggedToday.length ? `
          <div class="fs-logged-box">
            <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--green);">Logged on ${esc(dayLabel)} ✓</div>
            ${loggedToday.map((ls) => `
              <div class="fs-logged-item">
                <div><strong>${esc(ls.template_name)}</strong> · <span class="num">${Number(ls.total_reps || 0)} total</span></div>
                <button class="btn btn-ghost btn-sm" type="button" onclick="window._deleteFreestyleSession('${esc(ls.id)}')">Undo</button>
              </div>`).join("")}
          </div>` : "";

        const savedHtml = savedWorkouts.length ? `
          <div class="stack" style="gap:6px;">
            <span style="font-size:0.72rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted);">My Saved Workouts</span>
            <div class="fs-presets-row">
              ${savedWorkouts.map((w) => `
                <span class="fs-saved-pill">
                  <button class="fs-saved-pill-load" type="button" onclick="window._fsLoadSavedWorkout('${esc(chosenIso)}','${esc(w.id)}')">${esc(w.name)}</button>
                  <button class="fs-saved-pill-del" type="button" title="Delete saved workout" aria-label="Delete ${esc(w.name)}" onclick="window._fsDeleteSavedWorkout('${esc(w.id)}')">×</button>
                </span>`).join("")}
            </div>
          </div>` : "";

        const renderExRow = (ex, kind, sIdx, eIdx) => {
          const isTimed = isTimedItem(ex);
          return `
            <div class="bw-ex-row ${ex.done ? "is-done" : ""}">
              <div class="bw-ex-left" onclick="window._bwToggleEx('${esc(chosenIso)}','${kind}',${sIdx},${eIdx})">
                <button type="button" class="bw-check-btn ${ex.done ? "checked" : ""}" aria-label="Mark ${esc(ex.name)} ${ex.done ? "not done" : "done"}">${ex.done ? "✓" : ""}</button>
                <span class="bw-ex-name">${esc(ex.name)}</span>
              </div>
              <div class="bw-ex-right">
                <input type="number" class="bw-amt-input" min="1" max="600" value="${Number(ex.amount || 10)}" onchange="window._bwSetAmount('${esc(chosenIso)}','${kind}',${sIdx},${eIdx},this.value)" aria-label="${isTimed ? "Seconds" : "Reps"} for ${esc(ex.name)}" />
                <button type="button" class="bw-unit-pill" onclick="window._bwToggleUnit('${esc(chosenIso)}','${kind}',${sIdx},${eIdx})" title="Tap to switch between reps and secs">${isTimed ? "sec" : "reps"}</button>
                ${isTimed ? `<button type="button" class="btn btn-sm" onclick="window._startHoldTimer(${Number(ex.amount || 30)},'countdown','${esc(chosenIso)}','${kind}',${sIdx},${eIdx},'${esc(ex.name)}')" title="Start ${Number(ex.amount || 30)}s countdown">⏱</button>` : ""}
                <button type="button" class="bw-del-btn" onclick="window._bwRemoveEx('${esc(chosenIso)}','${kind}',${sIdx},${eIdx})" title="Remove">✕</button>
              </div>
            </div>`;
        };

        const setsHtml = `
          <div class="bw-set-list">
            ${draft.sets.map((st, sIdx) => {
              const items = st.items || [];
              const doneCnt = items.filter((x) => x.done).length;
              const isComplete = items.length > 0 && doneCnt === items.length;
              return `
                <div class="bw-set-card ${isComplete ? "is-complete" : ""}">
                  <div class="bw-set-head">
                    <div class="bw-set-title-group">
                      <span class="bw-set-title">Set ${sIdx + 1}</span>
                      ${items.length ? `<span class="bw-set-count num">${doneCnt} / ${items.length}</span>` : ""}
                    </div>
                    <div class="bw-set-actions">
                      ${items.length ? `<button class="btn btn-sm ${isComplete ? "btn-green" : ""}" type="button" onclick="window._bwToggleSetAll('${esc(chosenIso)}',${sIdx})">${isComplete ? "✓ Done" : "Check Set"}</button>` : ""}
                      ${items.length ? `<button class="btn btn-sm" type="button" onclick="window._bwDuplicateSet('${esc(chosenIso)}',${sIdx})" title="Copy Set ${sIdx + 1} to a new set">Duplicate</button>` : ""}
                      ${draft.sets.length > 1 ? `<button class="btn btn-ghost btn-sm" type="button" onclick="window._bwDeleteSet('${esc(chosenIso)}',${sIdx})" title="Delete Set ${sIdx + 1}">✕</button>` : ""}
                    </div>
                  </div>
                  <div class="bw-ex-rows">
                    ${items.length
                      ? items.map((ex, eIdx) => renderExRow(ex, "set", sIdx, eIdx)).join("")
                      : `<div class="bw-ex-empty">No exercises in Set ${sIdx + 1} yet — add them below.</div>`}
                  </div>
                </div>`;
            }).join("")}
          </div>
          <div class="bw-set-bar">
            ${draft.sets[lastSetIdx]?.items?.length
              ? `<button class="btn btn-sm" type="button" onclick="window._bwDuplicateSet('${esc(chosenIso)}',${lastSetIdx})">+ Duplicate Set ${draft.sets.length}</button>`
              : ""}
            <button class="btn btn-sm" type="button" onclick="window._bwAddEmptySet('${esc(chosenIso)}')">+ New Empty Set</button>
          </div>`;

        const prebuiltList = PREBUILT_WORKOUTS.filter((w) => w.category === BW_PREBUILT_CAT);
        const prebuiltHtml = `
          <details class="today-preview-details bw-prebuilt-details" ${BW_PREBUILT_OPEN ? "open" : ""} ontoggle="window._bwTogglePrebuiltOpen(this.open)">
            <summary>Pre-Built Workouts (Full · Upper · Lower · Core)</summary>
            <div class="today-preview-inner stack" style="gap:10px;">
              <div class="bw-cat-pills" role="tablist" aria-label="Pre-Built Workout Categories">
                ${["full", "upper", "lower", "core"].map((cat) => `
                  <button type="button" class="bw-cat-pill ${BW_PREBUILT_CAT === cat ? "active" : ""}" onclick="window._bwSelectPrebuiltCat('${cat}')">${esc(PREBUILT_CAT_LABELS[cat])}</button>
                `).join("")}
              </div>
              <div class="bw-prebuilt-list">
                ${prebuiltList.map((w) => {
                  const firstSet = w.sets[0] || [];
                  const preview = firstSet.map((m) => `${m.amount}${m.unit === "sec" ? "s" : ""} ${m.name}`).join(" · ");
                  return `
                    <div class="bw-prebuilt-card">
                      <div class="bw-prebuilt-head">
                        <div>
                          <div class="bw-prebuilt-title">${esc(w.name)}</div>
                          <div class="bw-prebuilt-meta num">${w.sets.length} sets · ${esc(preview)}</div>
                        </div>
                        <button class="btn btn-green btn-sm" type="button" onclick="window._bwLoadPrebuilt('${esc(chosenIso)}','${esc(w.id)}')">Load</button>
                      </div>
                      <p class="bw-prebuilt-desc">${esc(w.desc)}</p>
                    </div>`;
                }).join("")}
              </div>
            </div>
          </details>`;

        const addBoxHtml = `
          <div class="bw-add-box">
            <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted);">Add Exercise to Build</div>
            <div>
              <label class="bw-field-label" for="bwExName">Exercise Name</label>
              <input type="text" id="bwExName" class="bw-input-full" placeholder="e.g. Air Squats, Band Push-Ups, Plank" onkeydown="if(event.key==='Enter'){event.preventDefault();window._bwAddExercise('${esc(chosenIso)}');}" />
            </div>
            <div class="bw-add-grid">
              <div>
                <label class="bw-field-label" for="bwExAmt" id="bwExAmtLabel">${BW_UNIT === "sec" ? "Secs" : "Reps"}</label>
                <input type="number" id="bwExAmt" class="num" min="1" max="600" value="${BW_UNIT === "sec" ? 30 : 10}" />
              </div>
              <div>
                <span class="bw-field-label">Unit</span>
                <div class="bw-unit-seg" id="bwUnitSeg">
                  <button type="button" class="bw-unit-seg-btn ${BW_UNIT === "reps" ? "active" : ""}" data-u="reps" onclick="window._bwSetUnit('reps')">Reps</button>
                  <button type="button" class="bw-unit-seg-btn ${BW_UNIT === "sec" ? "active" : ""}" data-u="sec" onclick="window._bwSetUnit('sec')">Secs</button>
                </div>
              </div>
              <div class="bw-target-col">
                <label class="bw-field-label" for="bwTargetSet">Add To</label>
                <select id="bwTargetSet" onchange="window._bwSetTarget(this.value)">
                  ${draft.sets.map((_, i) => `<option value="${i}" ${selectedTarget === String(i) ? "selected" : ""}>Set ${i + 1}</option>`).join("")}
                  ${draft.sets.length > 1 ? `<option value="all" ${selectedTarget === "all" ? "selected" : ""}>All Sets (${draft.sets.length})</option>` : ""}
                </select>
              </div>
            </div>
            <button class="btn btn-green" style="width:100%;" type="button" onclick="window._bwAddExercise('${esc(chosenIso)}')">+ Add Exercise</button>
          </div>`;

        const extrasHtml = `
          <div class="bw-extras-card">
            <div>
              <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted);">Last-Min Extras</div>
              <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">Add extra exercises on the fly — won't affect your workout build or saved workouts.</div>
            </div>
            ${draft.extras.length ? `
              <div class="bw-ex-rows">
                ${draft.extras.map((ex, eIdx) => renderExRow(ex, "extra", 0, eIdx)).join("")}
              </div>` : ""}
            <div class="stack" style="gap:8px;">
              <input type="text" id="bwExtraName" class="bw-input-full" placeholder="Extra exercise (e.g. Band Chin-Ups, Plank)" onkeydown="if(event.key==='Enter'){event.preventDefault();window._bwAddExtra('${esc(chosenIso)}');}" />
              <div class="bw-extra-add-grid">
                <input type="number" id="bwExtraAmt" class="num" min="1" max="600" value="${BW_EXTRA_UNIT === "sec" ? 30 : 10}" aria-label="Amount for extra exercise" />
                <div class="bw-unit-seg" id="bwExtraUnitSeg">
                  <button type="button" class="bw-unit-seg-btn ${BW_EXTRA_UNIT === "reps" ? "active" : ""}" data-u="reps" onclick="window._bwSetExtraUnit('reps')">Reps</button>
                  <button type="button" class="bw-unit-seg-btn ${BW_EXTRA_UNIT === "sec" ? "active" : ""}" data-u="sec" onclick="window._bwSetExtraUnit('sec')">Secs</button>
                </div>
                <button class="btn btn-sm bw-extra-submit-btn" type="button" onclick="window._bwAddExtra('${esc(chosenIso)}')">+ Add Extra</button>
              </div>
            </div>
          </div>`;

        const footerHtml = totalItemsCount > 0 ? `
          <div class="fs-summary-footer">
            <div class="num" style="font-size:0.88rem;font-weight:800;"><span style="color:var(--green);">${esc(summaryParts.join(" · "))}</span></div>
            <div class="row" style="gap:8px;flex-wrap:wrap;">
              ${hasBuiltExercises ? `<button class="btn btn-sm" type="button" onclick="window._fsSaveWorkoutTemplate('${esc(chosenIso)}')" title="Save your built sets (without last-min extras) so you can reuse them anytime">Save Workout</button>` : ""}
              <button class="btn btn-ghost btn-sm" type="button" onclick="window._fsClearDay('${esc(chosenIso)}')">Clear</button>
              <button class="btn btn-green" type="button" ${checkedCount <= 0 ? "disabled" : ""} onclick="window._fsSaveDay('${esc(chosenIso)}')">Finish &amp; Save to ${esc(chosenDay?.short || "Day")} ✓</button>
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
            ${savedHtml}
            ${prebuiltHtml}
            ${setsHtml}
            ${addBoxHtml}
            ${extrasHtml}
            ${footerHtml}
          </div>`;
        if ($("collisionSwapBanner")) $("collisionSwapBanner").style.display = "none";
        renderActiveWorkout();
        return;
      }

      const tpl = chosenDay?.type === "workout" ? (STATE.templates || []).find((t) => t.id === chosenDay.ref) : null;
      const runP = chosenDay?.type === "run" ? (STATE.run_presets || []).find((r) => r.id === chosenDay.ref) : null;
      const focusLabel = getDayFocusLabel(chosenDay, tpl);

      const title = chosenDay?._prestart
        ? `Plan Starts ${fmtLongDate(planStart)}`
        : chosenDay?.type === "skipped"
        ? "Rest & Recovery Day"
        : tpl
          ? tpl.name
          : runP
            ? runP.name
            : "Scheduled Rest Day";

      const purposeText = chosenDay?._prestart
        ? "This day is before your plan start date, so nothing is scheduled. Change the start date under Plan → When Are You Starting This Plan?"
        : chosenDay?.type === "skipped"
        ? "Marked as a full recovery day. Gives muscles, joints, and your lower back time to rebound so your next session feels crisp."
        : tpl
          ? describeWorkoutPurpose(tpl)
          : runP
            ? (runP.notes || "Cardiovascular conditioning and aerobic base work — low-stress movement for heart health and longevity.")
            : "Planned off day in your weekly schedule. Prioritize sleep, hydration, and easy walking so you come back stronger.";

      const metaLine = tpl
        ? `${tpl.rounds.length} rounds · ~${tpl.est_min} min · ${wave.desc}`
        : runP
          ? `GPS Run / Walk · Guided pace & intervals`
          : "";

      const movePills = tpl
        ? [...new Set((tpl.rounds || []).flatMap((r) => (r.moves || []).map((m) => m.exercise)))]
        : [];

      const statChips = tpl
        ? `<div class="today-stat-chips">
            <span class="today-stat-chip">~${tpl.est_min} min</span>
            <span class="today-stat-chip">${tpl.rounds.length} rounds</span>
            <span class="today-stat-chip">${movePills.length} exercises</span>
           </div>`
        : runP
          ? `<div class="today-stat-chips"><span class="today-stat-chip">GPS Run / Walk</span><span class="today-stat-chip">Guided Audio Cues</span></div>`
          : "";

      const isDayDone = Boolean(chosenIso && weekDone[chosenIso]);

      const primaryBtn = chosenDay?.type === "workout" && tpl
        ? `<button class="btn btn-green btn-lg" style="flex:1;min-width:160px;" type="button" onclick="window._startCircuit('${esc(tpl.id)}','${esc(chosenIso)}')">${isDayDone ? "Do Again" : "Start Workout"}</button>`
        : chosenDay?.type === "run"
          ? `<button class="btn btn-green btn-lg" style="flex:1;min-width:160px;" type="button" onclick="window._launchMission('run','${esc(chosenDay.ref)}')">Open Run / Walk</button>`
          : chosenDay?._modified
            ? `<button class="btn btn-lg" style="flex:1;min-width:160px;" type="button" onclick="window._clearDayOverride()">Restore Workout</button>`
            : `<button class="btn btn-lg" style="flex:1;min-width:160px;" type="button" onclick="window._startCircuit('tpl_joint_flush','${esc(chosenIso)}')">Optional 15m Recovery</button>`;

      const completeBtn = isDayDone
        ? `<button class="btn btn-lg" type="button" onclick="window._unmarkDayComplete('${esc(chosenIso)}')" title="Undo completion for this day">Completed ✓ · Undo</button>`
        : (chosenDay?.type === "run" && runP
            ? `<button class="btn btn-lg" type="button" onclick="window._quickMarkDayComplete(${chosenDay.day})">Mark Complete ✓</button>`
            : "");

      const offScriptBtn = `<button class="btn btn-lg" type="button" onclick="window._setWorkoutMode('build')">Build Workout</button>`;
      const modifyBtn = chosenDay?._prestart ? "" : `<button class="btn btn-lg" type="button" onclick="window._openModifyModal('sore')">Modify</button>`;
      const resetLink = chosenDay?._modified && chosenDay?.type !== "skipped"
        ? `<button class="btn btn-ghost btn-sm" type="button" onclick="window._clearDayOverride()">Reset</button>`
        : "";

      $("missionTodayBar").innerHTML = `
        <div class="today-spotlight-body">
          <div class="meta-kicker">${esc(fullDayNames[chosenDay?.day ?? 0])}${isToday ? " · TODAY" : ""} · ${esc(focusLabel.toUpperCase())}${isDayDone ? " · COMPLETED ✓" : ""}${chosenDay?._modified ? " · MODIFIED" : ""}</div>
          <h2 class="mission-hero-title">${esc(title)}</h2>
          ${statChips}
          <div class="today-cta-row">${primaryBtn}${offScriptBtn}${completeBtn}${modifyBtn}${resetLink}</div>
          <details class="today-preview-details">
            <summary>Workout Details &amp; Exercises</summary>
            <div class="today-preview-inner">
              <p style="margin:0 0 10px;font-size:0.86rem;color:var(--ink-secondary);line-height:1.5;">${esc(purposeText)}</p>
              ${movePills.length ? `<div class="mission-preview-pills">${movePills.map((m) => `<span class="mission-preview-pill">${esc(m)}</span>`).join("")}</div>` : ""}
            </div>
          </details>
        </div>`;
    }

    const swapBanner = $("collisionSwapBanner");
    if (swapBanner) {
      if (PENDING_SWAP_PROMPT) {
        const p = PENDING_SWAP_PROMPT;
        swapBanner.style.display = "flex";
        swapBanner.innerHTML = `
          <span><strong>Recovery Tip:</strong> ${esc(p.targetDayName)} is also <strong>${esc(p.focus)}</strong>. Swap ${esc(p.targetDayName)} to ${esc(p.fromShort)}'s <strong>${esc(p.swapFocus)}</strong> to keep 48h recovery?</span>
          <div class="row" style="gap:8px;flex-shrink:0;">
            <button class="btn btn-green btn-sm" type="button" onclick="window._acceptCollisionSwap()">Swap ${esc(p.toShort)} ↔ ${esc(p.fromShort)}</button>
            <button class="btn btn-ghost btn-sm" type="button" onclick="window._dismissCollisionSwap()">Keep As-Is</button>
          </div>`;
      } else {
        swapBanner.style.display = "none";
      }
    }

    if ($("missionTrackSummary") && track) {
      $("missionTrackSummary").textContent = track.summary || "";
    }

    renderActiveWorkout();
  }

  // ==================== BUILD WORKOUT ACTIONS ====================
  window._setWorkoutMode = async (mode) => {
    const showPlan = mode === "plan";
    const res = await api("/api/settings", "POST", { show_workout_plan: showPlan });
    STATE = res.state;
    renderAll();
    showToast(showPlan ? "Showing 4-Week Workout Plan on Workout tab" : "Build Workout mode on Workout tab");
  };

  window._bwSetUnit = (unit) => {
    BW_UNIT = unit === "sec" ? "sec" : "reps";
    const seg = $("bwUnitSeg");
    if (seg) seg.querySelectorAll(".bw-unit-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.u === BW_UNIT));
    const lbl = $("bwExAmtLabel");
    if (lbl) lbl.textContent = BW_UNIT === "sec" ? "Secs" : "Reps";
    const amt = $("bwExAmt");
    if (amt) {
      if (BW_UNIT === "sec" && Number(amt.value) < 15) amt.value = "30";
      else if (BW_UNIT === "reps" && Number(amt.value) === 30) amt.value = "10";
    }
  };

  window._bwSetExtraUnit = (unit) => {
    BW_EXTRA_UNIT = unit === "sec" ? "sec" : "reps";
    const seg = $("bwExtraUnitSeg");
    if (seg) seg.querySelectorAll(".bw-unit-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.u === BW_EXTRA_UNIT));
    const amt = $("bwExtraAmt");
    if (amt) {
      if (BW_EXTRA_UNIT === "sec" && Number(amt.value) < 15) amt.value = "30";
      else if (BW_EXTRA_UNIT === "reps" && Number(amt.value) === 30) amt.value = "10";
    }
  };

  window._bwSetTarget = (val) => {
    BW_TARGET_SET = val || "last";
  };

  window._bwAddExercise = (iso) => {
    const nameEl = $("bwExName");
    const amtEl = $("bwExAmt");
    const targetEl = $("bwTargetSet");
    const name = (nameEl?.value || "").trim();
    if (!name) {
      showToast("Enter an exercise name first.");
      nameEl?.focus();
      return;
    }
    const unit = BW_UNIT === "sec" ? "sec" : "reps";
    const amount = Math.max(1, Math.min(600, Number(amtEl?.value || (unit === "sec" ? 30 : 10))));
    const draft = getFreestyleDraft(iso);
    if (!draft.startedAt) draft.startedAt = Date.now();
    const targetVal = targetEl ? targetEl.value : String(draft.sets.length - 1);
    BW_TARGET_SET = targetVal;
    const cat = guessMoveCategory(name);
    if (targetVal === "all") {
      for (const st of draft.sets) {
        st.items.push({ id: bwUid("ex"), name, category: cat, unit, amount, done: false });
      }
      showToast(`Added ${name} (${amount}${unit === "sec" ? "s" : ""}) to all ${draft.sets.length} sets`);
    } else {
      const idx = Math.max(0, Math.min(draft.sets.length - 1, Number(targetVal) || 0));
      draft.sets[idx].items.push({ id: bwUid("ex"), name, category: cat, unit, amount, done: false });
      showToast(`Added ${name} to Set ${idx + 1}`);
    }
    setFreestyleDraft(iso, draft);
    renderToday();
  };

  window._bwTogglePrebuiltOpen = (isOpen) => {
    BW_PREBUILT_OPEN = Boolean(isOpen);
  };

  window._bwSelectPrebuiltCat = (cat) => {
    BW_PREBUILT_CAT = PREBUILT_CAT_LABELS[cat] ? cat : "full";
    BW_PREBUILT_OPEN = true;
    renderToday();
  };

  window._bwLoadPrebuilt = (iso, pbId) => {
    const w = PREBUILT_WORKOUTS.find((x) => x.id === pbId);
    if (!w) return;
    const cur = getFreestyleDraft(iso);
    const hasChecked = cur.sets.some((st) => st.items.some((it) => it.done));
    if (hasChecked && !confirm(`Replace your current workout build with "${w.name}"? (Your Last-Min Extras stay intact.)`)) return;
    const loadedSets = (w.sets || []).map((items, idx) => ({
      id: bwUid(`pb${idx}`),
      items: items.map((m) => ({
        id: bwUid("ex"),
        name: m.name,
        category: m.category || guessMoveCategory(m.name),
        unit: m.unit === "sec" ? "sec" : "reps",
        amount: Number(m.amount || 10),
        done: false
      }))
    }));
    const draft = {
      title: w.name,
      description: w.desc || "",
      startedAt: cur.startedAt || Date.now(),
      sets: loadedSets.length ? loadedSets : [{ id: bwUid("set"), items: [] }],
      extras: cur.extras || []
    };
    BW_PREBUILT_OPEN = false;
    BW_TARGET_SET = String(draft.sets.length - 1);
    setFreestyleDraft(iso, draft);
    renderToday();
    showToast(`Loaded "${w.name}" — adjust reps or check off sets as you go!`);
  };

  window._bwDuplicateSet = (iso, setIdx) => {
    const draft = getFreestyleDraft(iso);
    const src = draft.sets[setIdx];
    if (!src || !src.items.length) {
      showToast("Add exercises to the set first before duplicating.");
      return;
    }
    const copy = {
      id: bwUid("set"),
      items: src.items.map((it) => ({
        id: bwUid("ex"),
        name: it.name,
        category: it.category || guessMoveCategory(it.name),
        unit: it.unit === "sec" ? "sec" : "reps",
        amount: Number(it.amount || 10),
        done: false
      }))
    };
    draft.sets.push(copy);
    BW_TARGET_SET = String(draft.sets.length - 1);
    setFreestyleDraft(iso, draft);
    renderToday();
    showToast(`Duplicated Set ${setIdx + 1} → Set ${draft.sets.length}`);
  };

  window._bwAddEmptySet = (iso) => {
    const draft = getFreestyleDraft(iso);
    draft.sets.push({ id: bwUid("set"), items: [] });
    BW_TARGET_SET = String(draft.sets.length - 1);
    setFreestyleDraft(iso, draft);
    renderToday();
    showToast(`Added Set ${draft.sets.length}`);
  };

  window._bwDeleteSet = (iso, setIdx) => {
    const draft = getFreestyleDraft(iso);
    if (draft.sets.length <= 1) return;
    draft.sets.splice(setIdx, 1);
    BW_TARGET_SET = String(Math.max(0, draft.sets.length - 1));
    setFreestyleDraft(iso, draft);
    renderToday();
  };

  window._bwToggleSetAll = (iso, setIdx) => {
    const draft = getFreestyleDraft(iso);
    const st = draft.sets[setIdx];
    if (!st || !st.items.length) return;
    if (!draft.startedAt) draft.startedAt = Date.now();
    const allDone = st.items.every((it) => it.done);
    for (const it of st.items) it.done = !allDone;
    setFreestyleDraft(iso, draft);
    renderToday();
  };

  window._bwToggleEx = (iso, kind, setIdx, exIdx) => {
    const draft = getFreestyleDraft(iso);
    const list = kind === "extra" ? draft.extras : (draft.sets[setIdx]?.items || []);
    const ex = list[exIdx];
    if (!ex) return;
    if (!draft.startedAt) draft.startedAt = Date.now();
    ex.done = !ex.done;
    setFreestyleDraft(iso, draft);
    renderToday();
  };

  window._bwSetAmount = (iso, kind, setIdx, exIdx, val) => {
    const draft = getFreestyleDraft(iso);
    const list = kind === "extra" ? draft.extras : (draft.sets[setIdx]?.items || []);
    const ex = list[exIdx];
    if (!ex) return;
    ex.amount = Math.max(1, Math.min(600, Number(val) || 1));
    setFreestyleDraft(iso, draft);
    renderToday();
  };

  window._bwToggleUnit = (iso, kind, setIdx, exIdx) => {
    const draft = getFreestyleDraft(iso);
    const list = kind === "extra" ? draft.extras : (draft.sets[setIdx]?.items || []);
    const ex = list[exIdx];
    if (!ex) return;
    ex.unit = ex.unit === "sec" ? "reps" : "sec";
    setFreestyleDraft(iso, draft);
    renderToday();
  };

  window._bwRemoveEx = (iso, kind, setIdx, exIdx) => {
    const draft = getFreestyleDraft(iso);
    if (kind === "extra") {
      draft.extras.splice(exIdx, 1);
    } else if (draft.sets[setIdx]) {
      draft.sets[setIdx].items.splice(exIdx, 1);
    }
    setFreestyleDraft(iso, draft);
    renderToday();
  };

  window._bwAddExtra = (iso) => {
    const nameEl = $("bwExtraName");
    const amtEl = $("bwExtraAmt");
    const name = (nameEl?.value || "").trim();
    if (!name) {
      showToast("Enter an extra exercise name first.");
      nameEl?.focus();
      return;
    }
    const unit = BW_EXTRA_UNIT === "sec" ? "sec" : "reps";
    const amount = Math.max(1, Math.min(600, Number(amtEl?.value || (unit === "sec" ? 30 : 10))));
    const draft = getFreestyleDraft(iso);
    if (!draft.startedAt) draft.startedAt = Date.now();
    draft.extras.push({
      id: bwUid("ext"),
      name,
      category: guessMoveCategory(name),
      unit,
      amount,
      done: false
    });
    setFreestyleDraft(iso, draft);
    renderToday();
    showToast(`Added "${name}" to Last-Min Extras`);
  };

  window._fsSaveWorkoutTemplate = async (iso) => {
    const draft = getFreestyleDraft(iso);
    const nonEmptySets = (draft.sets || []).filter((st) => (st.items || []).length > 0);
    if (!nonEmptySets.length) {
      showToast("Add at least one exercise to your workout build first.");
      return;
    }
    const firstNames = nonEmptySets[0].items.map((x) => x.name).slice(0, 2).join(" + ");
    const defName = draft.title || firstNames;
    const rawName = prompt("Name this workout build so you can reuse it anytime:", defName);
    if (rawName === null) return;
    const name = rawName.trim() || defName;
    const existing = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts.slice() : [];
    const entry = {
      id: `fsw_${Date.now().toString(36)}`,
      name,
      sets: nonEmptySets.map((st) => ({
        items: st.items.map((it) => ({
          name: it.name,
          category: it.category || guessMoveCategory(it.name),
          unit: isTimedItem(it) ? "sec" : "reps",
          amount: Number(it.amount || 10)
        }))
      }))
    };
    const sameIdx = existing.findIndex((x) => x.name.toLowerCase() === name.toLowerCase());
    if (sameIdx >= 0) {
      entry.id = existing[sameIdx].id;
      existing[sameIdx] = entry;
    } else {
      existing.push(entry);
    }
    draft.title = name;
    setFreestyleDraft(iso, draft);
    const res = await api("/api/settings", "POST", { freestyle_workouts: existing });
    STATE = res.state;
    renderToday();
    showToast(`Saved "${name}" (without extras) ✓`);
  };

  window._fsLoadSavedWorkout = (iso, wid) => {
    const list = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts : [];
    const w = list.find((x) => x.id === wid);
    if (!w) return;
    const cur = getFreestyleDraft(iso);
    const hasChecked = cur.sets.some((st) => st.items.some((it) => it.done));
    if (hasChecked && !confirm(`Replace your current workout build with "${w.name}"? (Your Last-Min Extras stay intact.)`)) return;
    let loadedSets = [];
    if (Array.isArray(w.sets) && w.sets.length) {
      loadedSets = w.sets.map((st, idx) => ({
        id: bwUid(`s${idx}`),
        items: (st.items || []).map((m) => ({
          id: bwUid("ex"),
          name: m.name,
          category: m.category || guessMoveCategory(m.name),
          unit: m.unit === "sec" ? "sec" : "reps",
          amount: Number(m.amount || m.repsPerSet || 10),
          done: false
        }))
      }));
    } else if (Array.isArray(w.items) && w.items.length) {
      const targetSets = Math.max(1, Math.min(20, Math.max(...w.items.map((m) => Number(m.targetSets || 1)))));
      for (let s = 0; s < targetSets; s++) {
        loadedSets.push({
          id: bwUid(`s${s}`),
          items: w.items.map((m) => ({
            id: bwUid("ex"),
            name: m.name,
            category: m.category || guessMoveCategory(m.name),
            unit: m.unit === "sec" ? "sec" : "reps",
            amount: Number(m.repsPerSet || m.amount || 10),
            done: false
          }))
        });
      }
    }
    if (!loadedSets.length) loadedSets = [{ id: bwUid("set"), items: [] }];
    const draft = {
      title: w.name,
      startedAt: cur.startedAt || Date.now(),
      sets: loadedSets,
      extras: cur.extras || []
    };
    BW_TARGET_SET = String(loadedSets.length - 1);
    setFreestyleDraft(iso, draft);
    renderToday();
    showToast(`Loaded "${w.name}" — check off exercises as you go!`);
  };

  window._fsDeleteSavedWorkout = async (wid) => {
    const list = Array.isArray(STATE.settings?.freestyle_workouts) ? STATE.settings.freestyle_workouts : [];
    const target = list.find((x) => x.id === wid);
    if (!target) return;
    if (!confirm(`Delete saved workout "${target.name}"?`)) return;
    const next = list.filter((x) => x.id !== wid);
    const res = await api("/api/settings", "POST", { freestyle_workouts: next });
    STATE = res.state;
    renderToday();
    showToast(`Removed "${target.name}".`);
  };

  window._fsClearDay = (iso) => {
    if (!confirm("Clear your workout build and extras for this day?")) return;
    BW_TARGET_SET = "last";
    setFreestyleDraft(iso, null);
    renderToday();
  };

  window._fsSaveDay = async (iso) => {
    const draft = getFreestyleDraft(iso);
    const rounds = [];
    const noteMap = new Map();
    const allCheckedNames = [];

    (draft.sets || []).forEach((st) => {
      const doneItems = (st.items || []).filter((it) => it.done);
      if (!doneItems.length) return;
      rounds.push({
        round: rounds.length + 1,
        done: true,
        moves: doneItems.map((it) => {
          const key = `${it.name}|${isTimedItem(it) ? "sec" : "reps"}`;
          const prev = noteMap.get(key) || { name: it.name, unit: isTimedItem(it) ? "sec" : "reps", sets: 0, total: 0 };
          prev.sets += 1;
          prev.total += Number(it.amount || 0);
          noteMap.set(key, prev);
          if (!allCheckedNames.includes(it.name)) allCheckedNames.push(it.name);
          return {
            exercise: it.name,
            category: it.category || guessMoveCategory(it.name),
            target: Number(it.amount || 1),
            actual: Number(it.amount || 1)
          };
        })
      });
    });

    const doneExtras = (draft.extras || []).filter((it) => it.done);
    if (doneExtras.length) {
      rounds.push({
        round: rounds.length + 1,
        done: true,
        moves: doneExtras.map((it) => {
          const key = `${it.name} (Extra)|${isTimedItem(it) ? "sec" : "reps"}`;
          const prev = noteMap.get(key) || { name: `${it.name} (Extra)`, unit: isTimedItem(it) ? "sec" : "reps", sets: 0, total: 0 };
          prev.sets += 1;
          prev.total += Number(it.amount || 0);
          noteMap.set(key, prev);
          if (!allCheckedNames.includes(it.name)) allCheckedNames.push(it.name);
          return {
            exercise: it.name,
            category: it.category || guessMoveCategory(it.name),
            target: Number(it.amount || 1),
            actual: Number(it.amount || 1)
          };
        })
      });
    }

    if (!rounds.length) {
      showToast("Check off at least one completed exercise before saving.");
      return;
    }

    const summaryNames = allCheckedNames.slice(0, 3).join(" · ");
    const title = draft.title ? draft.title : summaryNames;
    const elapsedSec = draft.startedAt
      ? Math.max(60, Math.min(7200, Math.round((Date.now() - draft.startedAt) / 1000)))
      : Math.max(120, rounds.length * 90);
    const noteParts = Array.from(noteMap.values()).map((x) => `${x.name}: ${x.sets}x (${x.total}${x.unit === "sec" ? "s" : " reps"})`);

    const res = await api("/api/sessions", "POST", {
      template_id: "build_workout",
      template_name: title,
      session_date: iso,
      duration_sec: elapsedSec,
      rpe: "solid",
      notes: noteParts.join(" | "),
      rounds
    });
    STATE = res.state;
    BW_TARGET_SET = "last";
    setFreestyleDraft(iso, null);
    renderAll();
    showToast(`Saved "${title}" to ${fmtLongDate(iso)} ✓`);
  };

  window._deleteFreestyleSession = async (sid) => {
    if (!confirm("Remove this logged workout?")) return;
    const res = await api(`/api/sessions/${encodeURIComponent(sid)}`, "DELETE");
    STATE = res.state;
    renderAll();
    showToast("Workout removed.");
  };

  function renderRecoveryStrip() {
    const grid = $("muscleRecoveryGrid");
    const banner = $("injuryGuardrailBanner");
    const sumLine = $("recoverySummaryLine");
    const dot = $("recoveryPulseDot");
    if (!grid || !banner) return;

    const rec = STATE.stats?.muscle_recovery || {};
    const labels = [
      ["chest", "Chest"], ["shoulders", "Shoulders"], ["back", "Back / Lats"],
      ["arms", "Arms"], ["core", "Core"], ["legs", "Legs"]
    ];
    grid.innerHTML = labels.map(([k, lbl]) => {
      const item = rec[k] || { pct: 100, status: "fresh" };
      const tag = item.status === "fresh" ? "FRESH" : item.status === "moderate" ? "WORKED" : "OVERWORKED";
      return `
        <div class="rec-tile ${esc(item.status)}">
          <div class="rec-tile-name">${esc(lbl)}</div>
          <div class="rec-tile-val">${item.pct}% <span style="font-size:0.65rem;color:var(--muted);">${tag}</span></div>
          <div class="rec-bar-track"><div class="rec-bar-fill" style="width:${item.pct}%;"></div></div>
        </div>`;
    }).join("");

    const s = STATE.stats || {};
    const fatigued = labels.filter(([k]) => rec[k]?.status === "fatigued").map(([, lbl]) => lbl);
    let level = "";
    const notes = [];
    if (s.push_pull_status === "push_heavy") {
      level = "warn";
      notes.push(`Balance Tip: ${s.week_push_sets || 0} Push sets vs ${s.week_pull_sets || 0} Pull sets logged this week — include a Back/Pull session next to keep shoulders balanced.`);
    } else if (s.push_pull_status === "balanced") {
      notes.push(`Push/Pull balance is on track (${s.push_pull_ratio}:1) — shoulders are well-supported.`);
    }
    if (fatigued.length) {
      if (!level) level = "warn";
      notes.push(`Worked recently: ${fatigued.join(", ")} — click Modify if you want to train a fresher muscle group today.`);
    }
    if (!notes.length) notes.push("All muscle groups are fresh and ready to train.");

    banner.className = `guardrail-banner ${level}`;
    banner.innerHTML = `<span>${esc(notes.join(" · "))}</span>`;
    if (dot) dot.className = `pulse-dot ${level}`;
    if (sumLine) sumLine.textContent = notes[0];
  }

  // ==================== SEPARATE DAILY 100 PUSH-UP CHALLENGE (AUTO-CREDIT FROM WORKOUTS) ====================
  // DC_LOG_DATE = the day currently being logged (null = today). Lets you back-fill a missed day.
  let DC_LOG_DATE = null;

  function getDcLogDate() {
    const today = STATE.stats?.today || todayISO();
    const last30 = STATE.stats?.daily_challenge?.last30 || [];
    if (!DC_LOG_DATE || DC_LOG_DATE > today || (last30.length && !last30.some((d) => d.date === DC_LOG_DATE))) {
      DC_LOG_DATE = null;
      return today;
    }
    return DC_LOG_DATE;
  }

  function getDcDayEntry(iso) {
    const last30 = STATE.stats?.daily_challenge?.last30 || [];
    return last30.find((d) => d.date === iso) || { date: iso, workout: 0, bonus: 0, total: 0, band_pulls: 0, hit: false };
  }

  function fmtDcDay(iso, long = false) {
    const today = STATE.stats?.today || todayISO();
    if (iso === today) return "Today";
    const y = new Date(`${today}T12:00:00`);
    y.setDate(y.getDate() - 1);
    if (iso === y.toISOString().slice(0, 10)) return "Yesterday";
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString(undefined, long ? { weekday: "long", month: "short", day: "numeric" } : { weekday: "short", month: "numeric", day: "numeric" });
  }

  window._selectDcDay = (iso) => {
    const today = STATE.stats?.today || todayISO();
    DC_LOG_DATE = iso && iso !== today ? iso : null;
    renderDailyChallenge();
  };

  window._jumpToDcDay = (iso) => {
    window._selectDcDay(iso);
    switchTab("today");
    $("dailyChallengeCard")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  window._logDaily100 = async (reps, kind = "pushups") => {
    const logDate = getDcLogDate();
    const before = getDcDayEntry(logDate).total;
    const res = await api("/api/daily_challenge", "POST", { action: "add", reps, kind, log_date: logDate });
    STATE = res.state;
    renderDailyChallenge();
    renderProgress();
    const dc = STATE.stats?.daily_challenge || {};
    const goal = dc.goal || 100;
    const day = getDcDayEntry(logDate);
    const dayLbl = fmtDcDay(logDate);
    if (kind === "band_pulls") {
      showToast(`+${reps} Band Pull-Aparts (${day.band_pulls || 0} ${dayLbl.toLowerCase()})`);
    } else if (day.total >= goal && before < goal) {
      showToast(`Daily ${goal} Push-Ups complete for ${dayLbl}!`);
    } else {
      showToast(`+${reps} Push-Ups logged to ${dayLbl} (${day.total} / ${goal})`);
    }
  };

  window._undoDaily100 = async (kind = "pushups") => {
    const logDate = getDcLogDate();
    const res = await api("/api/daily_challenge", "POST", { action: "undo", kind, log_date: logDate });
    STATE = res.state;
    renderDailyChallenge();
    renderProgress();
    showToast(`Undid last entry for ${fmtDcDay(logDate)}.`);
  };

  window._logDaily100Custom = () => {
    const inp = $("dcCustomReps");
    const reps = Math.max(1, Math.min(500, Number(inp?.value || 0)));
    if (!reps) {
      showToast("Enter a rep count first (e.g. 25, 40, or 100).");
      return;
    }
    window._logDaily100(reps, "pushups");
  };

  function renderDailyChallenge() {
    const card = $("dailyChallengeCard");
    if (!card) return;
    const enabled = STATE.settings?.daily_100_enabled !== false;
    if (!enabled) {
      card.style.display = "none";
      return;
    }
    card.style.display = "flex";
    const dc = STATE.stats?.daily_challenge || { goal: 100, today_workout: 0, today_bonus: 0, today_total: 0, today_band_pulls: 0, best_single_set: 0, streak: 0, can_undo: false, can_undo_band: false, last30: [] };
    const goal = Number(dc.goal || 100);
    const logDate = getDcLogDate();
    const today = STATE.stats?.today || todayISO();
    const isPast = logDate !== today;
    const day = getDcDayEntry(logDate);
    const total = Number(day.total || 0);
    const pct = Math.min(100, Math.round((total / Math.max(1, goal)) * 100));
    const hit = total >= goal;
    const canUndo = isPast ? Number(day.bonus || 0) > 0 : Boolean(dc.can_undo);

    // Last 7 days picker so a missed day can be logged the next day (or later in the week)
    const last7 = (dc.last30 || []).slice(-7);
    const dayChips = last7.map((d) => {
      const sel = d.date === logDate;
      const lbl = d.date === today ? "Today" : new Date(`${d.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short" });
      return `<button type="button" class="dc-day-chip ${sel ? "selected" : ""} ${d.hit ? "hit" : d.total > 0 ? "partial" : ""}" onclick="window._selectDcDay('${esc(d.date)}')" title="${esc(d.date)}: ${d.total} push-ups">
          <span class="dc-day-chip-lbl">${esc(lbl)}</span>
          <span class="dc-day-chip-val num">${d.hit ? "✓" : d.total}</span>
        </button>`;
    }).join("");

    card.innerHTML = `
      <div class="row-between" style="align-items:baseline;gap:10px;">
        <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="eyebrow">Daily ${goal} Push-Ups</span>
          ${dc.streak > 0 ? `<span class="badge green num">${dc.streak}d streak</span>` : ""}
          ${hit ? `<span class="badge green">Done ✓</span>` : ""}
        </div>
        <div class="num" style="font-size:1.3rem;font-weight:800;color:${hit ? "var(--green)" : "var(--ink)"};">${total}<span style="font-size:0.84rem;color:var(--muted);font-weight:600;"> / ${goal}</span></div>
      </div>
      <div class="dc-day-picker" role="group" aria-label="Pick the day to log push-ups">${dayChips}</div>
      ${isPast ? `<div class="dc-past-note"><span>Logging to <strong>${esc(fmtDcDay(logDate, true))}</strong></span><button class="btn btn-ghost btn-sm" type="button" onclick="window._selectDcDay(null)">Back to Today</button></div>` : ""}
      <div class="daily-100-bar-track"><div class="daily-100-bar-fill ${hit ? "done" : ""}" style="width:${pct}%;"></div></div>
      <div class="row-between" style="gap:8px;flex-wrap:wrap;">
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;">
          <button class="btn btn-sm" type="button" onclick="window._logDaily100(10,'pushups')">+10</button>
          <button class="btn btn-sm" type="button" onclick="window._logDaily100(20,'pushups')">+20</button>
          <button class="btn btn-sm btn-green" type="button" onclick="window._logDaily100(25,'pushups')">+25</button>
          <button class="btn btn-sm" type="button" onclick="const w=document.getElementById('dcCustomWrap');if(w){w.style.display=w.style.display==='flex'?'none':'flex';const i=document.getElementById('dcCustomReps');if(i&&w.style.display==='flex')i.focus();}">Custom</button>
          <div id="dcCustomWrap" class="row" style="display:none;gap:4px;align-items:center;">
            <input type="number" id="dcCustomReps" min="1" max="500" placeholder="Reps" style="width:72px;padding:5px 8px;border-radius:var(--radius-xs);border:1px solid var(--hairline-strong);background:var(--bg);color:var(--ink);font-size:0.85rem;" onkeydown="if(event.key==='Enter'){event.preventDefault();window._logDaily100Custom();}" />
            <button class="btn btn-sm btn-green" type="button" onclick="window._logDaily100Custom()">Add</button>
          </div>
        </div>
        <div class="row" style="gap:6px;align-items:center;">
          ${dc.best_single_set > 0 ? `<span style="font-size:0.74rem;color:var(--muted);font-weight:700;">Best: ${dc.best_single_set}</span>` : ""}
          ${canUndo ? `<button class="btn btn-ghost btn-sm" type="button" onclick="window._undoDaily100('pushups')">Undo</button>` : ""}
        </div>
      </div>`;
  }

  // ==================== "TOO SORE / MODIFY TODAY?" SMART SUGGESTIONS ====================
  function renderSoreSuggestions(area) {
    ACTIVE_SORE_AREA = area;
    document.querySelectorAll("[data-sore]").forEach((b) => {
      b.classList.toggle("btn-red", b.dataset.sore === area);
    });
    const list = $("soreSuggestionsList");
    if (!list) return;
    const ownedTpls = (STATE.templates || []).filter(hasEquipmentForTemplate);
    const winter = Boolean(STATE.settings?.winter_no_run);

    let picks = [];
    let reason = "";
    if (area === "back") {
      reason = "Protecting your lower back (zero burpees, zero crunches, zero spinal loading) — gentle decompression, spine-safe bracing & shoulder/hip flush:";
      const flush = ownedTpls.find((t) => t.id === "tpl_joint_flush");
      const mcgill = ownedTpls.find((t) => t.id === "tpl_mcgill_core");
      const pull = ownedTpls.find((t) => t.id === "tpl_shoulder_armor_pull" || t.category === "Pull / Back");
      picks = [flush, mcgill, pull].filter(Boolean).slice(0, 3);
    } else if (area === "push") {
      reason = "Avoiding Chest, Front Delts & Triceps — focusing on Back, Legs & Core:";
      picks = ownedTpls.filter((t) => ["Pull / Back", "Legs", "Core"].includes(t.category)).slice(0, 3);
    } else if (area === "pull") {
      reason = "Giving Back, Lats & Forearms a break — focusing on Legs, Core & light Push:";
      picks = ownedTpls.filter((t) => ["Legs", "Core", "Push / Chest"].includes(t.category)).slice(0, 3);
    } else if (area === "legs") {
      reason = "Taking load off Quads, Glutes & Knees — focusing on Upper Body & Core:";
      picks = ownedTpls.filter((t) => ["Pull / Back", "Push / Chest", "Arms", "Core"].includes(t.category)).slice(0, 3);
    } else {
      reason = "Whole body beat up — flush blood flow without tearing muscle down further:";
      const flush = ownedTpls.find((t) => t.id === "tpl_joint_flush");
      const core = ownedTpls.find((t) => t.category === "Core" && t.id !== "tpl_joint_flush");
      picks = [flush, core].filter(Boolean);
    }

    list.innerHTML = `
      <div style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:4px;">${esc(reason)}</div>
      ${picks.map((t) => `
        <div class="swap-opt-btn" onclick="window._applyDayOverride('workout', '${esc(t.id)}');">
          <div>
            <strong style="font-size:0.94rem;">${esc(t.name)}</strong>
            <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">${esc(getDayFocusLabel({ type: "workout" }, t))} · ~${t.est_min} min · ${esc(t.notes || "")}</div>
          </div>
          <span class="btn btn-sm btn-green">Use Today</span>
        </div>`).join("")}
      ${!winter ? `
        <div class="swap-opt-btn" onclick="window._applyDayOverride('run', 'run_zone2_walk');">
          <div>
            <strong style="font-size:0.94rem;">30-Min Easy Zone-2 Brisk Walk / Jog</strong>
            <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">Low-impact cardiovascular recovery and lower-back decompression</div>
          </div>
          <span class="btn btn-sm">Use Today</span>
        </div>` : `
        <div class="swap-opt-btn" onclick="window._applyDayOverride('workout', 'tpl_indoor_cardio');">
          <div>
            <strong style="font-size:0.94rem;">Indoor Low-Impact Cardio Conditioning</strong>
            <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">Winter aerobic flow — zero running, zero jumping, zero lower-back impact</div>
          </div>
          <span class="btn btn-sm">Use Today</span>
        </div>`}`;
  }
  window.closeModal = closeModal;
  window.switchTab = switchTab;

  // ==================== 4-WEEK RIR PLAN BUILDER & SCIENCE GAP-FILLER ====================
  function renderPlanBuilder() {
    const s = STATE.settings || {};
    const showPlan = isPlanViewEnabled();
    if ($("chkPlanShowOnWorkout")) $("chkPlanShowOnWorkout").checked = showPlan;
    if ($("chkPlanShowLabel")) $("chkPlanShowLabel").textContent = showPlan ? "On (Showing Plan)" : "Off (Build Workout)";
    if ($("prPushups")) $("prPushups").value = Number(s.pr_pushups || 35);
    if ($("prPullups")) $("prPullups").value = Number(s.pr_pullups || 8);
    if ($("prSquats")) $("prSquats").value = Number(s.pr_squats || 16);
    if ($("prPlank")) $("prPlank").value = Number(s.pr_plank || 90);
    if ($("chkUse531")) $("chkUse531").checked = s.use_531_scaling !== false;
    if ($("chkWinterNoRun")) $("chkWinterNoRun").checked = Boolean(s.winter_no_run);

    const w = getCycleWeek();
    const wave = WAVE_META[w];
    if ($("prWavePreview")) {
      const pu = scaleMoveTarget531("Push-Ups", 10, 4);
      const pl = scaleMoveTarget531("Wide-Grip Pull-Ups", 3, 4);
      const sq = scaleMoveTarget531("Slow-Tempo Split Squats (L)", 10, 4);
      const pk = scaleMoveTarget531("Plank Hold (sec)", 45, 4);
      $("prWavePreview").textContent = `${wave.label} strength set targets: ${pu} Push-Ups · ${pl} Pull-Ups · ${sq} Split Squats/leg · ${pk}s Plank`;
    }

    // Science-Based Leverage Upgrade Nudge (>20 strict reps → harder leverage beats endless reps!)
    const tip = $("leverageScienceTip");
    if (tip) {
      const nudges = [];
      if (Number(s.pr_pushups || 0) >= 25) nudges.push("Push-Ups (25+): Science recommends leveling up to 3-Sec Tempo or Diamond Push-Ups in Skill Ladders (auto-scaled lower for harder leverage).");
      if (Number(s.pr_squats || 0) >= 22) nudges.push("Split Squats (22+/leg): Ready for 3-Sec Slow Tempo or Rear-Foot Elevated Split Squats for real leg strength with zero spinal load.");
      if (Number(s.pr_plank || 0) >= 120) nudges.push("Plank (120s+): Great core endurance — progress to Long-Lever RKC Planks or Hollow Holds for deeper spinal bracing.");
      if (Number(s.pr_pullups || 0) <= 15) nudges.push(`Pull-Ups (${s.pr_pullups || 8} max): Right in the gold-standard strength zone — submaximal sets (RIR 2–3) are ideal.`);
      tip.innerHTML = `<span><strong>Calisthenics Science:</strong> ${esc(nudges.join(" · ") || "All benchmarks sit in the optimal strength & longevity window.")}</span>`;
    }

    const offSet = new Set(Array.isArray(s.off_days) ? s.off_days.map(Number) : [5, 6]);
    document.querySelectorAll("[data-offday]").forEach((b) => {
      b.classList.toggle("active", offSet.has(Number(b.dataset.offday)));
    });

    // Plan start date
    const startInp = $("planStartDate");
    if (startInp && document.activeElement !== startInp) {
      startInp.value = s.plan_start_date || todayISO();
    }
    renderPlanStartSummary();

    // Render 4 clearly distinct Goal-Based 4-Week Program cards
    const goalGrid = $("goalPlansGrid");
    if (goalGrid) {
      goalGrid.innerHTML = GOAL_PLANS.map((g) => `
        <button type="button" class="goal-plan-card ${ACTIVE_GOAL_PLAN === g.id ? "active" : ""}" onclick="window._applyGoalPlan('${esc(g.id)}')">
          <div class="stack" style="gap:6px;">
            <span class="goal-plan-meta" style="color:var(--crimson-bright);font-weight:700;">${esc(g.tag)}</span>
            <span class="goal-plan-title" style="font-size:1.02rem;">${esc(g.title)}</span>
            <span class="goal-plan-desc">${esc(g.bestFor)}</span>
            <div class="mission-preview-pills" style="margin-top:4px;">
              ${(g.splitPills || []).map((p, idx) => `<span class="mission-preview-pill">D${idx + 1}: ${esc(p)}</span>`).join("")}
            </div>
          </div>
          <span class="btn btn-sm btn-green" style="align-self:flex-start;margin-top:4px;">Use This 4-Week Plan</span>
        </button>`).join("");
    }

    // Favorite workout picker (shows title, category, est. time, and exercises clearly)
    const picker = $("planAnchorPicker");
    if (picker) {
      const owned = (STATE.templates || []).filter(hasEquipmentForTemplate);
      picker.innerHTML = owned.map((t) => {
        const isSel = SELECTED_ANCHORS.has(t.id);
        const firstMoves = [...new Set((t.rounds || []).flatMap((r) => (r.moves || []).map((m) => m.exercise)))].slice(0, 3).join(" · ");
        return `
        <label class="anchor-chip ${isSel ? "selected" : ""}">
          <input type="checkbox" value="${esc(t.id)}" ${isSel ? "checked" : ""} onchange="window._togglePlanAnchor('${esc(t.id)}', this.checked, this)" />
          <div class="anchor-chip-body">
            <span class="anchor-chip-title">${esc(t.name)}</span>
            <span class="anchor-chip-meta">${esc(t.category || "Workout")} · ~${Number(t.est_min || 15)} min</span>
            <span class="anchor-chip-moves">${esc(firstMoves || t.notes || "")}</span>
          </div>
        </label>`;
      }).join("");
    }
    if ($("anchorSelectedCount")) {
      $("anchorSelectedCount").textContent = `${SELECTED_ANCHORS.size} selected`;
    }

    renderCustomScheduleGrid();
  }

  function renderPlanStartSummary() {
    const box = $("planStartSummary");
    if (!box) return;
    const saved = STATE.settings?.plan_start_date || "";
    const picked = getPlanStartIso();
    const track = getActiveTrack();
    const firstDay = (track?.days || []).slice().sort((a, b) => ((a.day - isoWeekdayIdx(picked) + 7) % 7) - ((b.day - isoWeekdayIdx(picked) + 7) % 7)).find((d) => d.type !== "recovery");
    const parts = [];
    if (saved) parts.push(`Current plan started <strong>${esc(fmtLongDate(saved))}</strong>.`);
    else parts.push("No start date saved yet — your current plan runs Monday to Sunday.");
    if (picked !== saved) {
      parts.push(`Picked <strong>${esc(fmtLongDate(picked))}</strong>: tap a goal plan or <strong>Build 4-Week Plan</strong> to build a new plan that starts that day, or <strong>Shift Current Plan</strong> to move the plan you have now.`);
    } else if (firstDay) {
      parts.push(`Your first workout of each week falls on <strong>${esc(DAY_LONGS[isoWeekdayIdx(picked)])}</strong> or the next training day after it.`);
    }
    box.innerHTML = `<span>${parts.join(" ")}</span>`;
  }

  // Re-lays the CURRENT plan so its Day 1 lands on the start date (keeps the same rest-day pattern and workout order).
  window._applyPlanStartToCurrent = async () => {
    const track = getActiveTrack();
    if (!track) return;
    const startIso = getPlanStartIso();
    const base = (Array.isArray(STATE.settings?.custom_schedule) && STATE.settings.custom_schedule.length === 7 && track.id === "custom_plan")
      ? STATE.settings.custom_schedule
      : (track.days || []);
    const sorted = base.slice().sort((a, b) => a.day - b.day);
    // Workout order as originally written (Day 1 = first training day counting from the old start weekday)
    const oldStart = STATE.settings?.plan_start_date ? isoWeekdayIdx(STATE.settings.plan_start_date) : 0;
    const ordered = [];
    for (let k = 0; k < 7; k++) {
      const d = sorted.find((x) => x.day === (oldStart + k) % 7);
      if (d && d.type !== "recovery") ordered.push({ type: d.type, ref: d.ref || "", label: d.label });
    }
    const offSet = new Set(sorted.filter((d) => d.type === "recovery").map((d) => d.day));
    const sched = layoutQueueFromStart(ordered, offSet, isoWeekdayIdx(startIso));
    const res = await api("/api/settings", "POST", {
      active_program: "custom_plan",
      custom_schedule: sched,
      cycle_name: STATE.settings?.cycle_name || track.name,
      plan_start_date: startIso,
      cycle_week: 1
    });
    STATE = res.state;
    saveDayOverrides({});
    SELECTED_DAY_IDX = null;
    renderAll();
    showToast(`Plan shifted — Day 1 is now ${fmtLongDate(startIso)}.`);
  };

  window._applyGoalPlan = async (goalId) => {
    const goal = GOAL_PLANS.find((g) => g.id === goalId);
    if (!goal) return;
    ACTIVE_GOAL_PLAN = goalId;
    const s = STATE.settings || {};
    const offSet = new Set(Array.isArray(s.off_days) ? s.off_days.map(Number) : [5, 6]);
    const winter = Boolean($("chkWinterNoRun")?.checked || s.winter_no_run);
    const owned = (STATE.templates || []).filter(hasEquipmentForTemplate);
    const daysMeta = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
    const activeDayIdxs = [0, 1, 2, 3, 4, 5, 6].filter((d) => !offSet.has(d));
    if (!activeDayIdxs.length) {
      showToast("Leave at least 1 training day open in your off-day rules first.");
      return;
    }

    const pickById = (id, fallbackId) =>
      owned.find((t) => t.id === id) || owned.find((t) => t.id === fallbackId) || owned[0];

    const queue = [];
    for (let i = 0; i < goal.workouts.length && queue.length < activeDayIdxs.length; i++) {
      // Cardio slot on 4th+ training day: Outdoor Run/Walk normally, or Indoor Low-Impact Cardio in Winter Mode for Lean Conditioning
      if (i === 3 && activeDayIdxs.length >= 4 && queue.length < activeDayIdxs.length) {
        if (!winter) {
          const rp = (STATE.run_presets || []).find((r) => r.id === goal.cardioRef) || (STATE.run_presets || [])[0];
          if (rp) queue.push({ type: "run", ref: rp.id, label: rp.name });
        } else if (goal.id === "lean_conditioning") {
          const ic = owned.find((t) => t.id === "tpl_indoor_cardio");
          if (ic) queue.push({ type: "workout", ref: ic.id, label: ic.name });
        }
        if (queue.length >= activeDayIdxs.length) break;
      }
      const tpl = pickById(goal.workouts[i], goal.zeroFallbacks[i]);
      if (tpl) queue.push({ type: "workout", ref: tpl.id, label: tpl.name });
    }
    while (queue.length < activeDayIdxs.length) {
      const extra = owned[queue.length % owned.length];
      queue.push({ type: "workout", ref: extra.id, label: extra.name });
    }

    const startIso = getPlanStartIso();
    const schedule = layoutQueueFromStart(queue, offSet, isoWeekdayIdx(startIso));

    const res = await api("/api/settings", "POST", {
      active_program: "custom_plan",
      custom_schedule: schedule,
      winter_no_run: winter,
      cycle_name: goal.title,
      plan_start_date: startIso,
      cycle_week: 1
    });
    STATE = res.state;
    // Clear any stale per-day overrides when applying a fresh goal plan
    saveDayOverrides({});
    renderAll();
    const sum = $("planBalanceSummary");
    if (sum) {
      sum.style.display = "flex";
      sum.innerHTML = `<span><strong>${esc(goal.title)} Applied:</strong> Built across your ${activeDayIdxs.length} active training days${winter ? " (No Running / Walking)" : ""}, starting ${esc(fmtLongDate(startIso))}. Check Workout to preview each day.</span>`;
    }
    showToast(`${goal.title} applied to your 4-week schedule!`);
  };

  window._togglePlanAnchor = (tid, checked, el) => {
    if (checked) SELECTED_ANCHORS.add(tid);
    else SELECTED_ANCHORS.delete(tid);
    if (el && el.closest(".anchor-chip")) {
      el.closest(".anchor-chip").classList.toggle("selected", Boolean(checked));
    }
    if ($("anchorSelectedCount")) {
      $("anchorSelectedCount").textContent = `${SELECTED_ANCHORS.size} selected`;
    }
  };

  function buildScienceFilled4WeekPlan() {
    const s = STATE.settings || {};
    const offSet = new Set(Array.isArray(s.off_days) ? s.off_days.map(Number) : [5, 6]);
    const winter = Boolean($("chkWinterNoRun")?.checked);
    const owned = (STATE.templates || []).filter(hasEquipmentForTemplate);
    const daysMeta = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

    const activeDayIdxs = [0, 1, 2, 3, 4, 5, 6].filter((d) => !offSet.has(d));
    if (!activeDayIdxs.length) {
      showToast("Leave at least 1 training day open (not all 7 days off)!");
      return;
    }

    // Start with user's chosen favorite anchor workouts
    const chosen = [...SELECTED_ANCHORS]
      .map((id) => owned.find((t) => t.id === id))
      .filter(Boolean);

    const hasPull = () => chosen.some((t) => t.category === "Pull / Back" || t.id === "tpl_shoulder_armor_pull" || t.id === "tpl_armstrong_pyramid");
    const hasLegs = () => chosen.some((t) => t.category === "Legs" || t.id === "tpl_strength_lower");
    const hasUpper = () => chosen.some((t) => t.id === "tpl_strength_upper" || t.category === "Push / Chest");

    const gapNotes = [];
    const scheduleQueue = chosen.map((t) => ({ type: "workout", ref: t.id, label: t.name }));

    // Science Gap-Filler: fill remaining active days intelligently for 1:1 Push/Pull, Legs, and optional Run/Walk
    const findOwned = (id, catFallback) => owned.find((t) => t.id === id) || owned.find((t) => t.category === catFallback) || owned[0];

    while (scheduleQueue.length < activeDayIdxs.length) {
      if (!hasPull() && !scheduleQueue.some((x) => x.ref === "tpl_shoulder_armor_pull" || x.ref === "tpl_zero_bar_back")) {
        const pullT = findOwned("tpl_shoulder_armor_pull", "Pull / Back");
        if (pullT) {
          scheduleQueue.push({ type: "workout", ref: pullT.id, label: pullT.name });
          gapNotes.push(`Added ${pullT.name} for 1:1 shoulder/back balance`);
          continue;
        }
      }
      if (!hasLegs() && !scheduleQueue.some((x) => x.ref === "tpl_strength_lower" || x.ref === "tpl_posterior_sprint")) {
        const legT = findOwned("tpl_strength_lower", "Legs");
        if (legT) {
          scheduleQueue.push({ type: "workout", ref: legT.id, label: legT.name });
          gapNotes.push(`Added ${legT.name} for lower-body & posterior chain balance`);
          continue;
        }
      }
      if (!winter && !scheduleQueue.some((x) => x.type === "run")) {
        scheduleQueue.push({ type: "run", ref: "run_zone2_walk", label: "30-Min Easy Zone-2 Walk / Jog" });
        gapNotes.push("Added back-friendly Zone-2 Walk/Jog for heart health");
        continue;
      }
      if (!hasUpper() && !scheduleQueue.some((x) => x.ref === "tpl_strength_upper")) {
        const upT = findOwned("tpl_strength_upper", "Push / Chest");
        if (upT) {
          scheduleQueue.push({ type: "workout", ref: upT.id, label: upT.name });
          gapNotes.push(`Added ${upT.name} for balanced upper strength`);
          continue;
        }
      }
      const flush = findOwned("tpl_joint_flush", "Core");
      scheduleQueue.push({ type: "workout", ref: flush.id, label: flush.name });
      gapNotes.push(`Added ${flush.name} for core & joint durability`);
    }

    const startIso = getPlanStartIso();
    const sched = layoutQueueFromStart(scheduleQueue, offSet, isoWeekdayIdx(startIso));

    api("/api/settings", "POST", {
      custom_schedule: sched,
      active_program: "custom_plan",
      winter_no_run: winter,
      off_days: Array.from(offSet),
      weekly_goal: activeDayIdxs.length,
      plan_start_date: startIso,
      cycle_week: 1
    }).then((res) => {
      STATE = res.state;
      saveDayOverrides({});
      renderAll();
      const b = $("planBalanceSummary");
      if (b) {
        b.style.display = "flex";
        b.innerHTML = `<span><strong>Science Gap-Filler Active:</strong> ${activeDayIdxs.length} training days/wk starting ${esc(fmtLongDate(startIso))} (${winter ? "Winter No-Run ON" : "Run/Walk enabled"}). ${esc(gapNotes.join(" · ") || "Your anchor picks already cover balanced movement patterns.")}</span>`;
      }
      showToast("4-Week Custom Plan built & activated!");
    });
  }

  function renderCustomScheduleGrid() {
    const grid = $("customScheduleGrid");
    if (!grid) return;
    const daysMeta = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
    const baseDays = (Array.isArray(STATE.settings?.custom_schedule) && STATE.settings.custom_schedule.length === 7)
      ? STATE.settings.custom_schedule
      : (getActiveTrack()?.days || []);
    const winter = Boolean(STATE.settings?.winter_no_run);
    const owned = (STATE.templates || []).filter(hasEquipmentForTemplate);
    const allOpts = [
      { val: "recovery:", label: "Rest / Off Day" },
      ...owned.map((t) => ({ val: `workout:${t.id}`, label: `Workout: ${t.name}` })),
      ...(winter ? [] : (STATE.run_presets || []).map((r) => ({ val: `run:${r.id}`, label: `Run / Walk: ${r.name}` })))
    ];
    grid.innerHTML = daysMeta.map((short, idx) => {
      const cur = baseDays[idx] || { type: "recovery", ref: "" };
      const curVal = cur.type === "recovery" ? "recovery:" : `${cur.type}:${cur.ref}`;
      return `
        <div class="sched-row">
          <span class="sched-day-lbl">${short}</span>
          <select class="sched-select" data-sched-day="${idx}">
            ${allOpts.map((o) => `<option value="${esc(o.val)}" ${o.val === curVal ? "selected" : ""}>${esc(o.label)}</option>`).join("")}
          </select>
        </div>`;
    }).join("");
  }

  // ==================== WORKOUTS LIBRARY ====================
  function renderWorkoutsLibrary() {
    const grid = $("templatesGrid");
    if (!grid) return;
    const all = STATE.templates || [];
    const byGear = ACTIVE_GEAR === "all"
      ? all
      : ACTIVE_GEAR === "zero"
        ? all.filter((t) => (t.gear || "zero") === "zero")
        : all.filter(hasEquipmentForTemplate);

    const list = ACTIVE_CAT === "all" ? byGear : byGear.filter((t) => (t.category || "Full Body") === ACTIVE_CAT);

    grid.innerHTML = list.length ? list.map((t) => {
      const gearLbl = t.gear === "zero" ? "ZERO GEAR" : t.gear === "bar_bands" ? "BAR / BANDS" : t.gear.toUpperCase();
      const firstMoves = (t.rounds?.[0]?.moves || []).map((m) => {
        const sc = scaleMoveTarget531(m.exercise, m.target, t.rounds.length);
        return `${sc} ${m.exercise}`;
      }).join(" · ");
      const lastSess = (STATE.sessions || []).find((s) => s.template_name === t.name);
      return `
        <article class="workout-card">
          <div>
            <div class="workout-meta">
              <span class="meta-accent">${esc(t.category)}</span>
              <span>·</span><span>${t.rounds.length} RDS</span>
              <span>·</span><span>~${t.est_min} MIN</span>
              <span>·</span><span>${esc(gearLbl)}</span>
            </div>
            <h3 class="workout-card-title">${esc(t.name)}</h3>
            <div class="workout-card-moves">${esc(firstMoves)}</div>
            ${t.notes ? `<p class="workout-card-notes">${esc(t.notes)}</p>` : ""}
          </div>
          <div class="workout-card-foot">
            <span class="workout-last">${lastSess ? `Last: ${fmtClock(lastSess.duration_sec)}` : "Ready"}</span>
            <div class="row" style="gap:6px;">
              <button class="btn btn-sm btn-ghost" type="button" onclick="window._editOrCloneTemplate('${esc(t.id)}', false)">Edit</button>
              <button class="btn btn-sm btn-ghost" type="button" onclick="window._editOrCloneTemplate('${esc(t.id)}', true)">Clone</button>
              <button class="btn btn-start-quiet btn-sm" type="button" onclick="window._startCircuit('${esc(t.id)}')">Start →</button>
            </div>
          </div>
        </article>`;
    }).join("") : `<div class="card"><p class="card-sub" style="margin:0;">No workouts match this filter. Try switching to All or check more gear under Progress &amp; Gear.</p></div>`;
  }

  window._quickMarkDayComplete = async (dayIdx) => {
    const track = getActiveTrack();
    if (!track) return;
    const s = STATE.stats || {};
    const mondayStr = s.week_monday || "";
    let isoDate = todayISO();
    if (mondayStr) {
      const dt = new Date(`${mondayStr}T12:00:00`);
      dt.setDate(dt.getDate() + Number(dayIdx || 0));
      isoDate = dt.toISOString().slice(0, 10);
    }
    const overrides = getDayOverrides();
    const baseDay = (track.days || []).find((d) => d.day === Number(dayIdx));
    if (!baseDay) return;
    const ov = overrides[String(baseDay.day)];
    const dayObj = ov ? { ...baseDay, type: ov.type, ref: ov.ref || "" } : baseDay;

    if (dayObj.type === "workout") {
      const tpl = (STATE.templates || []).find((t) => t.id === dayObj.ref);
      if (!tpl) return;
      const totalRds = (tpl.rounds || []).length;
      const rounds = (tpl.rounds || []).map((r, idx) => ({
        round_num: r.round_num || (idx + 1),
        label: r.label || `Round ${idx + 1}`,
        done: true,
        moves: (r.moves || []).map((m) => {
          const val = scaleMoveTarget531(m.exercise, m.target, totalRds);
          return {
            exercise: m.exercise,
            target: val,
            actual: val,
            weight_lbs: Number(m.weight_lbs || inferMoveGearWeight(m.exercise, tpl.gear)),
            category: m.category || "push",
            done: true
          };
        })
      }));
      const res = await api("/api/sessions", "POST", {
        template_id: tpl.id,
        template_name: tpl.name,
        env: tpl.gear || "zero",
        session_date: isoDate,
        duration_sec: Math.max(60, Number(tpl.est_min || 35) * 60),
        vest_lbs: 0,
        rpe: "solid",
        rounds
      });
      STATE = res.state;
      renderAll();
      playTone(1046, 140, 2);
      showToast(`${dayObj.short} marked complete ✓`);
    } else if (dayObj.type === "run") {
      const runP = (STATE.run_presets || []).find((r) => r.id === dayObj.ref);
      const res = await api("/api/run_logs", "POST", {
        run_date: isoDate,
        preset_name: runP ? runP.name : "Run / Walk",
        miles: 0,
        duration_sec: 1800,
        intervals_done: 1,
        notes: "Marked complete manually"
      });
      STATE = res.state;
      renderAll();
      playTone(1046, 140, 2);
      showToast(`${dayObj.short} run marked complete ✓`);
    }
  };

  window._unmarkDayComplete = async (isoDate) => {
    const sessMatches = (STATE.sessions || []).filter((x) => x.session_date === isoDate);
    const runMatches = (STATE.run_logs || []).filter((x) => x.run_date === isoDate);
    if (!sessMatches.length && !runMatches.length) return;
    if (!confirm(`Undo completed workout logged for ${isoDate}?`)) return;
    for (const s of sessMatches) {
      const res = await api(`/api/sessions/${encodeURIComponent(s.id)}`, "DELETE");
      if (res?.state) STATE = res.state;
    }
    for (const r of runMatches) {
      const res = await api(`/api/run_logs/${encodeURIComponent(r.id)}`, "DELETE");
      if (res?.state) STATE = res.state;
    }
    renderAll();
    showToast("Marked incomplete.");
  };

  // ==================== ACTIVE WORKOUT HUD (FOLD-CLOTHES FRIENDLY!) ====================
  window._startCircuit = (tplId, targetSessionDate = null) => {
    const t = (STATE.templates || []).find((x) => x.id === tplId);
    if (!t) return;
    if (ACTIVE_WORKOUT?.clockTimer) clearInterval(ACTIVE_WORKOUT.clockTimer);
    switchTab("today");
    window.scrollTo({ top: 0, behavior: "smooth" });
    $("verdictBanner").style.display = "none";

    const week = getCycleWeek();
    const isStr = (t.mode || "density") === "strength";
    const defaultRest = isStr ? Number(STATE.settings.strength_rest_sec || 90) : Number(STATE.settings.density_rest_sec || 60);
    const totalRds = (t.rounds || []).length;
    let savedRestMode = "set";
    try { savedRestMode = localStorage.getItem("hc_rest_mode") || "set"; } catch {}

    stopHoldTimer();
    stopRestTimer();

    ACTIVE_WORKOUT = {
      id: t.id, name: t.name, env: t.gear || "zero", mode: t.mode || "density",
      estMin: Number(t.est_min || 35),
      sessionDate: targetSessionDate || todayISO(),
      restSec: Number(t.rest_sec || defaultRest), restMode: savedRestMode,
      vestLbs: 0, rpe: "solid",
      viewIdx: 0, primerOpen: false, bonusOpen: false, primerDone: {}, startedAt: Date.now(), clockTimer: null,
      week,
      rounds: (t.rounds || []).map((r, idx) => ({
        round_num: r.round_num || (idx + 1),
        label: r.label || `Round ${idx + 1}`,
        done: false,
        isAmrap: week === 3 && idx === totalRds - 1,
        moves: (r.moves || []).map((m) => ({
          exercise: m.exercise,
          target: scaleMoveTarget531(m.exercise, m.target, totalRds),
          actual: scaleMoveTarget531(m.exercise, m.target, totalRds),
          weight_lbs: Number(m.weight_lbs || inferMoveGearWeight(m.exercise, t.gear)),
          category: m.category || "push",
          isDrop: false,
          done: false,
          timed: isTimedExercise(m.exercise)
        }))
      }))
    };

    renderActiveWorkout();
    playTone(660, 120, 1);
  };

  function renderActiveWorkout() {
    const card = $("activeWorkoutCard");
    const missionCard = $("missionCard");
    const impactCard = $("lastWorkoutImpactCard");
    if (!ACTIVE_WORKOUT) {
      if (card) card.style.display = "none";
      if (missionCard) missionCard.style.display = "block";
      return;
    }
    card.style.display = "block";
    if (missionCard) missionCard.style.display = "none";
    if (impactCard) impactCard.style.display = "none";

    const rounds = ACTIVE_WORKOUT.rounds;
    const doneCnt = rounds.filter((r) => r.done).length;
    const allDone = doneCnt === rounds.length && rounds.length > 0;
    const wave = WAVE_META[ACTIVE_WORKOUT.week || 1];

    $("activeWorkoutTitle").textContent = ACTIVE_WORKOUT.name;
    $("activeModeBadge").textContent = wave.label;
    $("activeWorkoutTarget").textContent = "Tap the circle next to each exercise when finished — timed holds include a built-in countdown.";
    const totalSets = rounds.reduce((s, r) => s + r.moves.length, 0);
    const doneSets = rounds.reduce((s, r) => s + r.moves.filter((m) => m.done || r.done).length, 0);
    $("activeProgBadge").textContent = `${doneSets} / ${totalSets} sets`;
    if ($("btnMarkAllDone")) $("btnMarkAllDone").style.display = allDone ? "none" : "inline-flex";

    const primerBox = $("jointPrimerBox");
    primerBox.style.display = ACTIVE_WORKOUT.primerOpen ? "block" : "none";
    if (ACTIVE_WORKOUT.primerOpen) {
      primerBox.innerHTML = (STATE.joint_primer || []).map((p) => `
        <label class="primer-item">
          <div class="row" style="gap:9px;">
            <input type="checkbox" ${ACTIVE_WORKOUT.primerDone[p.id] ? "checked" : ""} onchange="window._togglePrimerStep('${p.id}', this.checked)" />
            <span><strong>${esc(p.title)}</strong> <span style="color:var(--muted);font-size:0.8rem;">— ${esc(p.cue)}</span></span>
          </div>
          <span class="num" style="color:var(--crimson-bright);font-weight:700;font-size:0.78rem;">${esc(p.dur)}</span>
        </label>`).join("");
    }

    if ($("activeRoundStrip")) $("activeRoundStrip").style.display = "none";

    const focusKey = detectWorkoutFocus(ACTIVE_WORKOUT);
    const bonusRounds = rounds.filter((r) => r.isBonus);
    const bonusCount = bonusRounds.length;
    const peakCount = bonusRounds.filter((r) => r.bonusType === "peak").length;
    const exHistory = buildExerciseHistoryMap();

    const roundsHtml = rounds.map((rd, ri) => {
      const rdTotal = (rd.moves || []).length;
      const rdDoneCnt = (rd.moves || []).filter((m) => m.done || rd.done).length;
      const rdComplete = rd.done || (rdTotal > 0 && rdDoneCnt === rdTotal);
      const isCollapsed = Boolean(rd.collapsed);
      const bonusOpts = rd.isBonus ? getBonusExerciseOptions(rd.bonusType) : [];
      return `
        <section class="workout-round-section ${rd.isBonus ? "is-bonus" : ""} ${rdComplete ? "is-complete" : ""} ${isCollapsed ? "is-collapsed" : ""}" id="roundSec-${ri}">
          <div class="workout-round-head is-clickable" role="button" tabindex="0" aria-expanded="${!isCollapsed}" onclick="window._toggleRoundCollapse(${ri})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window._toggleRoundCollapse(${ri});}">
            <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="round-chevron" aria-hidden="true">${isCollapsed ? "▸" : "▾"}</span>
              <h3 class="workout-round-title">${esc(rd.label)}</h3>
              ${rd.isBonus ? `<span class="badge">BONUS SET</span>` : ""}
              ${rd.isAmrap ? `<span class="badge">MAX EFFORT ★</span>` : ""}
            </div>
            <div class="row" style="gap:6px;align-items:center;">
              ${rd.isBonus ? `<button type="button" class="btn btn-ghost btn-sm" style="padding:4px 8px;font-size:0.72rem;" onclick="event.stopPropagation(); window._removeBonusRound(${ri})">Remove</button>` : ""}
              <span class="badge num ${rdComplete ? "green" : ""}">${rdComplete ? "COMPLETE ✓" : `${rdDoneCnt} / ${rdTotal}`}</span>
            </div>
          </div>
          ${!isCollapsed ? `
          ${rd.isBonus && bonusOpts.length ? `
            <div class="bonus-ex-picker-row">
              <label for="bonusExSel-${ri}">Exercise</label>
              <select id="bonusExSel-${ri}" class="track-select bonus-ex-select" onchange="window._changeBonusExercise(${ri}, this.value)">
                ${bonusOpts.map((opt) => `<option value="${esc(opt.key)}" ${rd.bonusExKey === opt.key ? "selected" : ""}>${esc(opt.label)}</option>`).join("")}
              </select>
            </div>` : ""}
          ${rd.bonusNote ? `<div class="bonus-round-note">${esc(rd.bonusNote)}</div>` : ""}
          <div class="stack" style="gap:8px;">
            ${(rd.moves || []).map((m, mi) => {
              const gk = inferMoveGearKey(m.exercise, ACTIVE_WORKOUT.env);
              const wts = gk ? getOwnedGearWeights(gk) : [];
              const showWt = Boolean(gk) || Number(m.weight_lbs || 0) > 0;
              const timed = m.timed !== undefined ? m.timed : isTimedExercise(m.exercise);
              const isDone = Boolean(m.done || rd.done);
              const hKey = `${ri}:${mi}`;
              const isHolding = HOLD_KEY === hKey && Boolean(HOLD_TIMER);
              const holdSecs = (HOLD_KEY === hKey && HOLD_LEFT > 0) ? HOLD_LEFT : Math.max(5, Number(m.actual || 30));
              const hist = exHistory[normalizeExKey(m.exercise)];
              const histUnit = timed ? "s" : "";
              return `
              <div class="focus-move-row ${m.isDrop ? "is-drop-set" : ""} ${isDone ? "is-done" : ""}">
                <div class="focus-move-main">
                  <button type="button" class="move-bullet ${isDone ? "done" : ""}" aria-label="${isDone ? "Mark incomplete" : "Mark set complete"}" onclick="window._toggleMoveDone(${ri},${mi})">${isDone ? "✓" : ""}</button>
                  <div class="focus-move-info">
                    <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;">
                      <div class="focus-move-name">${esc(m.exercise)}</div>
                      ${showWt && !m.isDrop ? `<button type="button" class="btn-demo-mini" onclick="window._addDropSet(${ri},${mi})">+ Drop</button>` : ""}
                    </div>
                    ${hist ? `<div class="move-history-tag num">Last: ${hist.last}${histUnit} · Best: ${hist.best}${histUnit}</div>` : ""}
                    ${showWt ? `
                      <div class="row" style="gap:6px;margin-top:8px;align-items:center;flex-wrap:wrap;">
                        <label class="hud-load-box" style="padding:3px 7px;">
                          <span>Wt</span>
                          <input type="number" min="0" max="500" step="2.5" value="${Number(m.weight_lbs || 0)}" onchange="window._setMoveWeight(${ri},${mi},this.value)" />
                          <span>lb</span>
                        </label>
                        ${wts.map((w) => `<button type="button" class="weight-chip ${Number(m.weight_lbs) === w ? "active" : ""}" onclick="window._setMoveWeight(${ri},${mi},${w})">${w}lb</button>`).join("")}
                      </div>` : ""}
                  </div>
                </div>
                <div class="focus-move-controls" onclick="event.stopPropagation()">
                  ${timed ? `
                    <div class="hold-timer-wrap">
                      <button type="button" class="hold-timer-btn ${isHolding ? "running" : ""}" id="holdBtn-${ri}-${mi}" onclick="window._toggleHoldTimer(${ri},${mi})">
                        <span>${isHolding ? "⏸" : "▶"}</span>
                        <span id="holdDisp-${ri}-${mi}">${fmtClock(holdSecs)}</span>
                      </button>
                      <button type="button" class="hold-reset-btn" title="Reset hold timer" onclick="window._resetHoldTimer(${ri},${mi})">↺</button>
                    </div>` : ""}
                  <div class="focus-stepper">
                    <button type="button" class="rep-chip" aria-label="Decrease" onclick="window._stepMove(${ri},${mi},${timed ? -5 : -1})">−</button>
                    <input type="number" class="rep-input num" id="repInput-${ri}-${mi}" min="0" max="600" value="${m.actual}" oninput="window._setMoveVal(${ri},${mi},this.value)" onchange="window._setMoveVal(${ri},${mi},this.value)" />
                    <button type="button" class="rep-chip" aria-label="Increase" onclick="window._stepMove(${ri},${mi},${timed ? 5 : 1})">+</button>
                    <span class="unit-tag">${timed ? "sec" : "reps"}</span>
                  </div>
                </div>
              </div>`;
            }).join("")}
          </div>
          ` : ""}
        </section>`;
    }).join("");

    $("activeCurrentRound").innerHTML = `
      <div class="focus-stage">
        <div class="stack" style="gap:14px;">${roundsHtml}</div>
        <div class="bonus-drawer-wrap">
          <button type="button" class="btn btn-sm bonus-toggle-btn" onclick="window._toggleBonusDrawer()">
            <span>${ACTIVE_WORKOUT.bonusOpen ? "▾ Hide Bonus Finishers" : "+ Add Bonus Finisher (Optional)"}</span>
            ${bonusCount > 0 ? `<span class="badge">${bonusCount} Added</span>` : ""}
          </button>
          ${ACTIVE_WORKOUT.bonusOpen ? renderBonusPickerHtml(focusKey, bonusCount, peakCount, ACTIVE_WORKOUT.week) : ""}
        </div>
        <div class="focus-actions" style="margin-top:16px;">
          <button type="button" class="btn btn-green btn-lg" style="width:100%;" onclick="window._finishActiveSession()">Finish &amp; Log Workout →</button>
        </div>
      </div>`;
  }

  function normalizeExKey(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/\s*·\s*(set|rung|cluster)\s*\d+.*$/i, "")
      .replace(/\s*\(drop set\)\s*/gi, "")
      .trim();
  }

  function buildExerciseHistoryMap() {
    const map = {};
    const sessions = STATE.sessions || [];
    for (let si = 0; si < sessions.length; si++) {
      const sess = sessions[si];
      const byEx = {};
      (sess.rounds || []).forEach((r) => {
        (r.moves || []).forEach((m) => {
          const val = Number(m.actual ?? m.reps ?? 0);
          if (val <= 0) return;
          const k = normalizeExKey(m.exercise);
          if (!k) return;
          if (!byEx[k]) byEx[k] = [];
          byEx[k].push(val);
        });
      });
      Object.entries(byEx).forEach(([k, vals]) => {
        const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
        const mx = Math.max(...vals);
        if (!map[k]) {
          map[k] = { last: avg, best: mx };
        } else if (mx > map[k].best) {
          map[k].best = mx;
        }
      });
    }
    return map;
  }

  function detectWorkoutFocus(wk) {
    const name = String(wk?.name || "").toLowerCase();
    if (name.includes("pull") || name.includes("back")) return "pull";
    if (name.includes("push") || name.includes("chest")) return "push";
    if (name.includes("leg") || name.includes("lower")) return "legs";
    if (name.includes("core") || name.includes("plank") || name.includes("ab")) return "core";
    const cats = { push: 0, pull: 0, legs: 0, core: 0 };
    (wk?.rounds || []).filter((r) => !r.isBonus).forEach((r) => {
      (r.moves || []).forEach((m) => {
        const c = String(m.category || "").toLowerCase();
        if (cats[c] !== undefined) cats[c] += 1;
      });
    });
    const top = Object.entries(cats).sort((a, b) => b[1] - a[1])[0];
    return (top && top[1] > 0) ? top[0] : "push";
  }

  function getBonusExerciseOptions(type) {
    const prPull = Number(STATE.settings?.pr_pullups || 8);
    const prPush = Number(STATE.settings?.pr_pushups || 35);
    const backoffPushReps = Math.max(8, Math.min(12, Math.round(prPush * 0.32)));
    if (type === "peak") {
      return [
        { key: "peak_push_archer", label: "Decline / Archer Push-Ups (5 reps)", name: "Decline / Archer Push-Ups", reps: 5, cat: "push", timed: false },
        { key: "peak_push_planche", label: "Pseudo-Planche Push-Ups (4 reps)", name: "Pseudo-Planche Push-Ups", reps: 4, cat: "push", timed: false },
        { key: "peak_pull_explosive", label: "Chest-to-Bar / Explosive Pull-Ups (4 reps)", name: "Chest-to-Bar / Explosive Pull-Ups", reps: 4, cat: "pull", timed: false },
        { key: "peak_pull_neg", label: "Slow 3s Negative Pull-Ups (3 reps)", name: "Slow 3s Negative Pull-Ups", reps: 3, cat: "pull", timed: false },
        { key: "peak_pull_band", label: "Heavy Band Rows · 2s Pause (6 reps)", name: "Heavy Band Rows (2s Pause)", reps: 6, cat: "pull", timed: false },
        { key: "peak_legs_pistol", label: "Assisted Pistol Squats · Each Side (4 reps)", name: "Assisted Pistol Squats (Each Side)", reps: 4, cat: "legs", timed: false },
        { key: "peak_legs_split", label: "Tempo 3-1-1 Split Squats · Each (5 reps)", name: "Tempo 3-1-1 Split Squats (Each)", reps: 5, cat: "legs", timed: false },
        { key: "peak_core_rkc", label: "RKC Hardstyle Plank (30 sec)", name: "RKC Hardstyle Plank", reps: 30, cat: "core", timed: true },
        { key: "peak_core_hollow", label: "Hollow Body Hold (30 sec)", name: "Hollow Body Hold", reps: 30, cat: "core", timed: true }
      ];
    }
    if (type === "backoff3" || type === "backoff5") {
      return [
        { key: "bo_push_inc", label: `Incline / Tempo Push-Ups (${backoffPushReps} reps)`, name: "Incline / Tempo Push-Ups", reps: backoffPushReps, cat: "push", timed: false },
        { key: "bo_push_std", label: `Strict Push-Ups (${backoffPushReps} reps)`, name: "Strict Push-Ups", reps: backoffPushReps, cat: "push", timed: false },
        { key: "bo_pull_band", label: "Controlled Band Rows (10 reps)", name: "Controlled Band Rows", reps: 10, cat: "pull", timed: false },
        { key: "bo_pull_inv", label: "Inverted / Doorway Rows (10 reps)", name: "Inverted / Doorway Rows", reps: 10, cat: "pull", timed: false },
        { key: "bo_legs_squat", label: "Bodyweight Tempo Squats (12 reps)", name: "Bodyweight Tempo Squats", reps: 12, cat: "legs", timed: false },
        { key: "bo_core_deadbug", label: "Dead Bugs · Slow & Braced (10 reps)", name: "Dead Bugs (Slow & Braced)", reps: 10, cat: "core", timed: false }
      ];
    }
    if (type === "pyramid") {
      const pullRungs = prPull >= 10 ? [2, 3, 4, 3, 2] : [1, 2, 3, 2, 1];
      const pushRungs = prPush >= 30 ? [4, 6, 8, 6, 4] : [3, 4, 6, 4, 3];
      return [
        { key: "pyr_pull", label: `Strict Pull-Ups (${pullRungs.join("-")})`, name: "Strict Pull-Ups", rungs: pullRungs, cat: "pull", timed: false },
        { key: "pyr_push", label: `Strict Push-Ups (${pushRungs.join("-")})`, name: "Strict Push-Ups", rungs: pushRungs, cat: "push", timed: false },
        { key: "pyr_rows", label: "Band Rows (5-7-9-7-5)", name: "Band Rows", rungs: [5, 7, 9, 7, 5], cat: "pull", timed: false },
        { key: "pyr_squats", label: "Bodyweight Squats (6-8-10-8-6)", name: "Bodyweight Squats", rungs: [6, 8, 10, 8, 6], cat: "legs", timed: false },
        { key: "pyr_plank", label: "Forearm Plank (20s-30s-40s-30s-20s)", name: "Forearm Plank", rungs: [20, 30, 40, 30, 20], cat: "core", timed: true }
      ];
    }
    return [
      { key: "burn_push", label: "20-Rep Incline Push-Ups (1×20)", name: "20-Rep Incline Push-Ups (Breather)", clusters: [20], cat: "push", timed: false },
      { key: "burn_rows", label: "Band Rows · Rest-Pause (12 / 6 / 4)", name: "Band Rows", clusters: [12, 6, 4], cat: "pull", timed: false },
      { key: "burn_squats", label: "20-Rep Bodyweight Squats (1×20)", name: "20-Rep Bodyweight Squats (Breather)", clusters: [20], cat: "legs", timed: false },
      { key: "burn_core", label: "Rest-Pause Dead Bugs (1×20)", name: "Rest-Pause Dead Bugs", clusters: [20], cat: "core", timed: false }
    ];
  }

  function makeMovesForBonusOption(type, opt) {
    const mk = (exercise, target, category, timed = false) => ({
      exercise, target, actual: target, weight_lbs: 0, category, isDrop: false, done: false, timed
    });
    if (type === "peak") {
      return [mk(opt.name, opt.reps, opt.cat, opt.timed)];
    }
    if (type === "backoff3" || type === "backoff5") {
      const sets = type === "backoff5" ? 5 : 3;
      return Array.from({ length: sets }, (_, i) => mk(`${opt.name} — Set ${i + 1}`, opt.reps, opt.cat, opt.timed));
    }
    if (type === "pyramid") {
      return (opt.rungs || [3, 4, 6, 4, 3]).map((n, i) => mk(`${opt.name} — Step ${i + 1}`, n, opt.cat, opt.timed));
    }
    if ((opt.clusters || []).length > 1) {
      return opt.clusters.map((n, i) => mk(i === 0 ? `${opt.name} — Mini-Set 1` : `${opt.name} — Rest 15s, then Mini-Set ${i + 1}`, n, opt.cat, opt.timed));
    }
    return [mk(opt.name, (opt.clusters || [20])[0], opt.cat, opt.timed)];
  }

  function getBonusHowToNote(type, opt) {
    if (type === "peak") {
      return "How to do it: Do 1 extra set of this harder movement for strict, clean reps. Stop right away if your form breaks down.";
    }
    if (type === "backoff3" || type === "backoff5") {
      const sets = type === "backoff5" ? 5 : 3;
      return `How to do it: Do ${sets} extra smooth, controlled sets with ~60 sec rest between sets — steady pace, no straining.`;
    }
    if (type === "pyramid") {
      const unit = opt.timed ? "s" : "";
      const seq = (opt.rungs || [1, 2, 3, 2, 1]).map((n) => `${n}${unit}`).join(" → ");
      return `How to do it: Go up and back down (${seq}). Do Step 1, rest 20–30 sec, do Step 2, rest 20–30 sec, and keep going until all 5 boxes are checked.`;
    }
    if ((opt.clusters || []).length > 1) {
      const seq = opt.clusters.join(" → ");
      return `How to do it: Do ${seq} reps as 3 quick mini-sets, resting ONLY 15 seconds between each mini-set.`;
    }
    return "How to do it: Hit 20 total reps. Pause 3–5 seconds to catch your breath whenever you need, then keep going until you reach 20.";
  }

  function renderBonusPickerHtml(focus, bonusCount, peakCount, week) {
    const focusLabel = { pull: "Pull / Back", push: "Push / Chest", legs: "Legs / Lower", core: "Core / Bracing" }[focus] || "Full Body";
    const weekWarn = Number(week || 1) === 4
      ? `<div class="guardrail-banner warn" style="margin:0 0 10px;"><span><strong>Week 4 · Light:</strong> Recovery weeks work best without heavy finishers — keep form crisp if you add one.</span></div>`
      : "";
    const stackTip = bonusCount > 0
      ? `<div class="bonus-lock-note">${bonusCount} bonus finisher${bonusCount > 1 ? "s" : ""} added — you can add more below, and switch any exercise from its dropdown.</div>`
      : "";

    return `
      <div class="bonus-picker-panel">
        ${weekWarn}
        <div class="row-between" style="margin-bottom:8px;">
          <span class="eyebrow">Auto-Matched to ${esc(focusLabel)}</span>
        </div>
        ${stackTip}
        <div class="bonus-option-grid">
          <button type="button" class="bonus-opt-card" onclick="window._addBonusFinisher('peak')">
            <div class="row-between">
              <strong>Peak Set${peakCount >= 1 ? ` #${peakCount + 1}` : ""}</strong>
              <span class="badge">Strength</span>
            </div>
            <p>1 extra set of a harder variation for 3–5 strict reps when you still feel strong.</p>
          </button>
          <button type="button" class="bonus-opt-card" onclick="window._addBonusFinisher('backoff3')">
            <div class="row-between">
              <strong>Back-Off Volume (3×10)</strong>
              <span class="badge">Quality Vol</span>
            </div>
            <p>3 extra smooth sets of an easier move (~60s rest) to build muscle without joint wear.</p>
          </button>
          <button type="button" class="bonus-opt-card" onclick="window._addBonusFinisher('backoff5')">
            <div class="row-between">
              <strong>High-Volume Builder (5×10)</strong>
              <span class="badge">Hypertrophy</span>
            </div>
            <p>5 extra smooth sets of an easier move (~60s rest) for maximum pump &amp; endurance.</p>
          </button>
          <button type="button" class="bonus-opt-card" onclick="window._addBonusFinisher('pyramid')">
            <div class="row-between">
              <strong>Pyramid Ladder</strong>
              <span class="badge">Skill &amp; Reps</span>
            </div>
            <p>Step up then back down (e.g. 1 → 2 → 3 → 2 → 1 reps, 20–30s rest). Great for building pull-ups.</p>
          </button>
          <button type="button" class="bonus-opt-card" onclick="window._addBonusFinisher('burnout')">
            <div class="row-between">
              <strong>20-Rep Burnout / Rest-Pause</strong>
              <span class="badge">2-Min Finisher</span>
            </div>
            <p>Hit 20 total reps (short 3–5s breaths allowed) or 3 quick mini-sets with 15s rests.</p>
          </button>
        </div>
      </div>`;
  }

  function buildBonusFinisherRound(type, wk) {
    const focus = detectWorkoutFocus(wk);
    const owned = new Set(STATE.settings?.equipment || []);
    const hasBar = owned.has("pullup_bar");
    const hasBands = owned.has("bands");
    const peakNum = wk.rounds.filter((r) => r.bonusType === "peak").length + 1;
    const opts = getBonusExerciseOptions(type);

    let defaultKey = opts[0].key;
    if (type === "peak") {
      if (focus === "pull") defaultKey = hasBar ? (peakNum === 1 ? "peak_pull_explosive" : "peak_pull_neg") : "peak_pull_band";
      else if (focus === "legs") defaultKey = peakNum === 1 ? "peak_legs_pistol" : "peak_legs_split";
      else if (focus === "core") defaultKey = peakNum === 1 ? "peak_core_rkc" : "peak_core_hollow";
      else defaultKey = peakNum === 1 ? "peak_push_archer" : "peak_push_planche";
    } else if (type === "backoff3" || type === "backoff5") {
      if (focus === "pull") defaultKey = hasBands ? "bo_pull_band" : "bo_pull_inv";
      else if (focus === "legs") defaultKey = "bo_legs_squat";
      else if (focus === "core") defaultKey = "bo_core_deadbug";
      else defaultKey = "bo_push_inc";
    } else if (type === "pyramid") {
      if (focus === "pull") defaultKey = hasBar ? "pyr_pull" : "pyr_rows";
      else if (focus === "legs") defaultKey = "pyr_squats";
      else if (focus === "core") defaultKey = "pyr_plank";
      else defaultKey = "pyr_push";
    } else {
      if (focus === "pull") defaultKey = "burn_rows";
      else if (focus === "legs") defaultKey = "burn_squats";
      else if (focus === "core") defaultKey = "burn_core";
      else defaultKey = "burn_push";
    }

    const opt = opts.find((o) => o.key === defaultKey) || opts[0];
    const labels = {
      peak: `Peak Set #${peakNum}`,
      backoff3: "Back-Off Volume (3×10)",
      backoff5: "High-Volume Builder (5×10)",
      pyramid: "Pyramid Ladder",
      burnout: (opt.clusters || []).length > 1 ? "Quick Burnout (3 Mini-Sets)" : "20-Rep Burnout"
    };

    return {
      round_num: wk.rounds.length + 1,
      label: labels[type] || "Bonus Finisher",
      isBonus: true, bonusType: type, bonusExKey: opt.key, collapsed: false,
      bonusNote: getBonusHowToNote(type, opt),
      done: false, isAmrap: false,
      moves: makeMovesForBonusOption(type, opt)
    };
  }

  window._toggleBonusDrawer = () => {
    if (!ACTIVE_WORKOUT) return;
    ACTIVE_WORKOUT.bonusOpen = !ACTIVE_WORKOUT.bonusOpen;
    renderActiveWorkout();
  };

  window._toggleRoundCollapse = (ri) => {
    if (!ACTIVE_WORKOUT) return;
    const rd = ACTIVE_WORKOUT.rounds[ri];
    if (!rd) return;
    rd.collapsed = !rd.collapsed;
    renderActiveWorkout();
  };
  window._toggleBonusRound = window._toggleRoundCollapse;

  window._changeBonusExercise = (ri, optKey) => {
    if (!ACTIVE_WORKOUT) return;
    const rd = ACTIVE_WORKOUT.rounds[ri];
    if (!rd || !rd.isBonus) return;
    const opts = getBonusExerciseOptions(rd.bonusType);
    const opt = opts.find((o) => o.key === optKey);
    if (!opt) return;
    rd.bonusExKey = opt.key;
    rd.done = false;
    rd.moves = makeMovesForBonusOption(rd.bonusType, opt);
    rd.bonusNote = getBonusHowToNote(rd.bonusType, opt);
    if (rd.bonusType === "burnout") {
      rd.label = (opt.clusters || []).length > 1 ? "Quick Burnout (3 Mini-Sets)" : "20-Rep Burnout";
    }
    renderActiveWorkout();
  };

  window._addBonusFinisher = (type) => {
    if (!ACTIVE_WORKOUT) return;
    const rd = buildBonusFinisherRound(type, ACTIVE_WORKOUT);
    ACTIVE_WORKOUT.rounds.push(rd);
    ACTIVE_WORKOUT.bonusOpen = false;
    playTone(784, 110, 1);
    renderActiveWorkout();
    showToast(`Added ${rd.label}!`);
    setTimeout(() => {
      const el = document.getElementById(`roundSec-${ACTIVE_WORKOUT.rounds.length - 1}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  };

  window._removeBonusRound = (ri) => {
    if (!ACTIVE_WORKOUT) return;
    const rd = ACTIVE_WORKOUT.rounds[ri];
    if (!rd || !rd.isBonus) return;
    ACTIVE_WORKOUT.rounds.splice(ri, 1);
    renderActiveWorkout();
    showToast(`Removed ${rd.label}`);
  };

  function analyzeSessionPerformance(rounds) {
    const mainDoneMoves = [];
    (rounds || []).filter((r) => !r.isBonus).forEach((r) => {
      (r.moves || []).forEach((m) => {
        if ((r.done || m.done) && Number(m.target || 0) > 0) mainDoneMoves.push(m);
      });
    });

    let totalActual = 0;
    let totalTarget = 0;
    const buckets = {
      push: { actual: 0, target: 0, count: 0 },
      pull: { actual: 0, target: 0, count: 0 },
      legs: { actual: 0, target: 0, count: 0 },
      plank: { actual: 0, target: 0, count: 0 }
    };

    mainDoneMoves.forEach((m) => {
      const a = Number(m.actual || 0);
      const t = Number(m.target || 0);
      totalActual += a;
      totalTarget += t;
      const nm = String(m.exercise || "").toLowerCase();
      if (nm.includes("push-up") || nm.includes("push up")) {
        buckets.push.actual += a; buckets.push.target += t; buckets.push.count += 1;
      } else if (nm.includes("pull-up") || nm.includes("chin-up") || nm.includes("pull up")) {
        buckets.pull.actual += a; buckets.pull.target += t; buckets.pull.count += 1;
      } else if (nm.includes("squat") || nm.includes("lunge")) {
        buckets.legs.actual += a; buckets.legs.target += t; buckets.legs.count += 1;
      } else if (m.timed || nm.includes("plank") || nm.includes("hollow") || nm.includes("hold")) {
        buckets.plank.actual += a; buckets.plank.target += t; buckets.plank.count += 1;
      }
    });

    const ratio = totalTarget > 0 ? (totalActual / totalTarget) : 1;
    let rpe = "solid";
    let statusLabel = "On Target";
    if (ratio >= 1.12) { rpe = "easy"; statusLabel = "Beat Targets"; }
    else if (ratio < 0.92) { rpe = "hard"; statusLabel = "Adjusted Load"; }

    const s = STATE.settings || {};
    const bumps = [];
    const lowered = [];

    const checkBucket = (key, settingKey, label, minDelta, bumpStep, unit) => {
      const b = buckets[key];
      if (!b.count) return;
      const avgDelta = (b.actual - b.target) / b.count;
      const bRatio = b.target > 0 ? b.actual / b.target : 1;
      const curVal = Number(s[settingKey] || 0);
      if (avgDelta >= minDelta && bRatio >= 1.12) {
        const nextVal = curVal + bumpStep;
        bumps.push({ settingKey, label, curVal, nextVal, bumpStep, avgDelta: Math.round(avgDelta), unit });
      } else if (avgDelta <= -minDelta) {
        lowered.push({ label, avgDelta: Math.round(avgDelta), unit });
      }
    };

    checkBucket("push", "pr_pushups", "Push-Ups", 2, 2, "reps");
    checkBucket("pull", "pr_pullups", "Pull-Ups", 1, 1, "reps");
    checkBucket("legs", "pr_squats", "Squats / Legs", 2, 2, "reps");
    checkBucket("plank", "pr_plank", "Plank / Holds", 5, 10, "sec");

    return { rpe, statusLabel, ratio, bumps, lowered };
  }

  let LAST_SESSION_PERF = null;
  window._applyPerformanceBumps = async () => {
    if (!LAST_SESSION_PERF || !LAST_SESSION_PERF.bumps.length) return;
    const patch = {};
    LAST_SESSION_PERF.bumps.forEach((b) => { patch[b.settingKey] = b.nextVal; });
    const res = await api("/api/settings", "POST", patch);
    STATE = res.state;
    LAST_SESSION_PERF = { ...LAST_SESSION_PERF, bumps: [], applied: true };
    const box = document.getElementById("debriefProgressBox");
    if (box) {
      box.innerHTML = `<strong style="color:var(--green);">Baseline Leveled Up ✓</strong><div style="font-size:0.84rem;color:var(--ink-secondary);margin-top:3px;">Next week's prescribed targets will automatically scale up from your new numbers.</div>`;
    }
    renderAll();
    showToast("Baselines bumped — future targets upgraded!");
  };

  window._togglePrimerStep = (pid, checked) => { if (ACTIVE_WORKOUT) ACTIVE_WORKOUT.primerDone[pid] = checked; };
  window._jumpRound = (idx) => { if (!ACTIVE_WORKOUT) return; ACTIVE_WORKOUT.viewIdx = idx; renderActiveWorkout(); };
  window._setRpe = (rpe) => { if (!ACTIVE_WORKOUT) return; ACTIVE_WORKOUT.rpe = rpe; renderActiveWorkout(); };
  function syncMoveValForward(ri, exName, nextVal) {
    for (let r = ri + 1; r < ACTIVE_WORKOUT.rounds.length; r++) {
      if (ACTIVE_WORKOUT.rounds[r].done) continue;
      ACTIVE_WORKOUT.rounds[r].moves.forEach((m, mIdx) => {
        if (m.exercise === exName && !m.done && !m.isDrop) {
          m.actual = nextVal;
          const inp = document.getElementById(`repInput-${r}-${mIdx}`);
          if (inp && document.activeElement !== inp) inp.value = nextVal;
          const disp = document.getElementById(`holdDisp-${r}-${mIdx}`);
          if (disp && HOLD_KEY !== `${r}:${mIdx}`) disp.textContent = fmtClock(nextVal);
        }
      });
    }
  }

  window._stepMove = (ri, mi, delta) => {
    if (!ACTIVE_WORKOUT) return;
    const mv = ACTIVE_WORKOUT.rounds[ri]?.moves[mi];
    if (!mv) return;
    const minVal = (mv.timed || isTimedExercise(mv.exercise)) ? 5 : 0;
    mv.actual = Math.max(minVal, Number(mv.actual || 0) + delta);
    syncMoveValForward(ri, mv.exercise, mv.actual);
    if (HOLD_KEY === `${ri}:${mi}`) {
      stopHoldTimer();
      HOLD_KEY = null;
      HOLD_LEFT = 0;
    }
    renderActiveWorkout();
  };
  window._setMoveVal = (ri, mi, val) => {
    if (!ACTIVE_WORKOUT) return;
    const mv = ACTIVE_WORKOUT.rounds[ri]?.moves[mi];
    if (!mv) return;
    const nextVal = Math.max(0, Number(val || 0));
    mv.actual = nextVal;
    syncMoveValForward(ri, mv.exercise, nextVal);
    const key = `${ri}:${mi}`;
    if (HOLD_KEY === key) {
      stopHoldTimer();
      HOLD_KEY = null;
      HOLD_LEFT = 0;
      const btn = document.getElementById(`holdBtn-${ri}-${mi}`);
      if (btn) {
        btn.classList.remove("running");
        const iconSpan = btn.querySelector("span:first-child");
        if (iconSpan) iconSpan.textContent = "▶";
      }
    }
    const disp = document.getElementById(`holdDisp-${ri}-${mi}`);
    if (disp) disp.textContent = fmtClock(nextVal);
  };

  window._markAllWorkoutDone = () => {
    if (!ACTIVE_WORKOUT) return;
    stopHoldTimer();
    HOLD_KEY = null;
    HOLD_LEFT = 0;
    stopRestTimer();
    ACTIVE_WORKOUT.rounds.forEach((r) => {
      r.done = true;
      (r.moves || []).forEach((m) => { m.done = true; });
    });
    ACTIVE_WORKOUT.viewIdx = Math.max(0, ACTIVE_WORKOUT.rounds.length - 1);
    playTone(1046, 130, 2);
    renderActiveWorkout();
    showToast("All sets marked complete — tap Finish to save!");
  };
  window._setMoveWeight = (ri, mi, val) => {
    if (!ACTIVE_WORKOUT) return;
    const w = Math.max(0, Number(val || 0));
    const exName = ACTIVE_WORKOUT.rounds[ri].moves[mi].exercise;
    for (let r = ri; r < ACTIVE_WORKOUT.rounds.length; r++) {
      ACTIVE_WORKOUT.rounds[r].moves.forEach((mv) => { if (mv.exercise === exName && !mv.isDrop) mv.weight_lbs = w; });
    }
    renderActiveWorkout();
  };
  window._addDropSet = (ri, mi) => {
    if (!ACTIVE_WORKOUT) return;
    const orig = ACTIVE_WORKOUT.rounds[ri].moves[mi];
    const gk = inferMoveGearKey(orig.exercise, ACTIVE_WORKOUT.env);
    const wts = gk ? getOwnedGearWeights(gk) : [];
    const curW = Number(orig.weight_lbs || 0);
    const lighter = [...wts].reverse().find((w) => w < curW);
    ACTIVE_WORKOUT.rounds[ri].moves.splice(mi + 1, 0, {
      exercise: `${orig.exercise} (Drop Set)`,
      target: orig.target, actual: orig.target,
      weight_lbs: lighter != null ? lighter : Math.max(0, Math.round((curW * 0.7) / 5) * 5),
      category: orig.category, isDrop: true
    });
    renderActiveWorkout();
  };

  // Timed / Isometric Exercise Detection & Inline Hold Countdown Timer
  let HOLD_TIMER = null;
  let HOLD_KEY = null;
  let HOLD_LEFT = 0;

  function isTimedExercise(name) {
    const n = String(name || "").toLowerCase();
    if (n.includes("shoulder taps") || n.includes("pause squat")) return false;
    return /\([^)]*sec[^)]*\)|plank|dead hang|wall sit|hollow|l-sit|superman|side bridge|\bhold\b/.test(n);
  }

  function stopHoldTimer() {
    clearInterval(HOLD_TIMER);
    HOLD_TIMER = null;
  }

  window._toggleHoldTimer = (ri, mi) => {
    if (!ACTIVE_WORKOUT) return;
    const mv = ACTIVE_WORKOUT.rounds[ri]?.moves[mi];
    if (!mv) return;
    const key = `${ri}:${mi}`;
    // Pause if already running on this exercise
    if (HOLD_KEY === key && HOLD_TIMER) {
      stopHoldTimer();
      renderActiveWorkout();
      return;
    }
    stopHoldTimer();
    stopRestTimer();
    if (HOLD_KEY !== key || HOLD_LEFT <= 0) {
      HOLD_LEFT = Math.max(5, Number(mv.actual || 30));
    }
    HOLD_KEY = key;
    playTone(720, 90, 1);
    renderActiveWorkout();

    HOLD_TIMER = setInterval(() => {
      HOLD_LEFT -= 1;
      const disp = document.getElementById(`holdDisp-${ri}-${mi}`);
      if (disp) disp.textContent = fmtClock(Math.max(0, HOLD_LEFT));
      if (HOLD_LEFT <= 3 && HOLD_LEFT > 0) playTone(620, 60, 1);
      if (HOLD_LEFT <= 0) {
        stopHoldTimer();
        HOLD_KEY = null;
        HOLD_LEFT = 0;
        playTone(1046, 160, 2);
        try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch {}
        showToast(`${mv.exercise} complete!`);
        window._toggleMoveDone(ri, mi, true);
      }
    }, 1000);
  };

  window._resetHoldTimer = (ri, mi) => {
    if (!ACTIVE_WORKOUT) return;
    const mv = ACTIVE_WORKOUT.rounds[ri]?.moves[mi];
    if (!mv) return;
    if (HOLD_KEY === `${ri}:${mi}`) {
      stopHoldTimer();
      HOLD_LEFT = Math.max(5, Number(mv.actual || 30));
    }
    renderActiveWorkout();
  };

  window._setRestMode = (mode) => {
    if (!ACTIVE_WORKOUT) return;
    ACTIVE_WORKOUT.restMode = mode;
    try { localStorage.setItem("hc_rest_mode", mode); } catch {}
    if (mode === "off") stopRestTimer();
    renderActiveWorkout();
  };

  window._toggleMoveDone = (ri, mi, forceDone = null) => {
    if (!ACTIVE_WORKOUT) return;
    const round = ACTIVE_WORKOUT.rounds[ri];
    const mv = round?.moves[mi];
    if (!mv) return;
    const nextDone = forceDone !== null ? Boolean(forceDone) : !mv.done;
    mv.done = nextDone;

    if (HOLD_KEY === `${ri}:${mi}` && nextDone) {
      stopHoldTimer();
      HOLD_KEY = null;
      HOLD_LEFT = 0;
    }

    if (nextDone) {
      playTone(880, 90, 1);
      const allMovesDone = round.moves.every((x) => x.done);
      if (allMovesDone) {
        round.done = true;
        const nextRoundIdx = ACTIVE_WORKOUT.rounds.findIndex((r) => !r.done);
        if (nextRoundIdx >= 0) ACTIVE_WORKOUT.viewIdx = nextRoundIdx;
      }
    } else {
      round.done = false;
    }
    renderActiveWorkout();
  };

  window._completeRound = (ri) => {
    if (!ACTIVE_WORKOUT) return;
    stopHoldTimer();
    HOLD_KEY = null;
    ACTIVE_WORKOUT.rounds[ri].done = true;
    ACTIVE_WORKOUT.rounds[ri].moves.forEach((m) => { m.done = true; });
    const nextIdx = ACTIVE_WORKOUT.rounds.findIndex((r) => !r.done);
    if (nextIdx >= 0) ACTIVE_WORKOUT.viewIdx = nextIdx;
    playTone(880, 110, 1);
    renderActiveWorkout();
  };

  function startRestTimer(sec, label = "Rest") {
    stopRestTimer();
    REST_LEFT = Math.max(5, Number(sec || 60));
    if (ACTIVE_WORKOUT && Number(sec) >= 15) ACTIVE_WORKOUT.restSec = Number(sec);
    $("restBar").classList.add("open");
    if ($("restLabel")) $("restLabel").textContent = label || "Rest";
    $("restDisplay").textContent = fmtClock(REST_LEFT);
    REST_TIMER = setInterval(() => {
      REST_LEFT -= 1;
      $("restDisplay").textContent = fmtClock(Math.max(0, REST_LEFT));
      if (REST_LEFT <= 0) {
        stopRestTimer();
        playTone(1046, 150, 2);
        try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch {}
        showToast("Rest complete — go when ready!");
      }
    }, 1000);
  }
  window._startRestTimer = startRestTimer;
  function stopRestTimer() {
    clearInterval(REST_TIMER);
    REST_TIMER = null;
    $("restBar")?.classList.remove("open");
  }

  // Mid-Workout 1-Tap Swap
  window._openSwapModal = (ri, mi) => {
    if (!ACTIVE_WORKOUT) return;
    const curMove = ACTIVE_WORKOUT.rounds[ri].moves[mi];
    const exObj = findExerciseByName(curMove.exercise);
    const targetCat = exObj ? exObj.category : "Push";
    const owned = new Set(STATE.settings.equipment || []);
    const candidates = (STATE.exercise_library || []).filter((e) => {
      if (e.name.toLowerCase() === curMove.exercise.toLowerCase()) return false;
      const g = (e.gear || "zero").toLowerCase();
      if (g !== "zero" && g !== "bar_bands" && !owned.has(g)) return false;
      if (g === "bar" && !owned.has("pullup_bar")) return false;
      if (g === "bands" && !owned.has("bands")) return false;
      return e.category === targetCat;
    }).slice(0, 8);
    $("swapModalTitle").textContent = `Swap: ${curMove.exercise}`;
    $("swapOptionsList").innerHTML = candidates.map((e) => `
      <button type="button" class="swap-opt-btn" onclick="window._applyExerciseSwap(${ri},${mi},'${esc(e.name)}')">
        <div>
          <strong style="font-size:0.92rem;">${esc(e.name)}</strong>
          <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${esc(e.muscles)}</div>
        </div>
        <span class="badge">${esc(e.gear === "zero" ? "ZERO GEAR" : e.gear.toUpperCase())}</span>
      </button>`).join("");
    openModal("swapModal");
  };

  window._applyExerciseSwap = (ri, mi, newName) => {
    if (!ACTIVE_WORKOUT) return;
    const oldName = ACTIVE_WORKOUT.rounds[ri].moves[mi].exercise;
    for (let r = ri; r < ACTIVE_WORKOUT.rounds.length; r++) {
      ACTIVE_WORKOUT.rounds[r].moves.forEach((mv) => { if (mv.exercise === oldName) mv.exercise = newName; });
    }
    closeModal("swapModal");
    renderActiveWorkout();
    showToast(`Swapped to ${newName}`);
  };

  window._advanceTrainingWeek = async (bumpCycle = false) => {
    const curWeek = getCycleWeek();
    const curCycle = getCycleNumber();
    const s = STATE.settings || {};
    let patch;
    let msg;
    if (bumpCycle || curWeek >= 4) {
      const nextCycle = curCycle + 1;
      patch = {
        cycle_week: 1,
        cycle_number: nextCycle,
        pr_pushups: Number(s.pr_pushups || 35) + 2,
        pr_pullups: Number(s.pr_pullups || 8) + 1,
        pr_squats: Number(s.pr_squats || 16) + 2,
        pr_plank: Number(s.pr_plank || 90) + 5
      };
      try { localStorage.setItem("dp_cycle_number", String(nextCycle)); } catch {}
      msg = `Cycle ${nextCycle} started — baselines bumped & targets upgraded!`;
    } else {
      const nextWeek = curWeek + 1;
      patch = { cycle_week: nextWeek };
      msg = `Advanced to ${WAVE_META[nextWeek].label}!`;
    }
    const res = await api("/api/settings", "POST", patch);
    STATE = res.state;
    if (!STATE.settings.cycle_number && patch.cycle_number) STATE.settings.cycle_number = patch.cycle_number;
    const box = document.getElementById("debriefCycleBox");
    if (box) {
      box.innerHTML = `<strong style="color:var(--green);">✓ ${esc(msg)}</strong>`;
    }
    renderAll();
    showToast(msg);
  };

  function showVerdict(summary, perf = null) {
    if (!summary) return;
    const imp = describeSessionImpact(summary);
    const s = STATE.stats || {};
    const curWeek = getCycleWeek();
    const curCycle = getCycleNumber();
    const weekHit = Number(s.weekly_sessions_count || 0) >= Number(s.weekly_goal || 4);
    const cycleHtml = weekHit ? (curWeek >= 4
      ? `<div class="card-soft stack" id="debriefCycleBox" style="gap:8px;border-color:rgba(34,197,94,0.55);background:rgba(34,197,94,0.09);">
          <strong style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--green);">Cycle ${curCycle} Complete!</strong>
          <div style="font-size:0.85rem;color:var(--ink);">You finished your 4-week block. Ready to bump your baselines (+2 Push / +1 Pull / +2 Squats / +5s Plank) and launch Cycle ${curCycle + 1}?</div>
          <button class="btn btn-green btn-sm" type="button" onclick="window._advanceTrainingWeek(true)">Start Cycle ${curCycle + 1} · Week 1 →</button>
        </div>`
      : `<div class="card-soft stack" id="debriefCycleBox" style="gap:8px;border-color:rgba(34,197,94,0.55);background:rgba(34,197,94,0.09);">
          <strong style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--green);">Week ${curWeek} Goal Complete!</strong>
          <div style="font-size:0.85rem;color:var(--ink);">Ready to step up to <strong>${esc(WAVE_META[curWeek + 1].label)}</strong> for next week?</div>
          <button class="btn btn-green btn-sm" type="button" onclick="window._advanceTrainingWeek(false)">Advance to Week ${curWeek + 1} →</button>
        </div>`)
      : "";
    const warnHtml = s.push_pull_status === "push_heavy"
      ? `<div class="guardrail-banner alert"><span><strong>Overwork Heads-Up:</strong> Push sets are ${s.push_pull_ratio}× Pull over the last 7 days — make your next upper session Pull / Back focused.</span></div>`
      : "";
    let perfHtml = "";
    if (perf && perf.bumps && perf.bumps.length) {
      const list = perf.bumps.map((b) => `<li><strong>${esc(b.label)}</strong> (+${b.avgDelta} ${b.unit}/set over target) → bump baseline <strong>${b.curVal} → ${b.nextVal} ${b.unit}</strong></li>`).join("");
      perfHtml = `
        <div class="card-soft stack" id="debriefProgressBox" style="gap:8px;border-color:var(--crimson-border);background:var(--crimson-soft);">
          <strong style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--crimson-bright);">Baseline Progress Detected</strong>
          <ul style="margin:0;padding-left:18px;font-size:0.86rem;color:var(--ink);line-height:1.5;">${list}</ul>
          <button class="btn btn-green btn-sm" type="button" onclick="window._applyPerformanceBumps()">Level Up Baselines →</button>
        </div>`;
    } else if (perf && perf.lowered && perf.lowered.length) {
      const notes = perf.lowered.map((l) => `${esc(l.label)} (${l.avgDelta} ${l.unit}/set)`).join(", ");
      perfHtml = `
        <div class="card-soft" style="font-size:0.84rem;color:var(--ink-secondary);line-height:1.5;">
          <strong style="color:var(--ink);">Auto-Effort Logged (${esc(perf.statusLabel)}):</strong> Adjusted targets detected on ${notes} — keeping your baseline steady so you build cleanly without overreaching.
        </div>`;
    }
    $("debriefTitle").textContent = summary.template_name || "Workout Complete";
    $("debriefBody").innerHTML = `
      <div class="debrief-hero">
        <span class="eyebrow" style="color:var(--green);">SESSION LOGGED${perf ? ` · ${esc(perf.statusLabel.toUpperCase())}` : ""}</span>
        <div class="debrief-stat-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">
          <div class="debrief-stat"><div class="debrief-stat-lbl">Total Volume</div><div class="debrief-stat-val">${summary.total_reps}</div></div>
          <div class="debrief-stat"><div class="debrief-stat-lbl">Push / Pull</div><div class="debrief-stat-val">${summary.pushups || 0} / ${summary.pullups || 0}</div></div>
          <div class="debrief-stat"><div class="debrief-stat-lbl">Week Goal</div><div class="debrief-stat-val">${s.weekly_sessions_count || 0}/${s.weekly_goal || 4}</div></div>
        </div>
      </div>
      ${cycleHtml}
      ${perfHtml}
      <div class="card-soft stack" style="gap:6px;">
        <strong style="font-size:0.84rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--crimson-bright);">What This Workout Did For You</strong>
        <div style="font-size:0.9rem;color:var(--ink);"><strong>Muscles Worked:</strong> ${esc(imp.muscles)}</div>
        <div style="font-size:0.86rem;color:var(--ink-secondary);"><strong>Effect:</strong> ${esc(imp.benefit)}</div>
      </div>
      ${warnHtml}
      <div class="row-between">
        <button class="btn btn-sm" type="button" onclick="closeModal('debriefModal'); switchTab('train','plan');">Update Benchmarks</button>
        <button class="btn btn-green" type="button" onclick="closeModal('debriefModal')">Done</button>
      </div>`;
    openModal("debriefModal");
  }

  // ==================== TEXT DIRECTIONS & SKILL LADDERS (NO CARTOONS!) ====================
  function renderDirectionsAndLadders() {
    const ladGrid = $("laddersGrid");
    if (ladGrid) {
      const meta = STATE.ladders_meta || {};
      const cur = STATE.settings?.ladders || {};
      ladGrid.innerHTML = Object.entries(meta).map(([key, info]) => {
        const activeIdx = Number(cur[key] || 0);
        return `
          <div class="card-soft stack" style="gap:8px;">
            <strong style="font-size:0.98rem;">${esc(info.title)}</strong>
            ${(info.levels || []).map((lv, idx) => `
              <button type="button" class="swap-opt-btn ${idx === activeIdx ? "active" : ""}" style="${idx === activeIdx ? "border-color:var(--crimson-bright);background:var(--crimson-soft);" : ""}" onclick="window._setLadder('${esc(key)}',${idx})">
                <div>
                  <strong style="font-size:0.86rem;">Lv ${idx + 1}: ${esc(lv.name)}</strong>
                  <div style="font-size:0.75rem;color:var(--muted);margin-top:2px;">Unlock next: ${esc(lv.unlock)}</div>
                </div>
                ${idx === activeIdx ? '<span class="badge red">CURRENT</span>' : idx < activeIdx ? '<span class="badge green">✓</span>' : ""}
              </button>`).join("")}
          </div>`;
      }).join("");
    }

    const exGrid = $("exerciseLibraryGrid");
    if (!exGrid) return;
    const q = EX_SEARCH.trim().toLowerCase();
    const list = (STATE.exercise_library || []).filter((e) => {
      if (ACTIVE_EX_CAT !== "all" && e.category !== ACTIVE_EX_CAT) return false;
      if (q && !`${e.name} ${e.muscles} ${e.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    exGrid.innerHTML = list.map((e) => `
      <div class="demo-card" onclick="window._openDemo('${esc(e.id)}')">
        <div>
          <div class="workout-meta"><span class="meta-accent">${esc(e.category)}</span><span>·</span><span>${esc(e.gear === "zero" ? "ZERO GEAR" : e.gear.toUpperCase())}</span></div>
          <h3 class="workout-card-title" style="margin-top:5px;">${esc(e.name)}</h3>
          <div style="font-size:0.82rem;color:var(--muted);margin-top:3px;">${esc(e.muscles)}</div>
          ${e.key_cue ? `<div class="demo-card-cue">${esc(e.key_cue)}</div>` : ""}
        </div>
        <div class="row-between" style="padding-top:10px;border-top:1px solid var(--hairline);">
          <span style="font-size:0.76rem;color:var(--muted);">Tempo: ${esc(e.tempo || "Controlled")}</span>
          <span style="font-family:var(--mono);font-size:0.74rem;color:var(--crimson-bright);font-weight:700;">Directions →</span>
        </div>
      </div>`).join("");
  }

  window._setLadder = async (key, idx) => {
    const next = { ...(STATE.settings?.ladders || {}), [key]: idx };
    const res = await api("/api/settings", "POST", { ladders: next });
    STATE = res.state;
    renderDirectionsAndLadders();
    showToast("Skill ladder updated!");
  };

  window._openDemo = (exId) => {
    const ex = (STATE.exercise_library || []).find((e) => e.id === exId);
    if (!ex) return;
    $("demoModalCat").textContent = `${ex.category.toUpperCase()} · ${ex.gear === "zero" ? "ZERO GEAR" : ex.gear.toUpperCase()}`;
    $("demoModalTitle").textContent = ex.name;
    $("demoModalBody").innerHTML = `
      ${ex.key_cue ? `<div class="demo-key-cue">${esc(ex.key_cue)}</div>` : ""}
      <div style="font-size:0.86rem;color:var(--ink-secondary);"><strong>Muscles Worked:</strong> ${esc(ex.muscles)} · <strong>Tempo:</strong> ${esc(ex.tempo || "Controlled")}</div>
      <div>
        <div class="eyebrow" style="margin-bottom:6px;">Step-by-Step Directions</div>
        <ol class="demo-step-list">${(ex.steps || []).map((st) => `<li>${esc(st)}</li>`).join("")}</ol>
      </div>
      ${ex.avoid ? `<div class="demo-avoid-box"><strong>Avoid:</strong> ${esc(ex.avoid)}</div>` : ""}
      <div class="grid-2" style="gap:10px;">
        <div class="card-soft"><div class="eyebrow">Easier Option</div><div style="font-size:0.88rem;font-weight:600;margin-top:3px;">${esc(ex.easier || "Reduce reps")}</div></div>
        <div class="card-soft"><div class="eyebrow">Harder Progression</div><div style="font-size:0.88rem;font-weight:600;margin-top:3px;">${esc(ex.harder || "Slow tempo / vest")}</div></div>
      </div>`;
    openModal("demoModal");
  };
  window._openDemoByName = (name) => {
    const ex = findExerciseByName(name);
    if (ex) window._openDemo(ex.id);
    else showToast(getCueForMove(name));
  };

  // ==================== RUN / WALK ENGINE (GPS + VOICE CUES) ====================
  function initRunPhase(ph) {
    const rSec = Number(ph?.run_sec ?? 0);
    const wSec = Number(ph?.walk_sec ?? 0);
    if (rSec <= 0 && wSec > 0) {
      RUN_STATE.mode = "walk";
      RUN_STATE.secLeft = wSec;
    } else {
      RUN_STATE.mode = "run";
      RUN_STATE.secLeft = rSec > 0 ? rSec : 180;
    }
  }

  function selectRunPreset(pid, resetClock = true) {
    const p = (STATE.run_presets || []).find((x) => x.id === pid);
    if (!p) return;
    stopRunEngine();
    RUN_STATE.preset = p;
    if (resetClock) {
      RUN_STATE.phaseIdx = 0; RUN_STATE.phaseRound = 1; RUN_STATE.phaseStartMiles = 0;
      RUN_STATE.elapsedSec = 0; RUN_STATE.intervalsDone = 0; RUN_STATE.gpsMiles = 0;
      initRunPhase(p.phases?.[0]);
    }
    renderRunUI();
  }
  window._selectRunPreset = (pid) => selectRunPreset(pid, true);

  function startRunEngine() {
    if (!RUN_STATE.preset) return;
    RUN_STATE.running = true;
    playTone(880, 140, 2);
    speakCue(RUN_STATE.mode === "run" ? "Run" : "Walk");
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
          if (d < 0.25) RUN_STATE.gpsMiles += d;
        }
        RUN_STATE.lastPos = { lat: latitude, lon: longitude };
        renderRunClockOnly();
      }, () => {}, { enableHighAccuracy: true });
    }
    if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then((wl) => { RUN_STATE.wakeLock = wl; }).catch(() => {});
    RUN_STATE.timerId = setInterval(() => {
      RUN_STATE.elapsedSec += 1;
      RUN_STATE.secLeft -= 1;
      if (RUN_STATE.secLeft <= 0) stepRunInterval();
      renderRunClockOnly();
    }, 1000);
    renderRunUI();
  }

  function stopRunEngine() {
    RUN_STATE.running = false;
    clearInterval(RUN_STATE.timerId); RUN_STATE.timerId = null;
    if (RUN_STATE.gpsWatchId != null && navigator.geolocation) { navigator.geolocation.clearWatch(RUN_STATE.gpsWatchId); RUN_STATE.gpsWatchId = null; }
    if (RUN_STATE.wakeLock) { RUN_STATE.wakeLock.release().catch(() => {}); RUN_STATE.wakeLock = null; }
    renderRunUI();
  }

  function stepRunInterval() {
    const ph = RUN_STATE.preset?.phases?.[RUN_STATE.phaseIdx];
    if (!ph) return;
    const rSec = Number(ph.run_sec ?? 0);
    const wSec = Number(ph.walk_sec ?? 0);
    if (RUN_STATE.mode === "run" && wSec > 0) {
      RUN_STATE.mode = "walk";
      RUN_STATE.secLeft = wSec;
      playTone(520, 160, 2);
      speakCue("Walk");
    } else {
      RUN_STATE.intervalsDone += 1;
      RUN_STATE.phaseRound += 1;
      if (ph.mode === "rounds" && RUN_STATE.phaseRound > Number(ph.target_rounds || 1)) {
        advanceRunStage(true);
        return;
      }
      initRunPhase(ph);
      playTone(RUN_STATE.mode === "run" ? 880 : 520, 140, 2);
      speakCue(RUN_STATE.mode === "run" ? "Run" : "Walk");
    }
    renderRunUI();
  }

  function advanceRunStage(auto = false) {
    const phases = RUN_STATE.preset?.phases || [];
    if (RUN_STATE.phaseIdx + 1 < phases.length) {
      RUN_STATE.phaseIdx += 1; RUN_STATE.phaseRound = 1;
      initRunPhase(phases[RUN_STATE.phaseIdx]);
      playTone(980, 160, 2);
      speakCue(`Next stage: ${phases[RUN_STATE.phaseIdx].label}`);
    } else if (auto) {
      stopRunEngine();
      playTone(1046, 180, 3);
      speakCue("Session complete");
      showToast("Run / Walk plan complete!");
    }
    renderRunUI();
  }

  function renderRunClockOnly() {
    if ($("runClock")) $("runClock").textContent = fmtClock(RUN_STATE.secLeft);
    if ($("runElapsed")) $("runElapsed").textContent = fmtClock(RUN_STATE.elapsedSec);
    if ($("runGpsMiles")) $("runGpsMiles").textContent = `${RUN_STATE.gpsMiles.toFixed(2)} mi`;
    if ($("runIntervalsDone")) $("runIntervalsDone").textContent = String(RUN_STATE.intervalsDone);
  }

  function renderRunUI() {
    const p = RUN_STATE.preset;
    if (p) {
      $("runActiveTitle").textContent = p.name;
      $("runActiveSub").textContent = p.notes || "Audio cues play cleanly over music.";
      const ph = p.phases?.[RUN_STATE.phaseIdx];
      $("runStageLabel").textContent = ph ? `${ph.label} · Round ${RUN_STATE.phaseRound}` : "Ready";
      $("runActionBadge").textContent = RUN_STATE.running ? (RUN_STATE.mode === "run" ? "RUN / EFFORT" : "WALK / RECOVER") : "READY";
      $("runConsole").className = `run-console ${RUN_STATE.running ? (RUN_STATE.mode === "run" ? "state-run" : "state-walk") : ""}`;
      $("btnRunStartPause").textContent = RUN_STATE.running ? "Pause" : "Start Session";
      $("runPhasePreview").innerHTML = (p.phases || []).map((st, idx) => {
        const desc = Number(st.run_sec || 0) <= 0
          ? `Walk ${fmtMinSecHuman(st.walk_sec)}`
          : `Run ${fmtMinSecHuman(st.run_sec)} / Walk ${fmtMinSecHuman(st.walk_sec)}`;
        const countStr = st.mode === "miles" ? `${st.target_miles} mi` : (Number(st.target_rounds || 1) > 1 ? `${st.target_rounds} rds` : "1 stage");
        return `
        <div style="${idx === RUN_STATE.phaseIdx ? "color:var(--ink);font-weight:700;" : "color:var(--muted);"}">
          ${idx === RUN_STATE.phaseIdx ? "▶ " : ""}${esc(st.label)}: ${desc} (${countStr})
        </div>`;
      }).join("");
    }
    renderRunClockOnly();

    if ($("runPresetsList")) {
      $("runPresetsList").innerHTML = (STATE.run_presets || []).map((rp) => `
        <div class="swap-opt-btn ${RUN_STATE.preset?.id === rp.id ? "active" : ""}" style="${RUN_STATE.preset?.id === rp.id ? "border-color:var(--crimson-bright);" : ""}" onclick="window._selectRunPreset('${esc(rp.id)}')">
          <div>
            <strong style="font-size:0.9rem;">${esc(rp.name)}</strong>
            <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${esc(rp.notes || "")}</div>
          </div>
          <span class="btn btn-sm">Load</span>
        </div>`).join("");
    }

    if ($("runMileageGuardBanner")) {
      const s = STATE.stats || {};
      const wkMi = Number(s.week_miles || 0);
      const capMi = Number(s.safe_cap_miles || 4.0);
      const isCaution = s.mileage_guard === "caution";
      $("runMileageGuardBanner").className = `guardrail-banner ${isCaution ? "warn" : ""}`;
      $("runMileageGuardBanner").innerHTML = isCaution
        ? `<span><strong>Weekly Mileage Guard:</strong> ${wkMi} mi logged this week (above your +15% safe ramp of ${capMi} mi) — consider a Zero-Impact Brisk Walk to protect your lower back &amp; knees.</span>`
        : `<span><strong>Weekly Mileage Guard:</strong> ${wkMi} mi / ${capMi} mi safe ramp (+15% progression rule keeps knees, ankles, and your lower back healthy).</span>`;
    }

    if ($("runHistoryList")) {
      $("runHistorySub").textContent = `${STATE.stats?.total_miles || 0} lifetime miles · ${STATE.stats?.week_miles || 0} mi this week`;
      $("runHistoryList").innerHTML = (STATE.run_logs || []).length ? (STATE.run_logs || []).map((rl) => `
        <div class="row-between" style="padding:10px 12px;background:var(--bg);border:1px solid var(--hairline);border-radius:4px;">
          <div>
            <strong style="font-size:0.9rem;">${esc(rl.preset_name)}</strong>
            <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">${esc(rl.run_date)} · ${rl.miles} mi · ${fmtClock(rl.duration_sec)} (${fmtPace(rl.miles, rl.duration_sec)})</div>
          </div>
          <button class="btn btn-sm btn-ghost" type="button" onclick="window._deleteItem('run_logs','${esc(rl.id)}')">✕</button>
        </div>`).join("") : `<div style="font-size:0.85rem;color:var(--muted);">No runs or walks logged yet.</div>`;
    }
  }

  // ==================== PROGRESS & GEAR ====================
  function isLightPrehabExercise(name) {
    const n = String(name || "").toLowerCase();
    return /pull-?apart|face pull|scapular|cat-?cow|t-spine|world's greatest|arm circle|band dislocate|wrist|ankle|mobility|stretch|90\/90/.test(n);
  }

  function computeWeeklyHardSets() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffIso = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}`;
    const out = { push: 0, pull: 0, legs: 0, core: 0 };
    (STATE.sessions || []).forEach((sess) => {
      if (String(sess.session_date || "") < cutoffIso) return;
      (sess.rounds || []).forEach((r) => {
        (r.moves || []).forEach((m) => {
          if (isLightPrehabExercise(m.exercise)) return;
          const c = String(m.category || "").toLowerCase();
          if (out[c] !== undefined) out[c] += 1;
        });
      });
    });
    return out;
  }

  // ==================== DOWNLOAD / PRINT / SHARE 4-WEEK PLAN ====================
  function openExportPlanModal() {
    const track = getActiveTrack();
    const cycle = getCycleNumber();
    if ($("expPlanTitle")) {
      $("expPlanTitle").value = `${track?.name || "Death Proof · 4-Week Plan"} (Cycle ${cycle})`;
    }
    openModal("exportPlanModal");
  }
  window._openExportPlanModal = openExportPlanModal;

  function getSelectedExportFinishers() {
    return Array.from(document.querySelectorAll("#expFinishersWrap input[type='checkbox']:checked")).map((cb) => cb.value);
  }

  function buildExportPlanData() {
    const track = getActiveTrack();
    const s = STATE.settings || {};
    const curWeek = getCycleWeek();
    const cycle = getCycleNumber();
    const title = ($("expPlanTitle")?.value || "").trim() || `${track?.name || "Death Proof Plan"} (Cycle ${cycle})`;
    const scope = $("expPlanScope")?.value || "all";
    const weeks = scope === "current" ? [curWeek] : [1, 2, 3, 4];
    const finishers = getSelectedExportFinishers();
    const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const days = (track?.days || []).map((d, idx) => {
      const tpl = d.type === "workout" ? (STATE.templates || []).find((t) => t.id === d.ref) : null;
      const run = d.type === "run" ? (STATE.run_presets || []).find((r) => r.id === d.ref) : null;
      const rds = tpl ? (tpl.rounds || []) : [];
      const rdCount = rds.length;
      const uniqueMoves = [];
      const seen = new Set();
      rds.forEach((r) => {
        (r.moves || []).forEach((m) => {
          if (!seen.has(m.exercise)) {
            seen.add(m.exercise);
            const timed = isTimedExercise(m.exercise);
            const weekTargets = {};
            weeks.forEach((w) => {
              weekTargets[w] = scaleMoveTarget531(m.exercise, m.target, rdCount, w);
            });
            uniqueMoves.push({ exercise: m.exercise, category: m.category || "", timed, weekTargets });
          }
        });
      });
      let dayFinishers = [];
      if (tpl && finishers.length) {
        const fakeWk = { name: tpl.name, rounds: rds };
        dayFinishers = finishers.map((ftype) => {
          const rd = buildBonusFinisherRound(ftype, fakeWk);
          return {
            label: rd.label,
            note: rd.bonusNote,
            moves: (rd.moves || []).map((m) => ({
              exercise: m.exercise,
              target: m.target,
              timed: Boolean(m.timed)
            }))
          };
        });
      }
      return {
        dayName: dayNames[idx] || `Day ${idx + 1}`,
        type: d.type,
        title: tpl ? tpl.name : (run ? run.name : (d.label || "Rest & Recovery")),
        estMin: tpl ? Number(tpl.est_min || 35) : (run ? 30 : 0),
        roundsCount: rdCount,
        moves: uniqueMoves,
        finishers: dayFinishers,
        runNotes: run?.notes || ""
      };
    });
    return {
      title, scope, weeks, cycle, curWeek,
      benchmarks: {
        push: Number(s.pr_pushups || 35),
        pull: Number(s.pr_pullups || 8),
        squat: Number(s.pr_squats || 16),
        plank: Number(s.pr_plank || 90)
      },
      days
    };
  }

  function generatePrintablePlanHtml(data) {
    const weekHeadCols = data.weeks.map((w) => `<th>W${w}<br/><small>${Math.round(WAVE_META[w].pct * 100)}%</small></th>`).join("");
    const schedRows = data.days.map((d) => `
      <tr>
        <td><strong>${esc(d.dayName)}</strong></td>
        <td>${esc(d.title)}</td>
        <td>${d.type === "workout" ? `${d.roundsCount} rounds · ~${d.estMin}m` : (d.type === "run" ? "Cardio / Run-Walk" : "Rest & Mobility")}</td>
      </tr>`).join("");

    const workoutCards = data.days.filter((d) => d.type === "workout").map((d) => {
      const boxes = Array.from({ length: Math.min(10, Math.max(1, d.roundsCount)) }, (_, i) => `<span class="chk">☐ R${i + 1}</span>`).join(" ");
      const moveRows = d.moves.map((m) => {
        const cols = data.weeks.map((w) => `<td class="num">${m.weekTargets[w]}${m.timed ? "s" : ""}</td>`).join("");
        return `<tr><td><strong>${esc(m.exercise)}</strong></td>${cols}<td class="notes-col"></td></tr>`;
      }).join("");
      const fmtUnit = (m) => m.timed ? `${m.target} sec` : `${m.target} ${m.target === 1 ? "rep" : "reps"}`;
      const finHtml = d.finishers.length ? `
        <div class="fin-box">
          <div class="fin-title">Optional Bonus Finishers</div>
          ${d.finishers.map((f) => `
            <div class="fin-item">
              <div><strong>${esc(f.label)}</strong></div>
              ${f.note ? `<div class="fin-note">${esc(f.note)}</div>` : ""}
              <div class="fin-steps">
                ${f.moves.map((m) => `<span class="fin-step">☐ ${esc(m.exercise)}: <strong>${fmtUnit(m)}</strong></span>`).join("")}
              </div>
            </div>`).join("")}
        </div>` : "";
      return `
        <section class="wk-card">
          <div class="wk-head">
            <div>
              <span class="kicker">${esc(d.dayName.toUpperCase())}</span>
              <h2>${esc(d.title)}</h2>
            </div>
            <div class="wk-meta">${d.roundsCount} Rounds · ~${d.estMin} min</div>
          </div>
          <div class="round-checks">${boxes}</div>
          <table>
            <thead>
              <tr><th>Exercise</th>${weekHeadCols}<th>Actual / Notes</th></tr>
            </thead>
            <tbody>${moveRows}</tbody>
          </table>
          ${finHtml}
        </section>`;
    }).join("");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(data.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; color: #161b12; background: #ffffff; margin: 0; padding: 24px; max-width: 900px; margin-inline: auto; line-height: 1.45; }
  .top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 2.5px solid #2c3a21; padding-bottom: 12px; margin-bottom: 18px; flex-wrap: wrap; }
  h1 { margin: 0; font-size: 1.55rem; letter-spacing: 0.04em; text-transform: uppercase; }
  .sub { font-size: 0.84rem; color: #4b5240; margin-top: 3px; }
  .bench { display: flex; gap: 12px; flex-wrap: wrap; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.8rem; background: #f3efe4; border: 1px solid #c9bfa9; padding: 7px 11px; border-radius: 6px; }
  .print-btn { background: #3a4c2c; color: #fff; border: 0; padding: 9px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 0.85rem; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 0.86rem; }
  th, td { border: 1px solid #cfc9b9; padding: 7px 9px; text-align: left; }
  th { background: #ece7da; font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.04em; }
  td.num, th:not(:first-child):not(:last-child) { text-align: center; font-family: ui-monospace, Menlo, monospace; }
  td.notes-col { width: 22%; }
  .wk-card { border: 1.5px solid #9ea192; border-radius: 8px; padding: 14px 16px; margin-top: 16px; break-inside: avoid; page-break-inside: avoid; }
  .wk-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; }
  .kicker { font-family: ui-monospace, Menlo, monospace; font-size: 0.72rem; font-weight: 800; color: #3a4c2c; letter-spacing: 0.08em; }
  .wk-head h2 { margin: 2px 0 0; font-size: 1.12rem; }
  .wk-meta { font-family: ui-monospace, Menlo, monospace; font-size: 0.8rem; color: #4b5240; font-weight: 700; }
  .round-checks { display: flex; gap: 8px; flex-wrap: wrap; margin: 9px 0 4px; font-family: ui-monospace, Menlo, monospace; font-size: 0.78rem; color: #2c3a21; }
  .chk { background: #f6f3eb; border: 1px solid #c9bfa9; padding: 2px 7px; border-radius: 4px; }
  .fin-box { margin-top: 10px; padding: 9px 11px; background: #f6f3eb; border-left: 3px solid #3a4c2c; border-radius: 4px; font-size: 0.82rem; }
  .fin-title { font-weight: 800; text-transform: uppercase; font-size: 0.72rem; letter-spacing: 0.06em; color: #3a4c2c; margin-bottom: 4px; }
  .fin-item { margin-top: 8px; padding-top: 6px; border-top: 1px dashed #d3ccb8; }
  .fin-item:first-of-type { margin-top: 4px; padding-top: 0; border-top: 0; }
  .fin-note { font-size: 0.78rem; color: #3f4636; margin: 2px 0 6px; }
  .fin-steps { display: flex; flex-wrap: wrap; gap: 6px; }
  .fin-step { background: #ffffff; border: 1px solid #c9bfa9; border-radius: 4px; padding: 3px 8px; font-size: 0.78rem; }
  .howto-box { background: #f6f3eb; border: 1px solid #cfc9b9; border-radius: 6px; padding: 9px 12px; margin: 10px 0 14px; font-size: 0.8rem; color: #2c3424; }
  .howto-box ul { margin: 4px 0 0; padding-left: 18px; }
  @media print { .no-print { display: none !important; } body { padding: 8px; } }
</style>
</head>
<body>
  <div class="top">
    <div>
      <h1>${esc(data.title)}</h1>
      <div class="sub">Death Proof Calisthenics · Cycle ${data.cycle} · Science-Scaled Bodyweight Progression</div>
    </div>
    <button class="print-btn no-print" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="bench">
    <span><strong>Push Max:</strong> ${data.benchmarks.push}</span>
    <span><strong>Pull Max:</strong> ${data.benchmarks.pull}</span>
    <span><strong>Split Squat:</strong> ${data.benchmarks.squat}/leg</span>
    <span><strong>Plank:</strong> ${data.benchmarks.plank}s</span>
  </div>
  <div class="howto-box">
    <strong>How To Use This Sheet At The Gym:</strong>
    <ul>
      <li><strong>1 Round = all exercises in the day's table in order.</strong> Finish every exercise once, check off <code>☐ R1</code>, rest as needed, and repeat for the listed rounds.</li>
      <li><strong>Follow your Week column:</strong> W1 = Base (65%) · W2 = Build (75%) · W3 = Peak (85% — push extra clean reps on the final round) · W4 = Light Recovery (55%).</li>
      <li><strong>Optional Finishers</strong> are extra credit after your main rounds — follow the plain-English "How to do it" line on each one.</li>
    </ul>
  </div>
  <h3 style="margin:0 0 6px;font-size:0.9rem;text-transform:uppercase;letter-spacing:0.06em;">Weekly Schedule</h3>
  <table>
    <thead><tr><th>Day</th><th>Session</th><th>Format</th></tr></thead>
    <tbody>${schedRows}</tbody>
  </table>
  ${workoutCards}
</body>
</html>`;
  }

  function generatePlainTextPlan(data) {
    const lines = [
      data.title.toUpperCase(),
      `Baselines: Push ${data.benchmarks.push} | Pull ${data.benchmarks.pull} | Split Squat ${data.benchmarks.squat}/leg | Plank ${data.benchmarks.plank}s`,
      `Wave: W1 Base (65%) | W2 Build (75%) | W3 Peak (85%) | W4 Light (55%)`,
      ""
    ];
    data.days.forEach((d) => {
      if (d.type !== "workout") {
        lines.push(`${d.dayName.toUpperCase()}: ${d.title}`);
        return;
      }
      lines.push(`=== ${d.dayName.toUpperCase()}: ${d.title} (${d.roundsCount} rounds · ~${d.estMin}m) ===`);
      d.moves.forEach((m) => {
        const wStr = data.weeks.map((w) => `W${w}:${m.weekTargets[w]}${m.timed ? "s" : ""}`).join(" / ");
        lines.push(`  • ${m.exercise} — ${wStr}`);
      });
      if (d.finishers.length) {
        lines.push("  Optional Finishers:");
        d.finishers.forEach((f) => {
          lines.push(`    + ${f.label}`);
          if (f.note) lines.push(`      ${f.note}`);
          f.moves.forEach((m) => {
            lines.push(`      [ ] ${m.exercise}: ${m.target}${m.timed ? " sec" : (m.target === 1 ? " rep" : " reps")}`);
          });
        });
      }
      lines.push("");
    });
    return lines.join("\n");
  }

  function renderProgress() {
    const s = STATE.stats || {};
    if ($("statBestDensity")) $("statBestDensity").textContent = `${s.best_density || 0} /min`;
    if ($("statBestPullSession")) $("statBestPullSession").textContent = `${s.best_pullup_session || 0} reps`;
    if ($("statTotalPullSub")) $("statTotalPullSub").textContent = `${s.total_pullups || 0} lifetime pull-ups`;
    if ($("statStreak")) $("statStreak").textContent = `${s.total_pushups || 0}`;
    if ($("statTotalPushSub")) $("statTotalPushSub").textContent = `${s.week_pushups || 0} push-ups this week`;

    const latestChk = (STATE.checkins || [])[0];
    if ($("statLatestBody")) $("statLatestBody").textContent = latestChk ? `${latestChk.weight_lbs || "—"} lb` : "—";
    if ($("statBodyTrend")) $("statBodyTrend").textContent = latestChk ? `Max Push: ${latestChk.max_pushups || 0} · Max Pull: ${latestChk.max_pullups || 0}` : "Log PR & weight check-in below";

    // Weekly Hard Working Sets Grid (Science Sweet Spot: 10–20 sets/wk · excludes light prehab/mobility drills)
    const wsGrid = $("weeklySetsGrid");
    if (wsGrid) {
      const hard = computeWeeklyHardSets();
      const buckets = [
        { name: "Push Hard Sets (7d)", val: hard.push },
        { name: "Pull Hard Sets (7d)", val: hard.pull },
        { name: "Leg Hard Sets (7d)", val: hard.legs },
        { name: "Core Hard Sets (7d)", val: hard.core }
      ];
      wsGrid.innerHTML = buckets.map((b) => {
        const cls = b.val >= 22 ? "fatigued" : b.val >= 10 ? "fresh" : "moderate";
        const tag = b.val >= 22 ? "HIGH / OVERWORK" : b.val >= 10 ? "SWEET SPOT (10–20)" : b.val >= 4 ? "BUILDING" : "LOW";
        const pct = Math.min(100, Math.round((b.val / 20) * 100));
        return `
          <div class="rec-tile ${cls}">
            <div class="rec-tile-name">${esc(b.name)}</div>
            <div class="rec-tile-val">${b.val} <span style="font-size:0.65rem;color:var(--muted);">${tag}</span></div>
            <div class="rec-bar-track"><div class="rec-bar-fill" style="width:${pct}%;"></div></div>
          </div>`;
      }).join("");
    }

    const bal = $("balanceMeterBody");
    const balBadge = $("balanceStatusBadge");
    if (bal && balBadge) {
      const ps = s.week_push_sets || 0;
      const pl = s.week_pull_sets || 0;
      const tot = ps + pl;
      balBadge.textContent = s.push_pull_status === "push_heavy" ? `PUSH HEAVY (${s.push_pull_ratio}:1)` : s.push_pull_status === "balanced" ? `BALANCED (${s.push_pull_ratio}:1)` : "NO DATA";
      balBadge.className = `badge num ${s.push_pull_status === "push_heavy" ? "red" : s.push_pull_status === "balanced" ? "green" : ""}`;
      const pPct = tot ? Math.round((ps / tot) * 100) : 50;
      bal.innerHTML = `
        <div class="balance-bar"><div class="balance-push" style="width:${pPct}%;"></div><div class="balance-pull" style="width:${100 - pPct}%;"></div></div>
        <div class="row-between" style="font-size:0.8rem;color:var(--muted);margin-top:8px;">
          <span>Push Sets (7d): <strong>${ps}</strong></span>
          <span>Pull Sets (7d): <strong>${pl}</strong></span>
        </div>`;
    }

    if ($("checkinsList")) {
      $("checkinsList").innerHTML = (STATE.checkins || []).length ? (STATE.checkins || []).map((c) => `
        <div class="row-between" style="padding:10px 12px;background:var(--bg);border:1px solid var(--hairline);border-radius:4px;">
          <div>
            <strong>${esc(c.check_date)}</strong>
            <div style="font-size:0.8rem;color:var(--muted);">${c.weight_lbs ? `${c.weight_lbs} lb · ` : ""}${c.waist_in ? `${c.waist_in} in waist · ` : ""}Push: ${c.max_pushups || 0} · Pull: ${c.max_pullups || 0}</div>
          </div>
          <button class="btn btn-sm btn-ghost" type="button" onclick="window._deleteItem('checkins','${esc(c.id)}')">✕</button>
        </div>`).join("") : `<div style="font-size:0.85rem;color:var(--muted);">No check-ins logged yet.</div>`;
    }

    if ($("sessionsList")) {
      $("sessionsList").innerHTML = (STATE.sessions || []).length ? (STATE.sessions || []).map((se) => {
        const imp = describeSessionImpact(se);
        return `
          <div style="padding:11px 12px;background:var(--bg);border:1px solid var(--hairline);border-radius:4px;">
            <div class="row-between">
              <strong>${esc(se.template_name)}</strong>
              <div class="row" style="gap:6px;">
                <span class="badge num">${se.total_reps} reps · ${fmtClock(se.duration_sec)}</span>
                <button class="btn btn-sm btn-ghost" type="button" onclick="window._deleteItem('sessions','${esc(se.id)}')">✕</button>
              </div>
            </div>
            <div style="font-size:0.78rem;color:var(--muted);margin-top:4px;">${esc(se.session_date)} · ${esc(imp.muscles)}</div>
          </div>`;
      }).join("") : `<div style="font-size:0.85rem;color:var(--muted);">No completed sessions yet.</div>`;
    }

    if ($("dc30Grid")) {
      const dc = s.daily_challenge || {};
      const last30 = dc.last30 || [];
      if ($("dc30SummaryBadge")) {
        $("dc30SummaryBadge").textContent = `${dc.days_hit_30 || 0} / 30 DAYS · ${(dc.total_30 || 0).toLocaleString()} REPS`;
      }
      $("dc30Grid").innerHTML = last30.map((d) => `
        <div class="dc-day-cell ${d.hit ? "hit" : d.total > 0 ? "partial" : ""}" role="button" tabindex="0" style="cursor:pointer;" onclick="window._jumpToDcDay('${esc(d.date)}')" title="${d.date}: ${d.total} push-ups (${d.workout} workout + ${d.bonus} daily)${d.band_pulls ? ` · ${d.band_pulls} band pulls` : ""} — tap to log push-ups for this day">
          <div style="font-size:0.62rem;color:var(--muted);">${d.date.slice(5)}</div>
          <div class="num" style="font-size:0.78rem;font-weight:800;margin-top:2px;color:${d.hit ? "var(--green)" : "var(--ink)"};">${d.hit ? "✓" : d.total}</div>
        </div>`).join("");
    }

    if ($("heatmapGrid")) {
      $("heatmapGrid").innerHTML = (s.last14 || []).map((d) => `
        <div class="heat-cell ${d.total_reps >= 80 ? "hit" : d.total_reps > 0 ? "partial" : ""}" title="${d.date}: ${d.total_reps} reps">
          <div style="font-size:0.64rem;color:var(--muted);">${d.date.slice(5)}</div>
          <div class="num" style="font-size:0.82rem;font-weight:800;margin-top:3px;">${d.total_reps}</div>
        </div>`).join("");
    }
  }

  function renderSettings() {
    const s = STATE.settings || {};
    const eqGrid = $("settingsEquipmentGrid");
    if (eqGrid) {
      const owned = new Set(s.equipment || []);
      eqGrid.innerHTML = (STATE.equipment_meta || []).map((eq) => {
        const isOwned = owned.has(eq.id);
        const wts = eq.weight_key ? getOwnedGearWeights(eq.weight_key) : [];
        return `
          <div class="equip-toggle-card ${isOwned ? "owned" : ""}" style="flex-direction:column;gap:10px;">
            <label style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;width:100%;cursor:pointer;">
              <div>
                <strong style="font-size:0.94rem;">${esc(eq.name)}</strong>
                <div style="font-size:0.8rem;color:var(--muted);margin-top:2px;">${esc(eq.desc)}</div>
              </div>
              <input type="checkbox" ${isOwned ? "checked" : ""} onchange="window._toggleGear('${esc(eq.id)}', this.checked)" />
            </label>
            ${eq.weight_key && isOwned ? `
              <div class="row" style="gap:6px;flex-wrap:wrap;">
                ${wts.map((w) => `<span class="weight-chip active">${w} ${esc(eq.weight_unit)} <span class="chip-x" onclick="window._removeGearWeight('${esc(eq.weight_key)}',${w})">×</span></span>`).join("")}
                <button type="button" class="weight-chip" onclick="window._addGearWeight('${esc(eq.weight_key)}')">+ Add Weight</button>
              </div>` : ""}
          </div>`;
      }).join("");
    }
    if ($("setAthleteName")) $("setAthleteName").value = s.athlete_name || "Joshua";
    if ($("setWeeklyGoal")) $("setWeeklyGoal").value = String(s.weekly_goal || 4);
    if ($("setStrengthRest")) $("setStrengthRest").value = Number(s.strength_rest_sec || 90);
    if ($("setDensityRest")) $("setDensityRest").value = Number(s.density_rest_sec || 45);
    if ($("setShowWorkoutPlan")) $("setShowWorkoutPlan").checked = Boolean(s.show_workout_plan);
    if ($("setDaily100Enabled")) $("setDaily100Enabled").checked = s.daily_100_enabled !== false;
    if ($("setAutoRestTimer")) $("setAutoRestTimer").checked = Boolean(s.auto_rest_timer);
    if ($("setAudioCues")) $("setAudioCues").checked = s.audio_cues !== false;
    if ($("setVoiceCues")) $("setVoiceCues").checked = s.voice_cues !== false;
  }

  window._toggleGear = async (id, checked) => {
    const s = new Set(STATE.settings.equipment || []);
    if (checked) s.add(id); else s.delete(id);
    const res = await api("/api/settings", "POST", { equipment: Array.from(s) });
    STATE = res.state;
    renderAll();
    showToast("Equipment updated!");
  };
  window._addGearWeight = async (key) => {
    const raw = prompt("Enter weight in lbs (e.g. 25, 35, 50):");
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return;
    const gw = { ...(STATE.settings.gear_weights || {}) };
    gw[key] = Array.from(new Set([...(gw[key] || []), n])).sort((a, b) => a - b);
    const res = await api("/api/settings", "POST", { gear_weights: gw });
    STATE = res.state;
    renderSettings();
  };
  window._removeGearWeight = async (key, w) => {
    const gw = { ...(STATE.settings.gear_weights || {}) };
    gw[key] = (gw[key] || []).filter((x) => Number(x) !== Number(w));
    const res = await api("/api/settings", "POST", { gear_weights: gw });
    STATE = res.state;
    renderSettings();
  };
  window._deleteItem = async (kind, id) => {
    const res = await api(`/api/${kind}/${encodeURIComponent(id)}`, "DELETE");
    STATE = res.state;
    renderAll();
    showToast("Deleted.");
  };

  // ==================== CUSTOM WORKOUT BUILDER ====================
  function addTplRow(ex = "Standard Push-Up", reps = 10, category = "push") {
    const lib = STATE.exercise_library || [];
    const div = document.createElement("div");
    div.className = "row"; div.style.gap = "6px";
    const matched = lib.find((e) => e.name.toLowerCase() === String(ex || "").toLowerCase());
    const catMap = { Push: "push", Pull: "pull", Arms: "arms", Legs: "legs", Core: "core", "Full Body": "push" };
    const isCustom = !matched;
    div.innerHTML = `
      <select class="tpl-ex" style="flex:2;min-width:180px;padding:8px;border-radius:4px;border:1px solid var(--hairline-strong);background:var(--bg);color:var(--ink);">
        <option value="__custom__|${esc(category)}" ${isCustom ? "selected" : ""}>Custom Exercise...</option>
        ${lib.map((e) => `<option value="${esc(e.name)}|${catMap[e.category] || "push"}" ${matched?.id === e.id ? "selected" : ""}>${esc(e.name)} (${esc(e.category)})</option>`).join("")}
      </select>
      <input type="text" class="tpl-custom-name" value="${isCustom ? esc(ex) : ""}" placeholder="Exercise name" style="flex:1.4;min-width:120px;padding:8px;border-radius:4px;border:1px solid var(--hairline-strong);background:var(--bg);color:var(--ink);display:${isCustom ? "block" : "none"};" />
      <input type="number" class="tpl-reps" min="1" max="200" value="${Number(reps || 10)}" style="width:72px;padding:8px;border-radius:4px;border:1px solid var(--hairline-strong);background:var(--bg);color:var(--ink);" />
      <button class="btn btn-sm btn-red" type="button" onclick="this.parentElement.remove()">✕</button>`;
    const selEl = div.querySelector(".tpl-ex");
    const customInput = div.querySelector(".tpl-custom-name");
    selEl.addEventListener("change", () => { customInput.style.display = selEl.value.startsWith("__custom__|") ? "block" : "none"; });
    $("tplRowsWrap").appendChild(div);
  }

  window._editOrCloneTemplate = (tid, isClone = false) => {
    const t = (STATE.templates || []).find((x) => x.id === tid);
    if (!t) return;
    $("tplModalTitle").textContent = isClone ? `Clone: ${t.name}` : `Edit: ${t.name}`;
    $("tplEditId").value = isClone ? "" : t.id;
    $("tplName").value = isClone ? `${t.name} (Custom)` : t.name;
    $("tplCategory").value = t.category || "Full Body";
    $("tplStyle").value = t.gear || "zero";
    $("tplMode").value = t.mode || "density";
    $("tplRounds").value = t.rounds?.length || 4;
    $("tplEstMin").value = t.est_min || 15;
    $("tplRestSec").value = t.rest_sec || 45;
    $("tplNotes").value = t.notes || "";
    $("tplRowsWrap").innerHTML = "";
    (t.rounds?.[0]?.moves || []).forEach((m) => addTplRow(m.exercise, m.target, m.category));
    openModal("tplModal");
  };

  function addRunPhaseRow(label = "Stage 1", mode = "miles", target = 2, runMin = 3, runSec = 0, walkMin = 1, walkSec = 30) {
    const div = document.createElement("div");
    div.className = "card-soft stack"; div.style.gap = "6px";
    div.innerHTML = `
      <div class="row-between">
        <input type="text" class="rp-lbl" value="${esc(label)}" style="flex:1;padding:6px 8px;border-radius:4px;border:1px solid var(--border);background:var(--bg);color:var(--ink);" />
        <button class="btn btn-sm btn-red" type="button" onclick="this.closest('.card-soft').remove()">✕</button>
      </div>
      <div class="grid-3">
        <div class="field"><label>By</label><select class="rp-mode"><option value="miles" ${mode === "miles" ? "selected" : ""}>Miles</option><option value="rounds" ${mode === "rounds" ? "selected" : ""}>Rounds</option></select></div>
        <div class="field"><label>Miles / Rds</label><input type="number" step="0.25" min="0.25" class="rp-target" value="${target}" /></div>
        <div class="field"><label>Run / Walk (m:s)</label><div class="row" style="gap:4px;"><input type="text" class="rp-run" value="${runMin}:${String(runSec).padStart(2, "0")}" style="width:60px;padding:6px;" /><span>/</span><input type="text" class="rp-walk" value="${walkMin}:${String(walkSec).padStart(2, "0")}" style="width:60px;padding:6px;" /></div></div>
      </div>`;
    $("runPhasesWrap").appendChild(div);
  }

  function parseMinSec(str, fallback = 60) {
    const s = String(str || "").trim();
    if (!s) return fallback;
    if (s.includes(":")) { const [m, sec] = s.split(":").map(Number); return Math.max(5, (m || 0) * 60 + (sec || 0)); }
    const n = Number(s);
    return Number.isFinite(n) && n > 0 ? Math.round(n * 60) : fallback;
  }

  function renderAll() {
    renderToday();
    renderHoldTimerStrip();
    renderRecoveryStrip();
    renderDailyChallenge();
    renderPlanBuilder();
    renderWorkoutsLibrary();
    renderDirectionsAndLadders();
    renderRunUI();
    renderProgress();
    renderSettings();
  }

  // ==================== EVENTS ====================
  function bindEvents() {
    // Light / Dark Mode (in Settings)
    function applyTheme(theme) {
      const t = theme === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = t;
      try { localStorage.setItem("mr_theme", t); } catch {}
      $("btnThemeDark")?.classList.toggle("active", t === "dark");
      $("btnThemeLight")?.classList.toggle("active", t === "light");
      if ($("metaThemeColor")) $("metaThemeColor").setAttribute("content", t === "light" ? "#d3cab7" : "#0e120d");
    }
    applyTheme(document.documentElement.dataset.theme || "dark");
    $("btnThemeDark")?.addEventListener("click", () => applyTheme("dark"));
    $("btnThemeLight")?.addEventListener("click", () => applyTheme("light"));

    // 4 Clean Tabs + Settings Gear + Sub-Tabs
    document.querySelectorAll(".nav-btn, .dock-btn, .settings-gear-btn").forEach((b) => b.addEventListener("click", () => {
      switchTab(b.dataset.tab);
      window.scrollTo({ top: 0, behavior: "instant" });
    }));
    document.querySelectorAll(".sub-nav-btn").forEach((b) => b.addEventListener("click", () => {
      const [g, s] = String(b.dataset.sub || "").split(":");
      if (g && s) switchSubTab(g, s);
    }));

    // Plan tab toggle: Show / Hide Workout Plan on Workout Tab
    $("chkPlanShowOnWorkout")?.addEventListener("change", (e) => {
      window._setWorkoutMode(e.target.checked ? "plan" : "freestyle");
    });

    // 4-Week RIR Wave Switcher on Today
    document.querySelectorAll("[data-week]").forEach((b) => b.addEventListener("click", async () => {
      const w = Number(b.dataset.week || 1);
      const res = await api("/api/settings", "POST", { cycle_week: w });
      STATE = res.state;
      renderAll();
      showToast(`Switched to ${WAVE_META[w].label}`);
    }));
    $("cycleWeekSelect")?.addEventListener("change", async (e) => {
      const w = Number(e.target.value || 1);
      const res = await api("/api/settings", "POST", { cycle_week: w });
      STATE = res.state;
      renderAll();
      showToast(`Switched to ${WAVE_META[w].label}`);
    });

    // Track Switcher
    $("programTrackSelect")?.addEventListener("change", async (e) => {
      const res = await api("/api/settings", "POST", { active_program: e.target.value });
      STATE = res.state;
      renderAll();
    });

    // Recovery Expand & Sore Modal
    $("btnToggleRecovery")?.addEventListener("click", () => {
      const w = $("recoveryDetailWrap");
      const open = w.style.display !== "none";
      w.style.display = open ? "none" : "block";
      $("btnToggleRecovery").textContent = open ? "Body Map ▾" : "Hide Map ▴";
    });
    document.querySelectorAll("[data-sore]").forEach((b) => b.addEventListener("click", () => renderSoreSuggestions(b.dataset.sore)));
    document.querySelectorAll("[data-mod-tab]").forEach((b) => b.addEventListener("click", () => window._switchModifyTab(b.dataset.modTab)));

    // Plan Start Date controls
    $("planStartDate")?.addEventListener("change", renderPlanStartSummary);
    $("planStartDate")?.addEventListener("input", renderPlanStartSummary);
    $("btnStartToday")?.addEventListener("click", () => {
      if ($("planStartDate")) $("planStartDate").value = todayISO();
      renderPlanStartSummary();
    });
    $("btnStartTomorrow")?.addEventListener("click", () => {
      if ($("planStartDate")) $("planStartDate").value = addDaysIso(todayISO(), 1);
      renderPlanStartSummary();
    });
    $("btnApplyPlanStart")?.addEventListener("click", () => window._applyPlanStartToCurrent());

    // Baseline Benchmark Save & Off-Day Rules
    $("btnSavePRs")?.addEventListener("click", async () => {
      const res = await api("/api/settings", "POST", {
        pr_pushups: Math.max(1, Number($("prPushups").value || 35)),
        pr_pullups: Math.max(1, Number($("prPullups").value || 8)),
        pr_squats: Math.max(3, Number($("prSquats").value || 16)),
        pr_plank: Math.max(15, Number($("prPlank").value || 90)),
        use_531_scaling: $("chkUse531").checked
      });
      STATE = res.state;
      renderAll();
      showToast("Baseline benchmarks saved — working reps recalculated!");
    });
    $("chkUse531")?.addEventListener("change", async (e) => {
      const res = await api("/api/settings", "POST", { use_531_scaling: e.target.checked });
      STATE = res.state;
      renderAll();
    });
    document.querySelectorAll("[data-offday]").forEach((b) => b.addEventListener("click", async () => {
      const day = Number(b.dataset.offday);
      const set = new Set(Array.isArray(STATE.settings?.off_days) ? STATE.settings.off_days.map(Number) : [5, 6]);
      if (set.has(day)) set.delete(day); else set.add(day);
      const res = await api("/api/settings", "POST", { off_days: Array.from(set).sort((a, b) => a - b) });
      STATE = res.state;
      renderPlanBuilder();
    }));
    $("chkWinterNoRun")?.addEventListener("change", async (e) => {
      const res = await api("/api/settings", "POST", { winter_no_run: e.target.checked });
      STATE = res.state;
      renderAll();
      showToast(e.target.checked ? "Winter Mode ON — outdoor runs swapped to Indoor Low-Impact Cardio on Hybrid plans" : "Outdoor Run / Walk re-enabled");
    });
    $("btnAutoFillPlan")?.addEventListener("click", buildScienceFilled4WeekPlan);
    $("btnSaveCustomSchedule")?.addEventListener("click", async () => {
      const daysMeta = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
      const sched = [...document.querySelectorAll("[data-sched-day]")].map((sel, idx) => {
        const [type, ref] = String(sel.value || "recovery:").split(":");
        const label = type === "recovery" ? "Rest / Off Day"
          : type === "workout" ? ((STATE.templates || []).find((t) => t.id === ref)?.name || "Workout")
          : ((STATE.run_presets || []).find((r) => r.id === ref)?.name || "Run / Walk");
        return { day: idx, short: daysMeta[idx], label, type, ref: ref || "" };
      });
      const res = await api("/api/settings", "POST", { custom_schedule: sched, active_program: "custom_plan" });
      STATE = res.state;
      renderAll();
      showToast("Custom 4-Week Schedule saved!");
    });

    // Workouts & Directions Filters
    document.querySelectorAll("[data-gear]").forEach((b) => b.addEventListener("click", () => {
      ACTIVE_GEAR = b.dataset.gear;
      document.querySelectorAll("[data-gear]").forEach((x) => x.classList.toggle("active", x === b));
      renderWorkoutsLibrary();
    }));
    document.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
      ACTIVE_CAT = b.dataset.cat;
      document.querySelectorAll("[data-cat]").forEach((x) => x.classList.toggle("active", x === b));
      renderWorkoutsLibrary();
    }));
    $("exSearchInput")?.addEventListener("input", (e) => { EX_SEARCH = e.target.value || ""; renderDirectionsAndLadders(); });
    document.querySelectorAll("[data-ex-cat]").forEach((b) => b.addEventListener("click", () => {
      ACTIVE_EX_CAT = b.dataset.exCat;
      document.querySelectorAll("[data-ex-cat]").forEach((x) => x.classList.toggle("active", x === b));
      renderDirectionsAndLadders();
    }));

    // Active Workout Finish / Cancel / Primer / Spacebar Hotkey
    async function finishActiveSession() {
      if (!ACTIVE_WORKOUT) return;
      const done = ACTIVE_WORKOUT.rounds.filter((r) => r.done || (r.moves || []).some((m) => m.done));
      if (!done.length) { showToast("Check off at least 1 exercise or tap Mark All Done!"); return; }
      const estSec = Math.max(60, Math.round(Number(ACTIVE_WORKOUT.estMin || 35) * 60 * (done.length / Math.max(1, ACTIVE_WORKOUT.rounds.length))));
      clearInterval(ACTIVE_WORKOUT.clockTimer);
      stopHoldTimer();
      HOLD_KEY = null;
      stopRestTimer();
      const payloadRounds = ACTIVE_WORKOUT.rounds.map((r) => ({
        ...r,
        done: Boolean(r.done || (r.moves || []).some((m) => m.done)),
        moves: r.done ? r.moves : (r.moves || []).filter((m) => m.done)
      }));
      const perf = analyzeSessionPerformance(ACTIVE_WORKOUT.rounds);
      LAST_SESSION_PERF = perf;
      const res = await api("/api/sessions", "POST", {
        template_id: ACTIVE_WORKOUT.id, template_name: ACTIVE_WORKOUT.name,
        env: ACTIVE_WORKOUT.env, session_date: ACTIVE_WORKOUT.sessionDate || todayISO(),
        duration_sec: estSec, vest_lbs: 0,
        rpe: perf.rpe, rounds: payloadRounds
      });
      STATE = res.state;
      ACTIVE_WORKOUT = null;
      renderAll();
      playTone(1046, 170, 3);
      showVerdict(res.summary, perf);
    }
    window._finishActiveSession = finishActiveSession;
    $("btnMarkAllDone")?.addEventListener("click", () => window._markAllWorkoutDone());
    $("btnFinishWorkout")?.addEventListener("click", finishActiveSession);
    $("btnCancelWorkout")?.addEventListener("click", () => {
      if (confirm("Exit workout without saving?")) {
        clearInterval(ACTIVE_WORKOUT?.clockTimer);
        ACTIVE_WORKOUT = null;
        stopHoldTimer();
        HOLD_KEY = null;
        stopRestTimer();
        renderToday();
      }
    });
    $("btnTogglePrimer")?.addEventListener("click", () => {
      if (!ACTIVE_WORKOUT) return;
      ACTIVE_WORKOUT.primerOpen = !ACTIVE_WORKOUT.primerOpen;
      renderActiveWorkout();
    });
    document.addEventListener("keydown", (e) => {
      if (!ACTIVE_WORKOUT || document.querySelector(".modal-backdrop.open")) return;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(document.activeElement?.tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        const cur = ACTIVE_WORKOUT.rounds[ACTIVE_WORKOUT.viewIdx];
        if (ACTIVE_WORKOUT.rounds.every((r) => r.done)) finishActiveSession();
        else if (cur && !cur.done) window._completeRound(ACTIVE_WORKOUT.viewIdx);
      }
    });

    // Optional Rest Bar Controls
    document.querySelectorAll("[data-rest-set]").forEach((b) => b.addEventListener("click", () => startRestTimer(Number(b.dataset.restSet), $("restLabel")?.textContent || "Rest")));
    $("btnRestSub15")?.addEventListener("click", () => { REST_LEFT = Math.max(5, REST_LEFT - 15); $("restDisplay").textContent = fmtClock(REST_LEFT); });
    $("btnRestAdd15")?.addEventListener("click", () => { REST_LEFT += 15; $("restDisplay").textContent = fmtClock(REST_LEFT); });
    $("btnRestStop")?.addEventListener("click", stopRestTimer);

    // Custom Workout Modal
    $("btnNewTemplate")?.addEventListener("click", () => {
      $("tplForm").reset(); $("tplEditId").value = "";
      $("tplModalTitle").textContent = "Build Custom Workout";
      $("tplRowsWrap").innerHTML = "";
      addTplRow("Wide-Grip Pull-Ups", 3, "pull");
      addTplRow("Standard Push-Up", 12, "push");
      addTplRow("Deep Air Squat", 15, "legs");
      openModal("tplModal");
    });
    $("btnAddTplRow")?.addEventListener("click", () => addTplRow("Standard Push-Up", 10, "push"));
    $("tplForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const moves = [...$("tplRowsWrap").children].map((row) => {
        const [val, cat] = String(row.querySelector(".tpl-ex").value || "").split("|");
        const ex = val === "__custom__" ? row.querySelector(".tpl-custom-name").value.trim() : val;
        return { exercise: ex, target: Math.max(1, Number(row.querySelector(".tpl-reps").value || 10)), category: cat || "push" };
      }).filter((m) => m.exercise);
      if (!moves.length) return;
      const rCount = Math.max(1, Number($("tplRounds").value || 5));
      const rounds = Array.from({ length: rCount }, (_, i) => ({ round_num: i + 1, label: `Round ${i + 1}`, moves }));
      const res = await api("/api/templates", "POST", {
        id: $("tplEditId").value || undefined,
        name: $("tplName").value.trim(), category: $("tplCategory").value,
        gear: $("tplStyle").value, mode: $("tplMode").value,
        est_min: Number($("tplEstMin").value || 15), rest_sec: Number($("tplRestSec").value || 45),
        notes: $("tplNotes").value.trim(), rounds
      });
      STATE = res.state;
      closeModal("tplModal");
      renderAll();
      showToast("Custom workout saved!");
    });

    // Check-In Modal
    $("btnOpenCheckin")?.addEventListener("click", () => { $("checkinForm").reset(); openModal("checkinModal"); });
    $("checkinForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await api("/api/checkins", "POST", {
        weight_lbs: Number($("ckWeight").value || 0), waist_in: Number($("ckWaist").value || 0),
        max_pushups: Number($("ckMaxPush").value || 0), max_pullups: Number($("ckMaxPull").value || 0),
        notes: $("ckNotes").value.trim()
      });
      STATE = res.state;
      closeModal("checkinModal");
      renderAll();
      showToast("Check-In saved!");
    });

    // Run / Walk Controls
    $("btnRunStartPause")?.addEventListener("click", () => (RUN_STATE.running ? stopRunEngine() : startRunEngine()));
    $("btnRunNextStage")?.addEventListener("click", () => advanceRunStage(false));
    $("btnRunSkipInterval")?.addEventListener("click", stepRunInterval);
    $("btnRunFinishLog")?.addEventListener("click", () => {
      stopRunEngine();
      const name = RUN_STATE.preset?.name || "Run / Walk";
      $("lrName").value = name;
      const planMi = (RUN_STATE.preset?.phases || []).reduce((s, p) => s + Number(p.target_miles || 0), 0);
      $("lrMiles").value = RUN_STATE.gpsMiles > 0.05 ? RUN_STATE.gpsMiles.toFixed(2) : (planMi > 0 ? planMi.toFixed(2) : "2.00");
      $("lrMins").value = Math.max(1, Math.round(RUN_STATE.elapsedSec / 60) || 20);
      openModal("logRunModal");
    });
    $("btnManualLogRun")?.addEventListener("click", () => {
      $("lrName").value = RUN_STATE.preset?.name || "Run / Walk";
      $("lrMiles").value = "3.00"; $("lrMins").value = "30";
      openModal("logRunModal");
    });
    $("logRunForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await api("/api/run_logs", "POST", {
        preset_name: $("lrName").value.trim(), miles: Number($("lrMiles").value || 0),
        duration_sec: Math.round(Number($("lrMins").value || 0) * 60),
        ruck_lbs: 0, intervals_done: RUN_STATE.intervalsDone,
        used_gps: RUN_STATE.gpsMiles > 0.05, notes: $("lrNotes").value.trim()
      });
      STATE = res.state;
      closeModal("logRunModal");
      renderAll();
      showToast("Run / Walk logged!");
    });
    $("btnNewRunPreset")?.addEventListener("click", () => {
      $("runPresetForm").reset(); $("runPhasesWrap").innerHTML = "";
      addRunPhaseRow("Stage 1 (First 2 Miles)", "miles", 2, 3, 0, 1, 30);
      addRunPhaseRow("Stage 2 (Next 4 Miles)", "miles", 4, 5, 0, 3, 0);
      openModal("runPresetModal");
    });
    $("btnAddRunPhase")?.addEventListener("click", () => addRunPhaseRow(`Stage ${$("runPhasesWrap").children.length + 1}`, "miles", 2, 4, 0, 2, 0));
    $("runPresetForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phases = [...$("runPhasesWrap").children].map((b, i) => {
        const mode = b.querySelector(".rp-mode").value;
        const target = Number(b.querySelector(".rp-target").value || 1);
        return {
          label: b.querySelector(".rp-lbl").value.trim() || `Stage ${i + 1}`,
          mode, target_miles: mode === "miles" ? target : 0,
          target_rounds: mode === "rounds" ? Math.max(1, Math.round(target)) : 1,
          run_sec: parseMinSec(b.querySelector(".rp-run").value, 180),
          walk_sec: parseMinSec(b.querySelector(".rp-walk").value, 90)
        };
      });
      if (!phases.length) return;
      const res = await api("/api/run_presets", "POST", { name: $("rpName").value.trim(), notes: $("rpNotes").value.trim(), phases });
      STATE = res.state;
      closeModal("runPresetModal");
      renderAll();
      showToast("Run / Walk plan saved!");
    });

    // Settings & Backup
    $("settingsProfileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await api("/api/settings", "POST", {
        athlete_name: $("setAthleteName").value.trim() || "Joshua",
        weekly_goal: Math.max(1, Number($("setWeeklyGoal").value || 4)),
        strength_rest_sec: Math.max(30, Number($("setStrengthRest").value || 90)),
        density_rest_sec: Math.max(15, Number($("setDensityRest").value || 45)),
        daily_100_enabled: $("setDaily100Enabled") ? $("setDaily100Enabled").checked : true,
        show_workout_plan: $("setShowWorkoutPlan") ? $("setShowWorkoutPlan").checked : false,
        auto_rest_timer: $("setAutoRestTimer").checked,
        audio_cues: $("setAudioCues").checked,
        voice_cues: $("setVoiceCues").checked
      });
      STATE = res.state;
      renderAll();
      showToast("Settings saved!");
    });
    $("btnCheckPwaUpdate")?.addEventListener("click", async () => {
      showToast("Checking for latest update...");
      try {
        if ("serviceWorker" in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          for (const r of regs) {
            await r.update().catch(() => {});
          }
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
      a.href = url; a.download = `calisthenics-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); URL.revokeObjectURL(url);
      showToast("Backup exported!");
    });
    $("btnImportBackup")?.addEventListener("click", () => $("importBackupFile")?.click());
    $("importBackupFile")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const text = await f.text();
        const parsed = JSON.parse(text);
        const res = await api("/api/import", "POST", parsed);
        STATE = res.state || (await api("/api/state"));
        renderAll();
        showToast("Backup restored successfully!");
      } catch (err) {
        showToast(`Import failed: ${err.message || "Invalid JSON file"}`);
      } finally {
        e.target.value = "";
      }
    });

    // Download / Print / Share 4-Week Plan Modal
    $("btnOpenExportPlan")?.addEventListener("click", openExportPlanModal);
    $("btnPrintPlanSheet")?.addEventListener("click", () => {
      const data = buildExportPlanData();
      const html = generatePrintablePlanHtml(data);
      const win = window.open("", "_blank");
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
        setTimeout(() => { try { win.print(); } catch {} }, 250);
      } else {
        // Fallback for iPhone standalone PWA where window.open is blocked: download clean HTML sheet
        const blob = new Blob([html], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `death-proof-plan-c${data.cycle}.html`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("Plan sheet downloaded — open it in Files/Safari to print or share!");
      }
      closeModal("exportPlanModal");
    });
    $("btnDownloadPlanHtml")?.addEventListener("click", () => {
      const data = buildExportPlanData();
      const html = generatePrintablePlanHtml(data);
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `death-proof-plan-c${data.cycle}.html`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Shareable workout sheet (.html) downloaded!");
      closeModal("exportPlanModal");
    });
    $("btnCopyPlanText")?.addEventListener("click", async () => {
      const txt = generatePlainTextPlan(buildExportPlanData());
      try {
        await navigator.clipboard.writeText(txt);
        showToast("Plan copied — ready to paste into Messages or Notes!");
      } catch {
        const ta = document.createElement("textarea");
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast("Plan copied to clipboard!");
      }
      closeModal("exportPlanModal");
    });

    // Modals
    document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(b.dataset.close)));
    document.querySelectorAll(".modal-backdrop").forEach((bd) => bd.addEventListener("click", (e) => { if (e.target === bd) bd.classList.remove("open"); }));
  }

  bindEvents();
  loadState();
  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
