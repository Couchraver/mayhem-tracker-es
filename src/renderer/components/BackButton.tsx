import { useGoBack } from "../hooks/useGoBack";

// Out of a page that was opened from another, back to that one
export default function BackButton({ fallback }: { fallback?: string }) {
  const goBack = useGoBack(fallback);
  return (
    <button onClick={goBack} className="btn quiet">
      <span aria-hidden>←</span>
      <span>Back</span>
    </button>
  );
}
