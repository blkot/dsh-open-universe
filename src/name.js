export const MAX_NAME_LENGTH = 20;

export function normalizeName(value) {
  const name = String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
  return name && name.toLowerCase() !== "admin" ? name : "";
}

export function accountText(account) {
  if (!account) return "";
  const name = account.name ? String(account.name) : "";
  const id = account.id ? String(account.id) : "";
  if (name && id && name !== id) return name + " · ID " + id;
  return name || (id ? "ID " + id : "");
}

export function accountSuggestion(account) {
  if (!account) return "";
  return account.name ? String(account.name) : account.id ? String(account.id) : "";
}

export const USER_STORAGE_KEY = "dsh-open-universe:user";

export function readStoredName() {
  try {
    return normalizeName(globalThis.localStorage?.getItem(USER_STORAGE_KEY));
  } catch {
    return "";
  }
}

export function storeName(value) {
  const name = normalizeName(value);
  try {
    if (name) globalThis.localStorage?.setItem(USER_STORAGE_KEY, name);
    else globalThis.localStorage?.removeItem(USER_STORAGE_KEY);
  } catch {
    // Storage may be unavailable (private mode, restricted webview); the name still works per session.
  }
}

const dialogStyles = `
.name-backdrop {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 24px;
  box-sizing: border-box;
  background: rgba(2, 5, 15, 0.78);
  backdrop-filter: blur(4px);
  color: #e9f6e3;
  font: 14px/1.6 system-ui, sans-serif;
}
.name-dialog {
  width: min(92%, 440px);
  padding: 26px 24px 20px;
  box-sizing: border-box;
  border: 1px solid #5cff87aa;
  border-radius: 12px;
  background:
    repeating-linear-gradient(
      to bottom,
      #0000 0 2px,
      #00000030 2px 3px
    ),
    linear-gradient(165deg, #0d2118f7, #050c0af7);
  box-shadow: 0 24px 70px #000c, 0 0 34px #5cff8720;
}
.name-dialog small {
  display: block;
  color: #8adbad;
  font: 600 11px/1.4 DshVT, ui-monospace, monospace;
  letter-spacing: 2px;
}
.name-dialog h1 {
  margin: 6px 0 4px;
  color: #e9f6e3;
  font-size: 23px;
  line-height: 1.25;
}
.name-dialog p {
  margin: 0 0 14px;
  color: #9fb7a6;
  font-size: 12px;
}
.name-dialog input {
  width: 100%;
  box-sizing: border-box;
  height: 44px;
  padding: 0 13px;
  border: 1px solid #5cff87aa;
  border-radius: 6px;
  outline: none;
  background: #06100d;
  color: #d8ffc9;
  font: 600 16px/1 system-ui, sans-serif;
}
.name-dialog input:focus {
  border-color: #d6ff8e;
  box-shadow: 0 0 0 3px #d6ff8e1f, 0 0 16px #5cff8730;
}
.name-dialog input::placeholder {
  color: #648070;
  font-weight: 400;
}
.name-dialog .name-hint {
  min-height: 18px;
  margin: 8px 0 14px;
  color: #8adbad;
  font-size: 11px;
  overflow-wrap: anywhere;
}
.name-dialog .name-row {
  display: flex;
  gap: 8px;
}
.name-dialog button {
  flex: 1;
  height: 40px;
  border: 1px solid #5cff8766;
  border-radius: 6px;
  background: #0d2018;
  color: #d8ffc9;
  cursor: pointer;
  font: 600 13px system-ui, sans-serif;
}
.name-dialog button:hover {
  background: #173227;
}
.name-dialog button[type="submit"] {
  border-color: #e4ff9d;
  background: linear-gradient(#d6e6a7, #adc27c);
  color: #10170e;
}
.name-dialog button[type="submit"]:hover {
  filter: brightness(1.06);
}
`;

export function openNameDialog(container, options = {}) {
  const {
    current = "",
    account = null,
    accountPromise = null,
    initial = false,
    onSave,
    onCancel,
  } = options;
  const backdrop = document.createElement("div");
  backdrop.className = "name-backdrop";
  backdrop.innerHTML = `<style>${dialogStyles}</style><form class="name-dialog" autocomplete="off">
    <small>DSH/UNIX  ::  ${initial ? "LOGIN" : "ACCOUNT"}</small>
    <h1>${initial ? "先认识一下你" : "修改用户名"}</h1>
    <p>输入你的名字（支持中文 / English），它会出现在旅程、卡片和年度星图上。</p>
    <input name="user" type="text" maxlength="${MAX_NAME_LENGTH}" placeholder="你的名字" aria-label="用户名" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div class="name-hint"></div>
    <div class="name-row">
      <button type="submit">${initial ? "开始探索" : "保存"}</button>
      <button type="button" data-admin>使用 admin</button>
      ${initial ? "" : '<button type="button" data-cancel>取消</button>'}
    </div>
  </form>`;
  container.append(backdrop);
  const form = backdrop.querySelector("form");
  const input = backdrop.querySelector("input");
  const hint = backdrop.querySelector(".name-hint");
  input.value = current;
  const baseHint = initial
    ? "不填或使用 admin 将按默认用户继续，且不会出现在后续旅程、卡片与星图中。"
    : "留空或使用 admin 会隐藏署名。";
  hint.textContent = baseHint;
  let touched = input.value !== "";
  let accountApplied = false;
  function applyAccount(info) {
    if (accountApplied || !info) return;
    accountApplied = true;
    const text = accountText(info);
    if (!text) return;
    hint.textContent = "DSH 账号：" + text + " · 可直接使用或修改。";
    if (!touched && !input.value) {
      const suggestion = accountSuggestion(info);
      if (suggestion) input.value = suggestion;
    }
  }
  if (account) applyAccount(account);
  if (accountPromise) accountPromise.then((info) => { if (info) applyAccount(info); });
  input.addEventListener("input", () => { touched = true; });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.isComposing) event.preventDefault();
  });
  const cleanup = () => {
    backdrop.remove();
    form.removeEventListener("submit", submit);
    document.removeEventListener("keydown", onKey);
  };
  function submit(event) {
    event.preventDefault();
    const name = normalizeName(input.value);
    cleanup();
    onSave?.(name);
  }
  function onKey(event) {
    if (event.key === "Escape" && onCancel) {
      cleanup();
      onCancel();
    }
  }
  form.addEventListener("submit", submit);
  if (onCancel) document.addEventListener("keydown", onKey);
  backdrop.querySelector("[data-admin]").addEventListener("click", () => {
    cleanup();
    onSave?.("");
  });
  const cancel = backdrop.querySelector("[data-cancel]");
  if (cancel)
    cancel.addEventListener("click", () => {
      cleanup();
      onCancel?.();
    });
  requestAnimationFrame(() => input.focus({ preventScroll: true }));
  return cleanup;
}
