import path from "node:path";
import { fileURLToPath } from "node:url";
import CopyWebpackPlugin from "copy-webpack-plugin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default [
  // Node-targeted bundle for task/CLI code
  {
    name: "node-tasks",
    mode: "production",
    target: "node",
    entry: {
      index: "./module/index.ts",
    },
    output: {
      filename: "[name].js",
      path: path.resolve(__dirname, "dist"),
    },
    resolve: { extensions: [".ts", ".js"] },
    module: { rules: [{ test: /\.ts$/, use: "ts-loader" }] },
    devServer: {
      static: [
        { directory: path.resolve(__dirname, "dist") },
        { directory: path.resolve(__dirname, "public") },
      ],
      host: "0.0.0.0",
      port: 8080,
      allowedHosts: "all",
      compress: true,
    },
  },
  // Web-targeted bundle for dashboard UI
  {
    name: "web-dashboard",
    mode: "production",
    target: "web",
    entry: {
      dashboard: "./module/dashboard/dashboard.ts",
    },
    output: {
      filename: "[name].js",
      path: path.resolve(__dirname, "dist"),
    },
    resolve: { extensions: [".ts", ".js"] },
    module: { rules: [{ test: /\.ts$/, use: "ts-loader" }] },
    plugins: [
      new CopyWebpackPlugin({
        patterns: [
          {
            from: path.resolve(__dirname, "module/dashboard/dashboard.html"),
            to: path.resolve(__dirname, "dist/dashboard.html"),
          },
          {
            from: path.resolve(__dirname, "module/dashboard/dashboard.css"),
            to: path.resolve(__dirname, "dist/dashboard.css"),
          },
          {
            from: path.resolve(
              __dirname,
              "public/.well-known/appspecific/com.chrome.devtools.json"
            ),
            to: path.resolve(
              __dirname,
              "dist/.well-known/appspecific/com.chrome.devtools.json"
            ),
          },
        ],
      }),
    ],
  },
];
