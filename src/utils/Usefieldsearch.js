import { useState, useRef, useCallback, useEffect } from "react";
import instance from "../Axios";

/**
 * useFieldSearch
 *
 * Reusable hook that encapsulates the field search API call,
 * debouncing, and suggestions state.
 *
 * @param {number[]} excludeIds   - Field IDs already added; filtered from results.
 * @param {string[]} excludeNames - Field names already added (normalised to
 *                                  lowercase-trimmed). Used only to filter
 *                                  duplicate IDs — name-based hiding is handled
 *                                  in FieldSearchInput so "Add" vs "already added"
 *                                  can be distinguished from "Create new".
 * @param {number}   debounceMs   - Debounce delay in milliseconds (default 300).
 *
 * @returns {object} {
 *   searchQuery, setSearchQuery,
 *   searchSuggestions,
 *   showSuggestions, setShowSuggestions,
 *   searchLoading,
 *   handleSearchChange,
 *   clearSearch,
 * }
 */
const useFieldSearch = (excludeIds = [], excludeNames = [], debounceMs = 300) => {
  const [searchQuery, setSearchQuery]             = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions]     = useState(false);
  const [searchLoading, setSearchLoading]         = useState(false);

  const debounceRef = useRef(null);
  const industryId  = localStorage.getItem("industryId");

  // Keep refs in sync so the debounced callback always sees the latest values
  // without needing to be recreated on every render.
  const excludeIdsRef = useRef(excludeIds);
  useEffect(() => { excludeIdsRef.current = excludeIds; }, [excludeIds]);

  const excludeNamesRef = useRef(excludeNames);
  useEffect(() => { excludeNamesRef.current = excludeNames; }, [excludeNames]);

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setSearchSuggestions([]);
    setShowSuggestions(false);
  }, []);

  const handleSearchChange = useCallback(
    (e) => {
      const val = e.target.value;
      setSearchQuery(val);

      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (!val.trim()) {
        setSearchSuggestions([]);
        setShowSuggestions(false);
        setSearchLoading(false);
        return;
      }

      // Hide suggestions immediately so stale rows don't flash while a new
      // API call is in flight.
      setShowSuggestions(false);
      setSearchLoading(true);

      debounceRef.current = setTimeout(async () => {
        try {
          const res = await instance.get(
            // FIX: Added missing "&" between industryId and keyword params.
            `/FieldSearch/search?industryId=${industryId}&keyword=${encodeURIComponent(val.trim())}`
          );

          const excludeIdSet = new Set(excludeIdsRef.current);
          const excludeNameSet = new Set(
  excludeNamesRef.current.map((n) => n.toLowerCase().trim())
);

          // Filter only by ID — name filtering is done in FieldSearchInput
          // so that "already added by name" can show a distinct message
          // instead of incorrectly showing "Create new field".
          const filtered =
  res.data?.success && res.data?.data?.length > 0
    ? res.data.data.filter(
        (d) =>
          !excludeIdSet.has(d.fieldId) &&
          !excludeNameSet.has(d.fieldName?.toLowerCase().trim())  // ← add this
      )
    : [];

          setSearchSuggestions(filtered);
        } catch (err) {
          console.error("Field search failed", err);
          setSearchSuggestions([]);
        } finally {
          setSearchLoading(false);
          // showSuggestions is set true ONLY after the API responds.
          setShowSuggestions(true);
        }
      }, debounceMs);
    },
    [debounceMs, industryId]
  );

  return {
    searchQuery,
    setSearchQuery,
    searchSuggestions,
    showSuggestions,
    setShowSuggestions,
    searchLoading,
    handleSearchChange,
    clearSearch,
  };
};

export default useFieldSearch;