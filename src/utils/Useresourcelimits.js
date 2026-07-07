/**
 * useResourceLimits
 * Fetches storage + staff limit data from /Resource/usage/:industryId
 * and provides helpers used across Employee, EmployeeDocument,
 * ProjectTasks, ProjectChat, DirectChat.
 *
 * Caches inside a module-level object so multiple components on the
 * same page share one HTTP call per minute.
 */
import { useState, useEffect, useCallback } from "react";
import instance from "../Axios";

// ── Module-level cache ───────────────────────────────────────────────────────
const _cache = { data: null, ts: 0, pending: null };
const CACHE_TTL_MS = 60_000; // 1 minute

const fetchUsage = async (industryId) => {
  const now = Date.now();
  if (_cache.data && now - _cache.ts < CACHE_TTL_MS) return _cache.data;
  if (_cache.pending) return _cache.pending;

  _cache.pending = instance
    .get(`/Resource/usage/${industryId}`)
    .then((res) => {
      _cache.data = res.data || null;
      _cache.ts = Date.now();
      _cache.pending = null;
      return _cache.data;
    })
    .catch((err) => {
      _cache.pending = null;
      throw err;
    });

  return _cache.pending;
};

/** Force-invalidate the cache (call after a file upload or add-employee) */
export const invalidateResourceCache = () => {
  _cache.data = null;
  _cache.ts = 0;
};

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useResourceLimits() {
  const industryId = Number(localStorage.getItem("industryId")) || 0;
  const [data, setData] = useState(_cache.data);
  const [loading, setLoading] = useState(!_cache.data);

  const refresh = useCallback(async () => {
    invalidateResourceCache();
    try {
      setLoading(true);
      const res = await fetchUsage(industryId);
      setData(res);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [industryId]);

  useEffect(() => {
    if (!industryId) return;
    let cancelled = false;
    fetchUsage(industryId)
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [industryId]);

  // ── Derived helpers ────────────────────────────────────────────────────────
  const storageUsedMB    = data?.storageUsedMB    ?? 0;
  const storageLimitMB   = data?.storageLimitMB   ?? 0;
  const storageAvailMB   = data?.storageAvailableMB ?? 0;
  const employeeUsed     = data?.employeeUsed     ?? 0;
  const employeeLimit    = data?.employeeLimit    ?? 0;
  const employeeAvail    = data?.employeeAvailable ?? 0;

  const storagePercent = storageLimitMB > 0
    ? Math.min(100, (storageUsedMB / storageLimitMB) * 100)
    : 0;

  /** True when storage ≥ 90 % of limit */
  const isStorageWarning = storagePercent >= 90;

  /** True when storage is completely full */
  const isStorageFull = storageAvailMB <= 0 && storageLimitMB > 0;

  /** True when no staff slots remain */
  const isStaffFull = employeeAvail <= 0 && employeeLimit > 0;

  return {
    loading,
    data,
    storageUsedMB,
    storageLimitMB,
    storageAvailMB,
    storagePercent,
    employeeUsed,
    employeeLimit,
    employeeAvail,
    isStorageWarning,
    isStorageFull,
    isStaffFull,
    refresh,
  };
}