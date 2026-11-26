export const CAMPAIGN_JOURNEY_SERVER_TIMEOUT_MS = 14_000;
// Allow time for the server's fallback response to cross the network.
export const CAMPAIGN_JOURNEY_CLIENT_TIMEOUT_MS = 16_000;

/** One deadline covers authorization and provider work, including providers
 * that ignore abort. Callers must check the signal before starting a new step. */
export function requestDeadline(parent: AbortSignal, milliseconds: number) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  parent.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, Math.max(0, milliseconds));
  if (parent.aborted || milliseconds <= 0) abort();
  const signal = controller.signal;
  return {
    signal,
    check() { if (signal.aborted) throw new Error("request interrupted"); },
    run<T>(work: () => Promise<T>): Promise<T> {
      if (signal.aborted) return Promise.reject(new Error("request interrupted"));
      return new Promise<T>((resolve, reject) => {
        const cancelled = () => reject(new Error("request interrupted"));
        signal.addEventListener("abort", cancelled, { once: true });
        Promise.resolve().then(() => { if (signal.aborted) throw new Error("request interrupted"); return work(); })
          .then(resolve, reject).finally(() => signal.removeEventListener("abort", cancelled));
      });
    },
    close() { clearTimeout(timer); parent.removeEventListener("abort", abort); abort(); },
  };
}
