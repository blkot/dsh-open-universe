export const rowHeight = 39;
export function terminalText(c) {
  const lime = "#d3e77e",
    white = "#dae0ea",
    grey = "#8a95a4",
    mint = "#8adbad";
  function line(text, x, y, color = white, width = 880, size = rowHeight) {
    c.font = size + "px DshVT, monospace";
    c.fillStyle = color;
    c.fillText(text, x, y, width);
  }

  function prompt(user, command) {
    line("DeepSeek Harness  /  local terminal", 72, 81, grey);
    const who = user ? user + "@dsh" : "admin@dsh";

    const whoW = Math.min(c.measureText(who).width, 360);
    line(who, 72, 119, mint, 360);
    line("~", 72 + whoW + 12, 119, "#8ca8ef");
    line(
      "% dsh-universe " + command,
      72 + whoW + 52,
      119,
      white,
      Math.max(180, 828 - whoW),
    );
  }
  return { line, prompt, lime, white, grey, mint };
}
