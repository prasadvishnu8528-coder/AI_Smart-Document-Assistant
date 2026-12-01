import { useCallback, useState } from "react";

/** Wraps an async call with loading + error state. */
export function useAsync() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (fn) => {
    setLoading(true);
    setError("");
    try { return await fn(); }
    catch (e) { setError(e.message || "Something went wrong."); return undefined; }
    finally { setLoading(false); }
  }, []);
  return { loading, error, run, setError };
}
