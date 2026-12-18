import { mount } from "./story.js";
import { load } from "./data.js";
const id = "@local/dsh-open-universe";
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
      name: "open-universe",
      inject: ["sidebarRightTabs", "slots", "remote", "remote.session"],
      apply(ctx) {
        function Body() {
          const ref = R.useRef(null);
          R.useEffect(
            () =>
              mount(ref.current, (signal, progress) =>
                load(ctx.remote.session, signal, progress),
              ),
            [],
          );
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
        ctx.effect(
          () =>
            ctx.sidebarRightTabs.register({
              id,
              kind: "open-universe",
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
      },
    };
  },
});
