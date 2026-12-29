const id = "dsh-open-universe";
const panel = "open-universe";
window.__ModuleLoader__.load({
  id,
  factory(require) {
    const R = require("react");
    function Planet({ size = 20, className }) {
      return R.createElement(
        "svg",
        {
          width: size,
          height: size,
          className,
          viewBox: "0 0 48 48",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 3,
        },
        R.createElement("circle", { cx: 24, cy: 24, r: 14 }),
        R.createElement("ellipse", {
          cx: 24,
          cy: 24,
          rx: 24,
          ry: 6,
          transform: "rotate(-30 24 24)",
        }),
      );
    }
    return {
      name: id,
      inject: ["sidebarRightTabs", "slots", "remote", "remote.session"],
      apply(ctx) {
        async function fetchAccount() {
          let account = ctx.remote && ctx.remote.account;
          for (let i = 0; !account && i < 20; i++) {
            await new Promise((resolve) => setTimeout(resolve, 100));
            account = ctx.remote && ctx.remote.account;
          }
          if (!account || typeof account.getProfile !== "function") return null;
          try {
            const result = await account.getProfile({
              version: "0.1.3",
              locale:
                typeof navigator !== "undefined"
                  ? navigator.language || "zh-CN"
                  : "zh-CN",
              timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
            });
            if (
              !result ||
              !result.ok ||
              !result.value ||
              result.value.status !== "ready"
            )
              return null;
            const profile = result.value.value || {};
            if (!profile.id && !profile.name) return null;
            return { id: profile.id ?? null, name: profile.name ?? null };
          } catch {
            return null;
          }
        }
        function Body() {
          const ref = R.useRef(null);
          R.useEffect(() => {
            // esbuild bundles these imports locally. Keep the registration path
            // free of scene, texture and sound initializers until the pane opens.
            let cancelled = false,
              dispose;
            const target = ref.current;
            Promise.all([import("./story.js"), import("./cache.js")])
              .then(([{ mount }, { snapshot }]) => {
                if (cancelled) return;
                dispose = mount(
                  target,
                  (signal, progress, force) =>
                    snapshot(ctx.remote.session, signal, progress, force),
                  fetchAccount,
                );
              })
              .catch((error) => {
                if (cancelled) return;
                console.error("Universe startup failed", error);
                target.textContent = "年度宇宙加载失败，请重新打开插件。";
              });
            return () => {
              cancelled = true;
              dispose?.();
            };
          }, []);
          return R.createElement("div", {
            ref,
            style: {
              width: "100%",
              height: "100%",
              minHeight: 0,
              overflow: "hidden",
            },
          });
        }
        // Retained for DSH versions that predate the global panel navigation.
        ctx.effect(
          () =>
            ctx.sidebarRightTabs.register({
              id,
              kind: panel,
              title: () => "年度宇宙",
              guide: [
                {
                  id: "universe",
                  order: 25,
                  title: () => "年度宇宙",
                  description: () => "回顾模型与 Token 用量，开启年度卡包",
                  icon: Planet,
                },
              ],
            }),
          "universe: guide",
        );
        ctx.effect(
          () =>
            ctx.slots.inject("sidebar.right.pane.tab", () =>
              ctx.slots.register(
                { name: "sidebar.right.pane.tab", key: id },
                Body,
              ),
            ),
          "universe: tab",
        );
        // DSH 0.3 left-sidebar entry, above the workspace/session search region.
        ctx.effect(
          () =>
            ctx.slots.inject("main", () =>
              ctx.slots.register({ name: "main", key: panel }, Body),
            ),
          "universe: main panel",
        );
        ctx.effect(
          () =>
            ctx.slots.inject("sidebar.panellist", () =>
              ctx.slots.register(
                {
                  name: "sidebar.panellist",
                  id: panel,
                  order: 20,
                  label: () => "年度宇宙",
                },
                Planet,
              ),
            ),
          "universe: sidebar entry",
        );
      },
    };
  },
});
