/** Set while something with a picture of its own fills the screen, so the background behind it can rest. */
export const stage = { taken: false };

export function takeStage(taken) {
  if (taken === stage.taken) return;
  stage.taken = taken;
  document.documentElement.toggleAttribute('data-stage', taken);
}
