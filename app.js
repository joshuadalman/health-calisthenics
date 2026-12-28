(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[m]));

  let STATE = null;
  let SELECTED_DAY_IDX = null;
  let DC_LOG_DATE = null;
  const FS_DRAFT_KEY = "dp_freestyle_draft_v21";

  // Build Workout UI State
  let BW_UNIT = "reps"; // reps | sec | mi
  let BW_PREBUILT_CAT = "full";
  let BW_PREBUILT_SELECTED = "";
  let BW_OPEN_ADD_SET = null; // set index whose inline "+ Exercise" bar is open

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

  // ==================== PRE-BUILT WORKOUTS (EQUIPMENT-AWARE, SIMPLE & SCIENCE-BACKED) ====================
  const PREBUILT_WORKOUTS = [
    // ---------- BEGINNER (KNEE PUSH-UPS) ----------
    {
      id: "pb_beg_step_burpee",
      level: "beginner",
      category: "full",
      needs: [],
      name: "Step-Back Burpees (No Push-Up, No Jump)",
      desc: "Hands to floor, step one foot back at a time to plank, step back in, stand tall. Easy on knees and back while building heart health.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Step-Back Burpees", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_beg_full_basics",
      level: "beginner",
      category: "full",
      needs: [],
      name: "Everyday Strength Basics",
      desc: "Sit-to-stand leg strength (Air Squats), upper-body push (Knee Push-Ups), and spine bracing (Front Plank).",
      sets: Array.from({ length: 3 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 10 },
        { name: "Knee Push-Ups", category: "push", unit: "reps", amount: 8 },
        { name: "Front Plank", category: "core", unit: "sec", amount: 20 }
      ])
    },
    {
      id: "pb_beg_2mi_walk",
      level: "beginner",
      category: "full",
      needs: [],
      name: "2-Mile Brisk Walk",
      desc: "Consistent walking is one of the strongest predictors of living longer. Tap ▶ GPS on the row to track your 2 miles live.",
      sets: [[{ name: "Walk", category: "legs", unit: "mi", amount: 2 }]]
    },
    {
      id: "pb_beg_knee_push_bw",
      level: "beginner",
      category: "upper",
      needs: [],
      name: "Knee Push-Ups (3 × 10)",
      desc: "Simple floor push-ups from your knees. Keep your body straight from knees to head and press smoothly.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Knee Push-Ups", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_beg_wall_push",
      level: "beginner",
      category: "upper",
      needs: [],
      name: "Wall Push-Ups",
      desc: "Hands on a sturdy wall or kitchen counter, body straight, press smoothly. Best joint-friendly starting point.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Wall Push-Ups", category: "push", unit: "reps", amount: 12 }
      ])
    },
    {
      id: "pb_beg_knee_push_rows",
      level: "beginner",
      category: "upper",
      needs: ["bands"],
      name: "Knee Push-Ups & Band Rows",
      desc: "Pairs pushing with pulling (1:1 balance) to build upper-body strength while keeping shoulders healthy and posture upright.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Knee Push-Ups", category: "push", unit: "reps", amount: 10 },
        { name: "Band Rows", category: "pull", unit: "reps", amount: 12 }
      ])
    },
    {
      id: "pb_beg_band_arms",
      level: "beginner",
      category: "upper",
      needs: ["bands"],
      name: "Band Hammer Curls & Face Pulls",
      desc: "Light band hammer curls for arm and grip strength paired with band face pulls to protect shoulders and undo slouching.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Band Hammer Curls", category: "arms", unit: "reps", amount: 12 },
        { name: "Band Face Pulls", category: "pull", unit: "reps", amount: 12 }
      ])
    },
    {
      id: "pb_beg_air_squats",
      level: "beginner",
      category: "lower",
      needs: [],
      name: "Air Squats (Sit-to-Stand Strength)",
      desc: "Stand shoulder-width, sit hips back like sitting in a chair, stand tall. Builds leg strength for getting up easily for life.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_beg_squat_bridge",
      level: "beginner",
      category: "lower",
      needs: [],
      name: "Air Squats & Glute Bridges",
      desc: "Air squats for leg strength paired with floor glute bridges to strengthen hips and support a pain-free lower back.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 12 },
        { name: "Glute Bridges", category: "legs", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_beg_planks",
      level: "beginner",
      category: "core",
      needs: [],
      name: "Front & Side Planks (Back-Safe Core)",
      desc: "Physical-therapy gold standard for lower-back protection: front plank (knees or toes) plus a quick side plank on each side.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Front Plank", category: "core", unit: "sec", amount: 20 },
        { name: "Side Plank (Left)", category: "core", unit: "sec", amount: 15 },
        { name: "Side Plank (Right)", category: "core", unit: "sec", amount: 15 }
      ])
    },
    {
      id: "pb_beg_core_easy",
      level: "beginner",
      category: "core",
      needs: [],
      name: "Plank & Glute Bridge Core",
      desc: "Zero-crunch core and hip brace on the floor — strengthens abs and glutes without straining your neck or lower back.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Front Plank", category: "core", unit: "sec", amount: 20 },
        { name: "Glute Bridges", category: "legs", unit: "reps", amount: 15 }
      ])
    },

    // ---------- STANDARD (REGULAR PUSH-UPS) ----------
    {
      id: "pb_navy_seal_burpees",
      level: "standard",
      category: "full",
      needs: [],
      name: "Navy Seal Burpees (3-Push-Up)",
      desc: "Squat down, kick back, do 3 push-ups with a knee drive after push-up 1 & 2, stand up = 1 rep. Counts 3× push-ups toward your daily goal!",
      sets: Array.from({ length: 5 }, () => [
        { name: "Navy Seal Burpees", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_basic_burpees",
      level: "standard",
      category: "full",
      needs: [],
      name: "Basic Burpees (With Push-Up)",
      desc: "Squat down, kick back, 1 crisp push-up, bring feet back in, stand tall. Straightforward full-body conditioning.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Burpees", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_bw_squat_push",
      level: "standard",
      category: "full",
      needs: [],
      name: "Squat & Push-Up Basics (No Gear)",
      desc: "Zero-equipment strength circuit: air squats and push-ups back to back. Tap Duplicate to scale up to 10 sets.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 },
        { name: "Push-Ups", category: "push", unit: "reps", amount: 20 }
      ])
    },
    {
      id: "pb_prison_basics_3",
      level: "standard",
      category: "full",
      needs: ["pullup_bar", "bands"],
      name: "Basics Circuit (Squat · Push · Pull)",
      desc: "Covers all 3 foundational patterns — legs, push, and pull — in one simple circuit. Tap Duplicate to scale up to 10 sets.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 },
        { name: "Push-Ups", category: "push", unit: "reps", amount: 20 },
        { name: "Band Pull-Ups", category: "pull", unit: "reps", amount: 5 }
      ])
    },
    {
      id: "pb_run_then_basics",
      level: "standard",
      category: "full",
      needs: [],
      name: "2-Mile Run + Squat & Push-Ups",
      desc: "Heart health + strength in one session. Tap ▶ GPS on Set 1 to log your 2-mile run, then knock out your bodyweight sets right after.",
      sets: [
        [{ name: "Run", category: "legs", unit: "mi", amount: 2 }],
        ...Array.from({ length: 3 }, () => [
          { name: "Air Squats", category: "legs", unit: "reps", amount: 20 },
          { name: "Push-Ups", category: "push", unit: "reps", amount: 20 }
        ])
      ]
    },
    {
      id: "pb_pushup_pyramid",
      level: "standard",
      category: "upper",
      needs: [],
      name: "Push-Up Pyramid (10-15-20-15-10)",
      desc: "Classic bodyweight chest and triceps ladder. Climb to 20, work back down — adjust any set's reps to match how you feel.",
      sets: [
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 10 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 15 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 20 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 15 }],
        [{ name: "Push-Ups", category: "push", unit: "reps", amount: 10 }]
      ]
    },
    {
      id: "pb_band_arms_facepulls",
      level: "standard",
      category: "upper",
      needs: ["bands"],
      name: "Band Hammer Curls & Face Pulls",
      desc: "Band hammer curls for arms and grip, band face pulls for rear delts and shoulder health, plus band tricep pushdowns.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Band Hammer Curls", category: "arms", unit: "reps", amount: 15 },
        { name: "Band Face Pulls", category: "pull", unit: "reps", amount: 15 },
        { name: "Band Tricep Pushdowns", category: "arms", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_band_push_rows",
      level: "standard",
      category: "upper",
      needs: ["bands"],
      name: "Band Push-Ups & Band Rows",
      desc: "Balanced chest and upper-back superset using just resistance bands — no pull-up bar required.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Band Push-Ups", category: "push", unit: "reps", amount: 20 },
        { name: "Band Rows", category: "pull", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_prison_push_pull",
      level: "standard",
      category: "upper",
      needs: ["pullup_bar", "bands"],
      name: "Push & Pull Superset (Bar + Bands)",
      desc: "Pairs band push-ups with wide-arm band pull-ups to keep chest, back, and shoulders balanced and injury-resistant.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Band Push-Ups", category: "push", unit: "reps", amount: 20 },
        { name: "Wide-Arm Band Pull-Ups", category: "pull", unit: "reps", amount: 5 }
      ])
    },
    {
      id: "pb_back_chin_rows",
      level: "standard",
      category: "upper",
      needs: ["pullup_bar", "bands"],
      name: "Bar & Band Back Builder",
      desc: "Band chin-ups paired with band rows for upper back strength, posture, and pulling power.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Band Chin-Ups", category: "pull", unit: "reps", amount: 5 },
        { name: "Band Rows", category: "pull", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_squat_lunge_burner",
      level: "standard",
      category: "lower",
      needs: [],
      name: "Air Squats & Reverse Lunges",
      desc: "Controlled air squats paired with reverse lunges (stepping backward is gentler on knees than forward lunges).",
      sets: Array.from({ length: 5 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 },
        { name: "Reverse Lunges", category: "legs", unit: "reps", amount: 20 }
      ])
    },
    {
      id: "pb_100_air_squats",
      level: "standard",
      category: "lower",
      needs: [],
      name: "100 Air Squats (5 × 20)",
      desc: "Simple, high-value leg endurance and mobility flush. Five clean sets of 20 squats.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 }
      ])
    },
    {
      id: "pb_wallsit_squats",
      level: "standard",
      category: "lower",
      needs: [],
      name: "Wall Sit & Air Squats",
      desc: "Isometric leg endurance (hold thighs parallel against a wall) followed straight into crisp air squats.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Wall Sit", category: "legs", unit: "sec", amount: 45 },
        { name: "Air Squats", category: "legs", unit: "reps", amount: 20 }
      ])
    },
    {
      id: "pb_std_planks_bridges",
      level: "standard",
      category: "core",
      needs: [],
      name: "Front & Side Planks + Glute Bridges",
      desc: "Back-safe core stability (front plank, both side planks, and glute bridges) to armor your spine and hips for life.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Front Plank", category: "core", unit: "sec", amount: 45 },
        { name: "Side Plank (Left)", category: "core", unit: "sec", amount: 30 },
        { name: "Side Plank (Right)", category: "core", unit: "sec", amount: 30 },
        { name: "Glute Bridges", category: "legs", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_hang_plank",
      level: "standard",
      category: "core",
      needs: ["pullup_bar"],
      name: "Dead Hang & Front Plank",
      desc: "Hang from the bar with straight arms to open shoulders and build grip, then drop to forearms for a straight-body front plank.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Dead Hang", category: "pull", unit: "sec", amount: 30 },
        { name: "Front Plank", category: "core", unit: "sec", amount: 45 }
      ])
    },
    // ---------- EXTRA HOME CALISTHENICS EQUIPMENT WORKOUTS ----------
    {
      id: "pb_std_dips_knees",
      level: "standard",
      category: "upper",
      needs: ["dip_bars"],
      name: "Dip Bars: Dips & Knee Raises",
      desc: "On parallel dip bars, lower until elbows reach 90 degrees and press up. Follow with hanging knee raises by tucking knees to chest.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Parallel Bar Dips", category: "push", unit: "reps", amount: 10 },
        { name: "Dip Bar Knee Raises", category: "core", unit: "reps", amount: 12 }
      ])
    },
    {
      id: "pb_beg_dips_support",
      level: "beginner",
      category: "upper",
      needs: ["dip_bars"],
      name: "Dip Bars: Supported Dips & Holds",
      desc: "Keep toes lightly on the floor for support while bending elbows and pressing up on dip bars, then hold straight arms at the top.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Supported Bar Dips", category: "push", unit: "reps", amount: 8 },
        { name: "Dip Bar Support Hold", category: "push", unit: "sec", amount: 20 }
      ])
    },
    {
      id: "pb_std_pushup_bars",
      level: "standard",
      category: "upper",
      needs: ["pushup_bars"],
      name: "Deep Push-Ups (Push-Up Bars)",
      desc: "Grip push-up handles with neutral wrists, lower chest slightly past the handles for a deeper stretch, and press back up cleanly.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Push-Up Bar Push-Ups", category: "push", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_beg_pushup_bars",
      level: "beginner",
      category: "upper",
      needs: ["pushup_bars"],
      name: "Knee Push-Ups (Push-Up Bars)",
      desc: "Grip push-up handles to keep wrists straight and comfortable, lower from knees with a straight body, and press up.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Knee Push-Ups (Bars)", category: "push", unit: "reps", amount: 10 }
      ])
    },
    {
      id: "pb_std_rings",
      level: "standard",
      category: "upper",
      needs: ["rings"],
      name: "Ring Rows & Push-Ups",
      desc: "Lean back holding gymnastic rings and pull chest to hands for rows, then drop straight into push-ups.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Ring Rows", category: "pull", unit: "reps", amount: 12 },
        { name: "Push-Ups", category: "push", unit: "reps", amount: 15 }
      ])
    },
    {
      id: "pb_beg_rings",
      level: "beginner",
      category: "upper",
      needs: ["rings"],
      name: "Easy Ring Rows & Knee Push-Ups",
      desc: "Stand mostly upright holding rings, lean back slightly and pull chest toward hands (easier the more upright you stand), then knee push-ups.",
      sets: Array.from({ length: 3 }, () => [
        { name: "Ring Rows", category: "pull", unit: "reps", amount: 10 },
        { name: "Knee Push-Ups", category: "push", unit: "reps", amount: 8 }
      ])
    },
    {
      id: "pb_std_ab_wheel",
      level: "standard",
      category: "core",
      needs: ["ab_wheel"],
      name: "Ab Wheel Rollouts & Planks",
      desc: "Kneel gripping the ab wheel, tighten abs so lower back stays flat, roll forward under control and pull back. Follow with a front plank.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Ab Wheel Rollouts", category: "core", unit: "reps", amount: 10 },
        { name: "Front Plank", category: "core", unit: "sec", amount: 30 }
      ])
    },
    {
      id: "pb_std_jump_rope",
      level: "standard",
      category: "full",
      needs: ["jump_rope"],
      name: "Jump Rope Conditioning (5 × 60s)",
      desc: "Stay light on the balls of your feet with relaxed wrists. Jump steady for 60 seconds, catch your breath, check it off, repeat.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Jump Rope", category: "legs", unit: "sec", amount: 60 }
      ])
    },
    {
      id: "pb_beg_jump_rope",
      level: "beginner",
      category: "full",
      needs: ["jump_rope"],
      name: "Easy Jump Rope & Air Squats",
      desc: "Light 30-second jump rope rounds (or step-over skips) followed by slow controlled air squats.",
      sets: Array.from({ length: 4 }, () => [
        { name: "Jump Rope", category: "legs", unit: "sec", amount: 30 },
        { name: "Air Squats", category: "legs", unit: "reps", amount: 12 }
      ])
    },
    {
      id: "pb_std_vest_walk",
      level: "standard",
      category: "full",
      needs: ["vest"],
      name: "Weighted Vest Walk (2 Miles)",
      desc: "Strap on your weighted vest for a brisk 2-mile walk — builds bone density, posture, and heart health. Tap ▶ GPS to track it live.",
      sets: [[{ name: "Weighted Vest Walk", category: "legs", unit: "mi", amount: 2 }]]
    },
    {
      id: "pb_beg_vest_walk",
      level: "beginner",
      category: "full",
      needs: ["vest"],
      name: "Light Weighted Vest Walk (1.5 Miles)",
      desc: "Easy brisk walk with a light vest for leg and bone strength. Tap ▶ GPS to track your distance live.",
      sets: [[{ name: "Weighted Vest Walk", category: "legs", unit: "mi", amount: 1.5 }]]
    },
    {
      id: "pb_std_vest_basics",
      level: "standard",
      category: "full",
      needs: ["vest"],
      name: "Weighted Vest Squats & Push-Ups",
      desc: "Wear your vest for strict air squats and push-ups. Keep reps smooth and controlled.",
      sets: Array.from({ length: 5 }, () => [
        { name: "Vest Air Squats", category: "legs", unit: "reps", amount: 15 },
        { name: "Vest Push-Ups", category: "push", unit: "reps", amount: 12 }
      ])
    }
  ];

  const PREBUILT_CAT_LABELS = { full: "Full", upper: "Upper", lower: "Lower", core: "Core", saved: "My Saved" };
  const DAY_SHORTS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const DAY_LONGS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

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
    const main = tab === "run" ? "run" : tab === "settings" ? "settings" : "today";
    document.querySelectorAll(".nav-btn, .dock-btn, .settings-gear-btn").forEach((x) => {
      x.classList.toggle("active", x.dataset.tab === main);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${main}`);
    });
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

    const lastSetIdx = Math.max(0, draft.sets.length - 1);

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

    const activeLevel = STATE.settings?.user_level === "beginner" ? "beginner" : "standard";
    const ownedEquip = new Set(Array.isArray(STATE.settings?.equipment) ? STATE.settings.equipment : ["pullup_bar", "bands"]);
    const isSavedCat = BW_PREBUILT_CAT === "saved";
    const prebuiltList = isSavedCat
      ? savedWorkouts.map((w) => ({
          id: w.id,
          name: w.name,
          desc: w.description || "Your saved custom workout.",
          setCount: Array.isArray(w.sets) ? w.sets.length : 1,
          _saved: true
        }))
      : PREBUILT_WORKOUTS.filter((w) =>
          w.level === activeLevel &&
          w.category === BW_PREBUILT_CAT &&
          (w.needs || []).every((req) => ownedEquip.has(req))
        ).map((w) => ({
          id: w.id,
          name: w.name,
          desc: w.desc,
          setCount: w.sets.length,
          _saved: false
        }));
    const selectedPb = prebuiltList.find((w) => w.id === BW_PREBUILT_SELECTED) || prebuiltList[0] || null;
    if (selectedPb) BW_PREBUILT_SELECTED = selectedPb.id;

    const prebuiltHtml = `
      <div class="bw-prebuilt-picker">
        <div class="row-between" style="align-items:center;">
          <span style="font-size:0.72rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted);">Pre-Built Workouts</span>
          <span style="font-size:0.72rem;color:var(--muted);">${isSavedCat ? `${savedWorkouts.length} saved` : (activeLevel === "beginner" ? "Knee Push-Ups" : "Regular Push-Ups")}</span>
        </div>
        <div class="bw-cat-pills" role="tablist">
          ${["full", "upper", "lower", "core", "saved"].map((cat) => `
            <button type="button" class="bw-cat-pill ${BW_PREBUILT_CAT === cat ? "active" : ""}" onclick="window._bwSelectPrebuiltCat('${cat}')">${esc(PREBUILT_CAT_LABELS[cat])}</button>
          `).join("")}
        </div>
        ${prebuiltList.length ? `
          <div class="bw-prebuilt-row">
            <select id="bwPrebuiltSelect" class="bw-prebuilt-select" aria-label="Pick a pre-built workout" onchange="window._bwPickPrebuilt(this.value)">
              ${prebuiltList.map((w) => `<option value="${esc(w.id)}" ${selectedPb?.id === w.id ? "selected" : ""}>${esc(w.name)} (${w.setCount} ${w.setCount === 1 ? "set" : "sets"})</option>`).join("")}
            </select>
            <button class="btn btn-green btn-sm" type="button" onclick="${selectedPb._saved ? `window._fsLoadSavedWorkout('${esc(chosenIso)}','${esc(selectedPb.id)}')` : `window._bwLoadPrebuilt('${esc(chosenIso)}','${esc(selectedPb.id)}')`}">Load</button>
            ${selectedPb._saved ? `<button class="btn btn-ghost btn-sm" type="button" title="Delete saved workout" onclick="window._fsDeleteSavedWorkout('${esc(selectedPb.id)}')">✕</button>` : ""}
          </div>
          ${selectedPb?.desc ? `<p class="bw-prebuilt-desc">${esc(selectedPb.desc)}</p>` : ""}
        ` : `<p class="bw-prebuilt-desc">${isSavedCat ? "No saved workouts yet — build a workout below and tap Save to Pre-Built." : "No workouts in this category match your checked equipment — check Settings to add gear."}</p>`}
      </div>`;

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
        <input type="text" id="bwExName" class="bw-input-full" placeholder="Exercise name (e.g. Air Squats, Push-Ups, Band Curls)" onkeydown="if(event.key==='Enter'){event.preventDefault();window._bwAddExerciseToSet('${esc(chosenIso)}',${sIdx});}" />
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
                    ${items.length ? `<button class="btn btn-sm" type="button" onclick="window._bwDuplicateSet('${esc(chosenIso)}',${sIdx})" title="Duplicate right below Set ${sIdx + 1}">Duplicate</button>` : ""}
                    <button class="btn btn-ghost btn-sm" type="button" onclick="window._bwDeleteSet('${esc(chosenIso)}',${sIdx})" title="Delete Set ${sIdx + 1}">✕</button>
                  </div>
                </div>
                ${items.length ? `<div class="bw-ex-rows">${items.map((ex, eIdx) => renderExRow(ex, sIdx, eIdx)).join("")}</div>` : ""}
                ${isAddOpen ? renderInlineAddForm(sIdx) : ""}
              </div>`;
          }).join("")}
        </div>` : ""}
      <button class="btn" style="width:100%;" type="button" onclick="window._bwAddSet('${esc(chosenIso)}')">+ Add Set ${draft.sets.length + 1}</button>`;

    const footerHtml = hasBuiltExercises ? `
      <div class="fs-summary-footer">
        <div class="num" style="font-size:0.88rem;font-weight:800;"><span style="color:var(--green);">${esc(summaryParts.join(" · "))}</span></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm" type="button" onclick="window._fsSaveWorkoutTemplate('${esc(chosenIso)}')">Save to Pre-Built</button>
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
        ${prebuiltHtml}
        ${setsHtml}
        ${footerHtml}
      </div>`;
  }

  // ==================== BUILD WORKOUT ACTIONS ====================
  window._bwSetUnit = (unit) => {
    BW_UNIT = unit === "sec" ? "sec" : unit === "mi" ? "mi" : "reps";
    const seg = $("bwUnitSeg");
    if (seg) seg.querySelectorAll(".bw-unit-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.u === BW_UNIT));
    const lbl = $("bwExAmtLabel");
    if (lbl) lbl.textContent = BW_UNIT === "sec" ? "Secs" : BW_UNIT === "mi" ? "Miles" : "Reps";
    const amt = $("bwExAmt");
    if (amt) {
      amt.step = BW_UNIT === "mi" ? "0.25" : "1";
      amt.min = BW_UNIT === "mi" ? "0.1" : "1";
      if (BW_UNIT === "sec") amt.value = "30";
      else if (BW_UNIT === "mi") amt.value = "2";
      else amt.value = "10";
    }
  };
  window._bwSelectPrebuiltCat = (cat) => {
    BW_PREBUILT_CAT = PREBUILT_CAT_LABELS[cat] ? cat : "full";
    BW_PREBUILT_SELECTED = "";
    renderToday();
  };
  window._bwPickPrebuilt = (id) => {
    BW_PREBUILT_SELECTED = id || "";
    renderToday();
  };

  window._bwLoadPrebuilt = (iso, pbId) => {
    const w = PREBUILT_WORKOUTS.find((x) => x.id === pbId);
    if (!w) return;
    const cur = getDraft(iso);
    const hasChecked = cur.sets.some((st) => st.items.some((it) => it.done));
    if (hasChecked && !confirm(`Replace your current workout build with "${w.name}"?`)) return;
    const loadedSets = (w.sets || []).map((items, idx) => ({
      id: bwUid(`pb${idx}`),
      items: items.map((m) => ({
        id: bwUid("ex"),
        name: m.name,
        category: m.category || guessMoveCategory(m.name),
        unit: getItemUnit(m),
        amount: Number(m.amount || 10),
        done: false
      }))
    }));
    const draft = {
      title: w.name,
      description: w.desc || "",
      startedAt: cur.startedAt || Date.now(),
      sets: loadedSets.length ? loadedSets : [{ id: bwUid("set"), items: [] }]
    };
    BW_OPEN_ADD_SET = null;
    setDraft(iso, draft);
    renderToday();
    showToast(`Loaded "${w.name}"`);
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
    if (!name) {
      showToast("Enter an exercise name first.");
      nameEl?.focus();
      return;
    }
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
    // Insert right after the set being duplicated (e.g. Set 6 -> Set 7!)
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

  // Launch GPS Walk / Run directly from a Miles row in Build Workout!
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
    const rawName = prompt("Name this workout for Pre-Built → My Saved:", defName);
    if (rawName === null) return;
    const name = rawName.trim() || defName;
    const rawDesc = prompt("Optional short description (how to do it):", draft.description || "");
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
    BW_PREBUILT_CAT = "saved";
    BW_PREBUILT_SELECTED = entry.id;
    const res = await api("/api/settings", "POST", { freestyle_workouts: existing });
    STATE = res.state;
    renderToday();
    showToast(`Saved "${name}" to Pre-Built → My Saved ✓`);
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
      sets: loadedSets.length ? loadedSets : [{ id: bwUid("set"), items: [] }]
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

    // If user manually checked off a Miles row (without using ▶ GPS), log it to Walk/Run if not already logged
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

  // ==================== CUSTOMIZABLE DAILY MOVEMENT TRACKER ====================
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
    return last30.find((d) => d.date === iso) || { date: iso, workout: 0, bonus: 0, total: 0, hit: false };
  }

  function fmtDcDay(iso, long = false) {
    const today = STATE.stats?.today || todayISO();
    if (iso === today) return "Today";
    if (iso === addDaysIso(today, -1)) return "Yesterday";
    const d = new Date(`${iso}T12:00:00`);
    return d.toLocaleDateString(undefined, long ? { weekday: "long", month: "short", day: "numeric" } : { weekday: "short", month: "numeric", day: "numeric" });
  }

  window._selectDcDay = (iso) => {
    const today = STATE.stats?.today || todayISO();
    DC_LOG_DATE = iso && iso !== today ? iso : null;
    renderDailyChallenge();
  };

  window._jumpToDcDay = (iso) => {
    const today = STATE.stats?.today || todayISO();
    DC_LOG_DATE = iso && iso !== today ? iso : null;
    renderDailyChallenge();
    $("dailyChallengeCard")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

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
    const today = STATE.stats?.today || todayISO();
    const logDate = getDcLogDate();
    const isPastDay = logDate !== today;
    const dayEntry = getDcDayEntry(logDate);
    const total = Number(dayEntry.total || 0);
    const fromWorkout = Number(dayEntry.workout || 0);
    const bonus = Number(dayEntry.bonus || 0);
    const pct = Math.min(100, Math.round((total / goal) * 100));
    const hit = total >= goal;
    const quickSteps = goal >= 80 ? [5, 10, 20, 25] : goal >= 40 ? [5, 10, 15, 20] : [5, 10, 15];

    card.innerHTML = `
      <div class="daily-100-head">
        <div>
          <span class="eyebrow">Daily ${goal} ${esc(moveLabel)}</span>
          <div class="daily-100-sub">
            ${isPastDay
              ? `${esc(fmtDcDay(logDate, true))} · <button type="button" class="btn btn-ghost btn-sm" style="padding:2px 6px;font-size:0.72rem;" onclick="window._selectDcDay('')">Back to Today</button>`
              : (fromWorkout > 0 ? `<span class="num">${fromWorkout}</span> from workout + <span class="num">${bonus}</span> today` : `Counts for today`)}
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

  window._addDailyChallenge = async (kind, reps) => {
    const n = Math.max(1, Math.min(500, Number(reps || 0)));
    const logDate = getDcLogDate();
    const res = await api("/api/daily_challenge", "POST", { kind, reps: n, log_date: logDate });
    STATE = res.state;
    playTone(880, 90, 1);
    renderAll();
    const entry = getDcDayEntry(logDate);
    const goal = Number(STATE.stats?.daily_challenge?.goal || 100);
    const moveLbl = STATE.stats?.daily_challenge?.move_short || "reps";
    if (entry.total >= goal && entry.total - n < goal) {
      playTone(1046, 160, 2);
      showToast(`Daily ${goal} ${moveLbl} complete for ${fmtDcDay(logDate)} ✓`);
    } else {
      showToast(`+${n} ${moveLbl} (${entry.total}/${goal})`);
    }
  };
  window._addDailyChallengeCustom = () => {
    const el = $("dcCustomReps");
    const n = Number(el?.value || 0);
    if (!Number.isFinite(n) || n < 1) { showToast("Enter a number first."); return; }
    el.value = "";
    window._addDailyChallenge("pushups", Math.round(n));
  };
  window._undoDailyChallenge = async (kind) => {
    const logDate = getDcLogDate();
    const res = await api("/api/daily_challenge", "POST", { action: "undo", kind, log_date: logDate });
    STATE = res.state;
    renderAll();
    showToast("Undid last daily log.");
  };

  function renderRecentHistory() {
    const dc = STATE.stats?.daily_challenge || {};
    const last30 = dc.last30 || [];
    if ($("dc30Title")) $("dc30Title").textContent = `Last 30 Days · Daily ${dc.goal || 100} ${dc.move_label || "Push-Ups"}`;
    if ($("dc30SummaryBadge")) {
      $("dc30SummaryBadge").textContent = `${dc.days_hit_30 || 0} / 30 DAYS · ${(dc.total_30 || 0).toLocaleString()} TOTAL`;
    }
    if ($("dc30Grid")) {
      $("dc30Grid").innerHTML = last30.map((d) => `
        <div class="dc-day-cell ${d.hit ? "hit" : d.total > 0 ? "partial" : ""}" role="button" tabindex="0" style="cursor:pointer;" onclick="window._jumpToDcDay('${esc(d.date)}')" title="${d.date}: ${d.total} (${d.workout} workout + ${d.bonus} daily)">
          <div style="font-size:0.62rem;color:var(--muted);">${d.date.slice(5)}</div>
          <div class="num" style="font-size:0.78rem;font-weight:800;margin-top:2px;color:${d.hit ? "var(--green)" : "var(--ink)"};">${d.hit ? "✓" : d.total}</div>
        </div>`).join("");
    }

    const listEl = $("recentSessionsList");
    if (!listEl) return;
    const combined = [
      ...(STATE.sessions || []).map((x) => ({ type: "session", date: x.session_date, id: x.id, title: x.template_name, detail: `${x.total_reps || 0} total · ${fmtClock(x.duration_sec)}` })),
      ...(STATE.run_logs || []).map((x) => ({ type: "run", date: x.run_date, id: x.id, title: x.preset_name || "Walk / Run", detail: `${Number(x.miles || 0).toFixed(2)} mi · ${fmtClock(x.duration_sec)}` }))
    ].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 14);

    listEl.innerHTML = combined.length
      ? combined.map((item) => `
          <div class="row-between" style="padding:8px 10px;background:var(--bg);border:1px solid var(--hairline);border-radius:4px;">
            <div>
              <strong style="font-size:0.88rem;">${esc(item.title)}</strong>
              <div style="font-size:0.76rem;color:var(--muted);margin-top:2px;">${esc(item.date)} · <span class="num">${esc(item.detail)}</span></div>
            </div>
            <button class="btn btn-sm btn-ghost" type="button" onclick="window._deleteItem('${item.type === "run" ? "run_logs" : "sessions"}','${esc(item.id)}')">✕</button>
          </div>`).join("")
      : `<div style="font-size:0.84rem;color:var(--muted);">No workouts or walks logged yet.</div>`;
  }

  // ==================== TAB 2: WALK / RUN (3 MODES + LIVE GPS + VOICE CUES) ====================
  const RUN_STATE = {
    plan: { id: "default_walk", name: "2 mi Walk", kind: "simple", blocks: [{ kind: "walk", miles: 2.0 }], notes: "" },
    running: false,
    // For simple / blocks:
    blockIdx: 0,
    blockStartMiles: 0,
    // For intervals:
    intSet: 1,
    intPhase: "run", // run | walk
    secLeft: 300,
    // Shared telemetry:
    elapsedSec: 0,
    gpsMiles: 0,
    lastPos: null,
    gpsWatchId: null,
    timerId: null,
    wakeLock: null,
    goalAnnounced: false,
    linkedWorkout: null // { iso, setIdx, exIdx }
  };

  function normalizeRunPlan(p) {
    if (!p) return { id: "default", name: "Open Walk", kind: "simple", blocks: [{ kind: "walk", miles: 0 }], notes: "" };
    if (p.kind === "simple" || p.kind === "blocks") {
      return { ...p, blocks: Array.isArray(p.blocks) && p.blocks.length ? p.blocks : [{ kind: "walk", miles: 0 }] };
    }
    if (p.kind === "intervals" && p.intervals) {
      return p;
    }
    // Convert legacy seed presets cleanly into intervals or simple
    const ph = p.phases?.[0];
    if (ph && Number(ph.run_sec || 0) > 0 && Number(ph.walk_sec || 0) > 0) {
      return {
        id: p.id,
        name: p.name,
        notes: p.notes || "",
        kind: "intervals",
        intervals: { run_sec: Number(ph.run_sec), walk_sec: Number(ph.walk_sec), sets: Math.max(1, Number(ph.target_rounds || 8)) }
      };
    }
    const targetMi = Number(ph?.target_miles || 0);
    const isWalk = Number(ph?.run_sec || 0) <= 0;
    return {
      id: p.id,
      name: p.name,
      notes: p.notes || "",
      kind: "simple",
      blocks: [{ kind: isWalk ? "walk" : "run", miles: targetMi }]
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
    const blockDoneMiles = RUN_STATE.gpsMiles - RUN_STATE.blockStartMiles;
    if (blockDoneMiles >= cur.miles) {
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
    if (RUN_STATE.plan.kind === "intervals") {
      stepIntervalPhase();
      return;
    }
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
        $("runClock").textContent = blk?.miles > 0
          ? `${blockMi.toFixed(2)} / ${Number(blk.miles).toFixed(1)} mi`
          : fmtClock(RUN_STATE.elapsedSec);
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
    document.querySelectorAll(".wr-mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.wrmode === WR_BUILDER_MODE);
    });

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
        <div>
          <label class="bw-field-label" for="wrIntRun">Run (m:s)</label>
          <input type="text" id="wrIntRun" value="${esc(WR_INT_RUN)}" placeholder="5:00" />
        </div>
        <div>
          <label class="bw-field-label" for="wrIntWalk">Walk (m:s)</label>
          <input type="text" id="wrIntWalk" value="${esc(WR_INT_WALK)}" placeholder="2:00" />
        </div>
        <div>
          <label class="bw-field-label" for="wrIntSets">Sets</label>
          <input type="number" id="wrIntSets" min="1" max="50" value="${Number(WR_INT_SETS || 10)}" />
        </div>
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
    loadRunPlan({
      id: `simple_${Date.now()}`,
      name: mi > 0 ? `${mi} mi ${lbl}` : `Open ${lbl}`,
      kind: "simple",
      blocks: [{ kind: WR_SIMPLE_KIND, miles: mi }],
      notes: mi > 0 ? `GPS target: ${mi} miles` : "Open GPS session"
    });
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
      const res = await api("/api/run_presets", "POST", {
        name,
        kind: "intervals",
        intervals: { run_sec: runSec, walk_sec: walkSec, sets: WR_INT_SETS },
        notes: desc
      });
      STATE = res.state;
      showToast(`Saved "${name}" ✓`);
    }
    loadRunPlan({
      id: `int_${Date.now()}`,
      name,
      kind: "intervals",
      intervals: { run_sec: runSec, walk_sec: walkSec, sets: WR_INT_SETS },
      notes: desc
    });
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

      if ($("runActionBadge")) {
        $("runActionBadge").textContent = RUN_STATE.running ? (activeMode === "run" ? "RUN" : "WALK") : "READY";
      }
      if ($("runStageLabel")) {
        if (isIntervals) {
          $("runStageLabel").textContent = `Set ${RUN_STATE.intSet} of ${p.intervals?.sets || 1} · ${RUN_STATE.intPhase === "run" ? "Run" : "Walk"}`;
        } else if (isBlocks) {
          $("runStageLabel").textContent = `Block ${RUN_STATE.blockIdx + 1} of ${p.blocks.length} · ${curBlk.kind === "run" ? "Run" : "Walk"} ${curBlk.miles} mi`;
        } else {
          $("runStageLabel").textContent = curBlk?.miles > 0 ? `Goal: ${curBlk.miles} mi ${curBlk.kind === "run" ? "Run" : "Walk"}` : `Open ${curBlk?.kind === "run" ? "Run" : "Walk"}`;
        }
      }
      if ($("runConsole")) {
        $("runConsole").className = `run-console ${RUN_STATE.running ? (activeMode === "run" ? "state-run" : "state-walk") : ""}`;
      }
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
      const logs = STATE.run_logs || [];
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

  // ==================== TAB 3: SETTINGS ====================
  window._selectProfileRole = (role) => {
    const r = role === "hers" ? "hers" : "his";
    if ($("setProfileRole")) $("setProfileRole").value = r;
    document.querySelectorAll(".btl-role-card").forEach((c) => c.classList.toggle("active", c.dataset.role === r));
    if (r === "hers") {
      if ($("setUserLevel")) $("setUserLevel").value = "beginner";
      document.querySelectorAll("[data-equip]").forEach((cb) => {
        cb.checked = cb.dataset.equip === "bands";
      });
      if ($("setDailyMove") && $("setDailyMove").value === "pushups") $("setDailyMove").value = "knee_pushups";
      if ($("setDailyGoal") && Number($("setDailyGoal").value) === 100) $("setDailyGoal").value = "30";
    } else {
      if ($("setUserLevel")) $("setUserLevel").value = "standard";
      document.querySelectorAll("[data-equip]").forEach((cb) => {
        if (cb.dataset.equip === "pullup_bar" || cb.dataset.equip === "bands") cb.checked = true;
      });
      if ($("setDailyMove") && $("setDailyMove").value === "knee_pushups") $("setDailyMove").value = "pushups";
      if ($("setDailyGoal") && Number($("setDailyGoal").value) === 30) $("setDailyGoal").value = "100";
    }
  };

  function renderSettings() {
    const s = STATE.settings || {};
    const role = s.profile_role === "hers" ? "hers" : "his";
    const avatarSrc = role === "hers" ? "./btl-hers.png?v=22.4" : "./btl-his.png?v=22.4";
    const eq = new Set(Array.isArray(s.equipment) ? s.equipment : ["pullup_bar", "bands"]);
    if ($("profileChipImg")) $("profileChipImg").src = avatarSrc;
    if ($("profileChipName")) $("profileChipName").textContent = s.athlete_name || (role === "hers" ? "Her" : "Joshua");
    if ($("setProfileRole")) $("setProfileRole").value = role;
    document.querySelectorAll(".btl-role-card").forEach((c) => c.classList.toggle("active", c.dataset.role === role));
    if ($("setAthleteName")) $("setAthleteName").value = s.athlete_name || "Joshua";
    if ($("setUserLevel")) $("setUserLevel").value = s.user_level === "beginner" ? "beginner" : "standard";
    document.querySelectorAll("[data-equip]").forEach((cb) => {
      cb.checked = eq.has(cb.dataset.equip);
    });
    if ($("setDailyMove")) $("setDailyMove").value = s.daily_move || "pushups";
    if ($("setDailyGoal")) $("setDailyGoal").value = Number(s.daily_100_goal || 100);
    if ($("setWeeklyGoal")) $("setWeeklyGoal").value = String(s.weekly_goal || 4);
    if ($("setDaily100Enabled")) $("setDaily100Enabled").checked = s.daily_100_enabled !== false;
    if ($("setAudioCues")) $("setAudioCues").checked = s.audio_cues !== false;
    if ($("setVoiceCues")) $("setVoiceCues").checked = s.voice_cues !== false;
  }

  function renderAll() {
    renderToday();
    renderHoldTimerStrip();
    renderDailyChallenge();
    renderRecentHistory();
    renderRunUI();
    renderSettings();
  }

  async function loadState() {
    STATE = await api("/api/state");
    renderAll();
  }

  // ==================== EVENTS ====================
  function bindEvents() {
    // Dark / Light Mode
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

    // Navigation Tabs + Settings Gear
    document.querySelectorAll(".nav-btn, .dock-btn, .settings-gear-btn").forEach((b) => {
      b.addEventListener("click", () => {
        switchTab(b.dataset.tab);
        window.scrollTo({ top: 0, behavior: "instant" });
      });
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

      // Auto-check off the linked Miles row in Build Workout if launched from there!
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

    // Settings Profile & Daily Goal Form
    $("settingsProfileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const role = $("setProfileRole")?.value === "hers" ? "hers" : "his";
      const lvl = $("setUserLevel")?.value === "beginner" ? "beginner" : "standard";
      const equipment = [];
      document.querySelectorAll("[data-equip]").forEach((cb) => {
        if (cb.checked) equipment.push(cb.dataset.equip);
      });
      BW_PREBUILT_SELECTED = "";
      const res = await api("/api/settings", "POST", {
        profile_role: role,
        athlete_name: $("setAthleteName").value.trim() || (role === "hers" ? "Her" : "Joshua"),
        user_level: lvl,
        equipment,
        daily_move: $("setDailyMove")?.value || "pushups",
        daily_100_goal: Math.max(5, Math.min(500, Number($("setDailyGoal")?.value || 100))),
        weekly_goal: Math.max(1, Number($("setWeeklyGoal").value || 4)),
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

    // Modals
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
