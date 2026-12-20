import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Back to whichever page came before, or to `fallback` when the app opened on
// this one and there is nothing to go back to
export function useGoBack(fallback = "/"): () => void {
  const navigate = useNavigate();
  const { key } = useLocation();
  return useCallback(() => {
    if (key === "default") navigate(fallback);
    else navigate(-1);
  }, [navigate, key, fallback]);
}
