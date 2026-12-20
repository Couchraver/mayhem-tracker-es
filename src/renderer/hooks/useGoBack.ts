import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Back to whichever page came before, or to the match list when the app opened
// on this one and there is nothing to go back to
export function useGoBack(): () => void {
  const navigate = useNavigate();
  const { key } = useLocation();
  return useCallback(() => {
    if (key === "default") navigate("/");
    else navigate(-1);
  }, [navigate, key]);
}
