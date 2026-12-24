// Runs once when the site starts: the hearing model takes some fifteen seconds to open, so it is opened before anybody presses the microphone.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { wakeEar } = await import("./lib/ear"); setTimeout(wakeEar, 1500);
}
