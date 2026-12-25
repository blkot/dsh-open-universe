import orbit from "./audio/orbit.mp3";
import click from "./audio/click.mp3";
import flick from "./audio/flick.mp3";
import foil from "./audio/foil.mp3";
import warp from "./audio/warp.mp3";

const key = "dsh-open-universe:muted";
const samples = { click, flick, foil, warp, orbit };

// One mix per mounted experience, including rescans and the lightweight view.
export function soundscape(root, host) {
  let ctx,
    master,
    music,
    filter,
    button,
    closed = false;
  let muted = false,
    visible = true,
    scene = "intro",
    lastRip = -1;
  const buffers = {},
    pending = new Map();
  const listeners = new AbortController();
  const { signal } = listeners;
  try {
    muted = localStorage.getItem(key) === "1";
  } catch {}
  const audible = () => !closed && !muted && visible && !document.hidden;
  function mix() {
    if (!ctx || closed) return;
    const quiet = scene === "intro" || scene === "terminal";
    music.gain.setTargetAtTime(
      quiet ? 0.14 : scene === "pack" ? 0.18 : scene === "poster" ? 0.24 : 0.32,
      ctx.currentTime,
      0.45,
    );
    filter.frequency.setTargetAtTime(
      quiet ? 860 : scene === "poster" ? 3600 : 13500,
      ctx.currentTime,
      0.58,
    );
  }
  function sync() {
    if (!ctx || closed) return;
    if (audible()) {
      ctx.resume().catch(() => {});
      master.gain.setTargetAtTime(1, ctx.currentTime, 0.04);
    } else {
      pending.clear();
      master.gain.value = 0;
      ctx.suspend().catch(() => {});
    }
  }
  function unlock() {
    if (!audible() || !window.AudioContext) return;
    if (ctx) {
      if (ctx.state === "suspended") sync();
      return;
    }
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
      music = ctx.createGain();
      filter = ctx.createBiquadFilter();
      filter.connect(music).connect(master);
      music.gain.value = 0;
      mix();
      sync();
      for (const [name, bytes] of Object.entries(samples)) {
        // decodeAudioData transfers its input. Preserve the bundled bytes for reopening.
        ctx
          .decodeAudioData(bytes.slice().buffer)
          .then((buffer) => {
            if (closed) return;
            buffers[name] = buffer;
            const queued = pending.get(name);
            pending.delete(name);
            if (queued && performance.now() < queued.until)
              play(name, ...queued.args);
            if (name === "orbit") {
              const track = ctx.createBufferSource();
              track.buffer = buffer;
              track.loop = true;
              track.connect(filter);
              track.start();
            }
          })
          .catch(() => {});
      }
    } catch {
      ctx?.close().catch(() => {});
      ctx = null;
    }
  }
  function play(name, volume, rate = 1, offset = 0, duration) {
    if (!audible() || !ctx) return;
    // Cached reports may reach Enter before the first interaction unlocks audio.
    if (!buffers[name]) {
      pending.set(name, {
        until: performance.now() + (name === "warp" ? 450 : 120),
        args: [volume, rate, offset, duration],
      });
      return;
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffers[name];
    source.playbackRate.value = rate;
    source.connect(gain).connect(master);
    const t = ctx.currentTime;
    gain.gain.value = volume;
    if (duration) {
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.005);
      gain.gain.setTargetAtTime(0, t + duration * 0.6, 0.012);
      source.start(t, offset, duration * rate);
    } else source.start(t, offset);
  }
  function bells(notes) {
    if (!ctx || !audible()) return;
    notes.forEach((frequency, i) => {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + i * 0.093;
      tone.frequency.value = frequency;
      tone.connect(gain).connect(master);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.035, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.92);
      tone.start(t);
      tone.stop(t + 0.94);
    });
  }
  function cue(name) {
    if (name === "tear") play("foil", 0.85, 1.22, 0.52);
    if (name === "flip") play("flick", 0.95);
    if (name === "foil") bells([587.33, 880, 1108.73, 1318.51, 1760]);
    if (name === "ready") bells([440, 659.25]);
    if (name === "focus") play("warp", 0.73, 2.25);
    if (name === "drag" && ctx && ctx.currentTime - lastRip > 0.072) {
      lastRip = ctx.currentTime;
      play(
        "foil",
        0.55,
        0.94 + Math.random() * 0.2,
        Math.random() * 1.15,
        0.12,
      );
    }
  }
  function chapter(next) {
    if (scene === next) return;
    scene = next;
    mix();
    if (next === "poster") bells([293.66, 440, 554.37, 659.25]);
    else if (next === "pack") bells([220, 329.63, 440]);
    else if (next === "map" || next === "terminal") play("warp", 1.7);
    else if (next === "ranking" || next === "measure") bells([554.37, 880]);
    else if (next !== "intro") play("warp", 1.12, 1.55);
  }
  function attach() {
    scene = "intro";
    mix();
    if (!window.AudioContext) return;
    button = document.createElement("button");
    button.type = "button";
    button.id = "sound";
    button.style.cssText =
      "display:grid;place-items:center;width:34px;height:34px;padding:0;border:1px solid #b4d8ff38;border-radius:9px;background:#101b2799;color:#c2d3df;pointer-events:auto";
    function paint() {
      button.title = muted ? "开启声音" : "静音";
      button.setAttribute("aria-label", button.title);
      button.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="${muted ? "M16 10l5 5m0-5-5 5" : "M16 8q4 4 0 8m3-11q7 7 0 14"}"/></svg>`;
    }
    paint();
    button.onclick = () => {
      muted = !muted;
      try {
        localStorage.setItem(key, muted ? "1" : "0");
      } catch {}
      paint();
      unlock();
      sync();
      if (!muted) bells([659.25]);
    };
    root.querySelector("header").append(button);
  }
  root.addEventListener(
    "pointerdown",
    (e) => {
      if (!button?.contains(e.target)) unlock();
    },
    { capture: true, signal },
  );
  root.addEventListener(
    "keydown",
    (e) => {
      if (
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        button?.contains(e.target)
      )
        return;
      unlock();
      if (e.key === "Enter" || e.key === "ArrowRight") play("click", 0.18);
    },
    { capture: true, signal },
  );
  root.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("button") && !button?.contains(e.target))
        play("click", 0.22);
    },
    { capture: true, signal },
  );
  document.addEventListener("visibilitychange", sync, { signal });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(host);
  return {
    attach,
    chapter,
    cue,
    dispose() {
      closed = true;
      listeners.abort();
      observer.disconnect();
      ctx?.close().catch(() => {});
    },
  };
}
