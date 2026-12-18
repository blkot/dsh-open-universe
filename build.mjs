import { build } from "esbuild";
await build({
  entryPoints: ["src/plugin.js"],
  bundle: true,
  loader: { ".css": "text" },
  outfile: "client.js",
});
