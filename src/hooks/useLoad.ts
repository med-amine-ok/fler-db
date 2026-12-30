import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../lib/data";

interface State<T> {
  load?: () => Promise<T>;
  tick?: number;
  data?: T;
  error?: string;
}

/** Runs `load` (wrap it in useCallback) and keeps its result, error and progress. */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({});
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setState({ load, tick, data }),
      (e) =>
        active &&
        setState((old) => ({
          load,
          tick,
          data: old.load === load ? old.data : undefined,
          error: errorMessage(e),
        })),
    );
    return () => {
      active = false;
    };
  }, [load, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const current = state.load === load ? state : {};
  return {
    data: current.data,
    error: current.error,
    refreshing: current.tick !== tick,
    reload,
  };
}
