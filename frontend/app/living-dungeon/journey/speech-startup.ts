/** Bound provider promises even when the transport ignores cancellation. */
export function awaitSpeech<T>(work: Promise<T>, signal: AbortSignal, discard?: (value: T) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new Error('aborted'));
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    void work.then(value => {
      signal.removeEventListener('abort', abort);
      if (signal.aborted) discard?.(value); else resolve(value);
    }, error => {
      signal.removeEventListener('abort', abort);
      reject(error);
    });
  });
}

/** Retry only a PCM request that has produced no audio. Both attempts share
 * the caller's overall deadline, and each attempt reserves speech capacity. */
export async function openPcmSpeech(connect: (signal: AbortSignal) => Promise<Response>, parent: AbortSignal, options: {
  startupMs: number;
  authorizeRetry: () => Promise<void>;
  onAttempt: () => void;
  onPhase: (phase: 'headers' | 'first_audio') => void;
}): Promise<Response> {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (parent.aborted) throw new Error('aborted');
    if (attempt) await options.authorizeRetry();
    if (parent.aborted) throw new Error('aborted');
    const controller = new AbortController(), abort = () => controller.abort();
    parent.addEventListener('abort', abort, { once: true });
    let timedOut = false, handedOff = false, reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const cancelReader = () => { void reader?.cancel().catch(() => {}); };
    controller.signal.addEventListener('abort', cancelReader, { once: true });
    const timer = attempt === 0 ? setTimeout(() => { timedOut = true; abort(); }, options.startupMs) : undefined;
    const cleanup = () => {
      clearTimeout(timer);
      parent.removeEventListener('abort', abort);
      controller.abort();
      controller.signal.removeEventListener('abort', cancelReader);
    };
    try {
      options.onAttempt(); options.onPhase('headers');
      const response = await awaitSpeech(connect(controller.signal), controller.signal, late => { void late.body?.cancel().catch(() => {}); });
      const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (!response.ok || !['audio/pcm', 'application/octet-stream'].includes(type ?? '') || !response.body) {
        void response.body?.cancel().catch(() => {});
        return response;
      }
      reader = response.body.getReader(); options.onPhase('first_audio');
      let first: ReadableStreamReadResult<Uint8Array>;
      do { first = await awaitSpeech(reader.read(), controller.signal); } while (!first.done && !first.value?.byteLength);
      if (first.done) throw new Error('empty audio');
      clearTimeout(timer);
      const stream = new ReadableStream<Uint8Array>({
        start(output) { output.enqueue(first.value!); },
        async pull(output) {
          try {
            const part = await awaitSpeech(reader!.read(), controller.signal);
            if (part.done) { output.close(); cleanup(); } else output.enqueue(part.value);
          } catch (error) { output.error(error); cleanup(); }
        },
        cancel() { cleanup(); },
      });
      handedOff = true;
      return new Response(stream, { status: response.status, headers: response.headers });
    } catch (error) {
      if (attempt !== 0 || !timedOut || parent.aborted) throw error;
    } finally {
      if (!handedOff) cleanup();
    }
  }
  throw new Error('speech unavailable');
}
