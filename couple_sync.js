/* ============================================================================
 * Built to Last — Lightweight Couple Sync Engine (Supabase REST, Offline-First)
 *
 * IMPORTANT NOTE BEFORE PUBLIC PUBLISHING:
 * Currently uses Joshua's existing free Supabase project with a completely
 * separate, isolated table (`public.btl_couple_sync`) so it NEVER touches or
 * interferes with Black Fawn Reseller tables.
 * BEFORE publishing Built to Last publicly, REMOVE the shared project URL/key
 * below and point this file to its own dedicated Supabase project!
 * ============================================================================ */
(() => {
  "use strict";

  // TODO (BEFORE PUBLISHING): Replace with dedicated Built to Last Supabase project
  const SUPABASE_URL = "https://mwlujcrqvsxsqvlgzzrb.supabase.co";
  const SUPABASE_KEY = "sb_publishable_lxUxUwM2JLsEEpy5LgpMoA_Zi8ALNy7";
  const TABLE = "btl_couple_sync";

  const MEMBER_ID_KEY = "btl_member_id_v1";
  const PARTNER_CACHE_KEY = "btl_partner_cache_v1";

  function getMemberId() {
    try {
      let id = localStorage.getItem(MEMBER_ID_KEY);
      if (!id) {
        id = "m_" + Math.random().toString(16).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem(MEMBER_ID_KEY, id);
      }
      return id;
    } catch {
      return "m_local";
    }
  }

  function normalizeCode(raw) {
    return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
  }

  function loadPartnerCache(code) {
    try {
      const raw = localStorage.getItem(PARTNER_CACHE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (obj && obj.couple_code === normalizeCode(code)) return obj.partner || null;
    } catch {}
    return null;
  }

  function savePartnerCache(code, partner) {
    try {
      const c = normalizeCode(code);
      if (!c) {
        localStorage.removeItem(PARTNER_CACHE_KEY);
        return;
      }
      localStorage.setItem(PARTNER_CACHE_KEY, JSON.stringify({
        couple_code: c,
        partner: partner || null,
        cached_at: new Date().toISOString()
      }));
    } catch {}
  }

  function headers(extra = {}) {
    return {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      ...extra
    };
  }

  async function pushMySnapshot(code, payload) {
    const coupleCode = normalizeCode(code);
    if (!coupleCode) return { ok: false, reason: "no_code" };
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { ok: false, reason: "offline" };
    }
    const row = {
      couple_code: coupleCode,
      member_id: getMemberId(),
      display_name: String(payload.display_name || "").slice(0, 40),
      icon: payload.icon === "hers" ? "hers" : "his",
      today_date: String(payload.today_date || ""),
      today_status: String(payload.today_status || "").slice(0, 180),
      active_today: Boolean(payload.active_today),
      vitality_pct: Math.max(0, Math.min(100, Math.round(Number(payload.vitality_pct || 0)))),
      updated_at: new Date().toISOString()
    };
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?on_conflict=couple_code,member_id`, {
        method: "POST",
        headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify(row)
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        const missingTable = res.status === 404 || txt.includes("42P01") || txt.includes("PGRST205") || txt.includes("does not exist");
        return { ok: false, reason: missingTable ? "table_missing" : `http_${res.status}`, detail: txt };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: "network", detail: String(err?.message || err) };
    }
  }

  async function fetchPartner(code) {
    const coupleCode = normalizeCode(code);
    if (!coupleCode) return { ok: false, reason: "no_code", partner: null };
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { ok: false, reason: "offline", partner: loadPartnerCache(coupleCode) };
    }
    const myId = getMemberId();
    try {
      const url = `${SUPABASE_URL}/rest/v1/${TABLE}?couple_code=eq.${encodeURIComponent(coupleCode)}&select=member_id,display_name,icon,today_date,today_status,active_today,vitality_pct,updated_at&order=updated_at.desc`;
      const res = await fetch(url, { method: "GET", headers: headers() });
      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        const missingTable = res.status === 404 || txt.includes("42P01") || txt.includes("PGRST205") || txt.includes("does not exist");
        return {
          ok: false,
          reason: missingTable ? "table_missing" : `http_${res.status}`,
          partner: loadPartnerCache(coupleCode)
        };
      }
      const rows = await res.json();
      const partner = (Array.isArray(rows) ? rows : []).find((r) => r && r.member_id !== myId) || null;
      savePartnerCache(coupleCode, partner);
      return { ok: true, partner };
    } catch (err) {
      return { ok: false, reason: "network", partner: loadPartnerCache(coupleCode) };
    }
  }

  async function syncNow(code, myPayload) {
    const coupleCode = normalizeCode(code);
    if (!coupleCode) {
      savePartnerCache("", null);
      return { ok: false, reason: "no_code", partner: null };
    }
    const pushRes = await pushMySnapshot(coupleCode, myPayload);
    if (!pushRes.ok && pushRes.reason === "table_missing") {
      return { ok: false, reason: "table_missing", partner: null };
    }
    const pullRes = await fetchPartner(coupleCode);
    return {
      ok: pushRes.ok && pullRes.ok,
      reason: !pushRes.ok ? pushRes.reason : (!pullRes.ok ? pullRes.reason : "ok"),
      partner: pullRes.partner
    };
  }

  window.CoupleSync = {
    getMemberId,
    normalizeCode,
    loadPartnerCache,
    pushMySnapshot,
    fetchPartner,
    syncNow
  };
})();
