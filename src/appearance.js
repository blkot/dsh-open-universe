// Independent streams keep a model's surface stable when its rank changes.
export function stream(seed, key) {
  let state = seed ?? 32813;
  for (const ch of key) state = Math.imul(state ^ ch.codePointAt(0), 16777619);
  return () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function flagText(model) {
  const name = model.split("/").pop().toLowerCase();
  for (const [pattern, label] of [
    [/^deepseek/, "DS"],
    [/^(gpt|chatgpt|o[134]\b)/, "GPT"],
    [/^claude/, "CL"],
    [/^gemini/, "GM"],
    [/^qwen/, "QW"],
    [/^mistral/, "MI"],
    [/^llama/, "LL"],
    [/^kimi/, "KM"],
    [/^grok/, "GK"],
    [/^glm/, "GLM"],
    [/^minimax/, "MM"],
  ])
    if (pattern.test(name)) return label;
  return (
    Array.from(name.replace(/[^\p{L}\p{N}]/gu, ""))
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}
