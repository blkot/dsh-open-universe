import { build } from "esbuild";
await build({
  entryPoints: ["src/plugin.js"],
  bundle: true,
  loader: { ".css": "text", ".webp": "dataurl", ".woff2": "dataurl" },
  minify: true,
  supported: { "template-literal": false },
  banner: { js: "/* Three.js r178 | MIT | see THREE-LICENSE.txt */" },
  outfile: "client.js",
});
