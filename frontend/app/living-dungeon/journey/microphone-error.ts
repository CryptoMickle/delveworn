export type MicrophoneStartupIssue = "permission" | "restricted" | "missing" | "busy" | "device" | "audio" | "unsupported" | "interrupted" | "unavailable";
export type MicrophoneStartupStage = "microphone" | "audio";
export type MicrophoneStartupFailure = { issue: MicrophoneStartupIssue; message: string };

const messages: Record<MicrophoneStartupIssue, string> = {
  permission: "Microphone access was not allowed. Allow it for this site, then try again, or choose Write.",
  restricted: "This browser blocked microphone access. Open Living Dungeon in Safari or Chrome, or choose Write.",
  missing: "No microphone was found. Connect one, then try again, or choose Write.",
  busy: "The microphone is unavailable. Check that another app is not using it, then try again, or choose Write.",
  device: "The microphone could not use these audio settings. Try voice play again, or choose Write.",
  audio: "Audio could not start. Try voice play again, or choose Write.",
  unsupported: "This browser cannot use voice play. Open Living Dungeon in Safari or Chrome, or choose Write.",
  interrupted: "Starting the microphone was interrupted. Try voice play again, or choose Write.",
  unavailable: "The microphone could not start. Try voice play again, or choose Write.",
};

/** Preserve the failing stage; playback restrictions are not microphone denial. */
export class MicrophoneStartupError extends Error {
  constructor(readonly issue: MicrophoneStartupIssue) {
    super(messages[issue]);
    this.name = "MicrophoneStartupError";
  }
}

export function microphoneStartupFailure(error: unknown, stage: MicrophoneStartupStage = "microphone"): MicrophoneStartupFailure {
  if (error instanceof MicrophoneStartupError) return { issue: error.issue, message: error.message };
  const name = error && typeof error === "object" && "name" in error ? error.name : "";
  const issue: MicrophoneStartupIssue = stage === "audio" ? "audio"
    : name === "NotAllowedError" || name === "PermissionDeniedError" ? "permission"
    : name === "SecurityError" ? "restricted"
    : name === "NotFoundError" || name === "DevicesNotFoundError" ? "missing"
    : name === "NotReadableError" || name === "TrackStartError" ? "busy"
    : name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError" ? "device"
    : name === "AbortError" ? "interrupted"
    : "unavailable";
  return { issue, message: messages[issue] };
}

export function microphoneStartupError(error: unknown, stage: MicrophoneStartupStage): MicrophoneStartupError {
  return error instanceof MicrophoneStartupError ? error : new MicrophoneStartupError(microphoneStartupFailure(error, stage).issue);
}
