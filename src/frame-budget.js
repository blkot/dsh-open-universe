// Deadlines are independent of monitor frequency. Never replay missed frames.
export function frameBudget() {
  let deadline = 0,
    previous = 0,
    rate = 0,
    pressure = 0,
    spare = 0,
    scale = 1;
  return {
    reset() {
      deadline = previous = rate = pressure = spare = 0;
    },
    get scale() {
      return scale;
    },
    due(now, fps) {
      const elapsed = now - previous;
      previous = now;
      if (rate !== fps) {
        rate = fps;
        deadline = now;
      }
      if (now + 0.8 < deadline) return false;
      const step = 1000 / fps;
      deadline = now - deadline >= step ? now + step : deadline + step;
      // Only count sustained slow animation callbacks. Intentional idle caps
      // must not lower quality or trigger repeated resolution switches.
      if (fps >= 30 && elapsed > 0 && elapsed < 150) {
        pressure =
          elapsed > 42 ? pressure + elapsed : Math.max(0, pressure - elapsed);
        spare = elapsed < 21 ? spare + step : 0;
        if (pressure > 1300) {
          scale = Math.max(0.7, scale - 0.15);
          pressure = 0;
        }
        if (spare > 6500) {
          scale = Math.min(1, scale + 0.15);
          spare = 0;
        }
      }
      return true;
    },
  };
}
