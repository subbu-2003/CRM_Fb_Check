import { useEffect, useCallback } from "react";

export function useDynamicFavicon() {
  const applyFavicon = useCallback(() => {
    const industryLogo = localStorage.getItem("industryLogo");
    const link = document.getElementById("dynamic-favicon");

    if (!link) return;

    if (!industryLogo) {
      // No industry context (logged out / fresh session) — fall back
      // to the default app favicon instead of leaving a stale one.
      link.href = "/favicon.ico";
      link.type = "image/x-icon";
      return;
    }

    link.href = industryLogo;
    link.type = industryLogo.endsWith(".webp")
      ? "image/webp"
      : industryLogo.endsWith(".png")
      ? "image/png"
      : "image/x-icon";
  }, []);

  useEffect(() => {
    // Set it on mount...
    applyFavicon();

    // ...and re-apply whenever industry/theme context changes.
    window.addEventListener("theme-change", applyFavicon);
    window.addEventListener("storage", applyFavicon); // cross-tab updates

    return () => {
      window.removeEventListener("theme-change", applyFavicon);
      window.removeEventListener("storage", applyFavicon);
    };
  }, [applyFavicon]);
}