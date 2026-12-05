// Lets plain Node load the app's TypeScript files from src/, with no library:
// "@/x" means src/x, an import with no extension gets ".ts", and .ts files load as ES modules.
// Node itself removes the types (Node 22.18 or later).
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SRC = new URL("../../src/", import.meta.url);

export async function resolve(specifier, context, next) {
  let spec = specifier;
  if (spec.startsWith("@/")) spec = new URL(spec.slice(2), SRC).href;
  const isPath = spec.startsWith("./") || spec.startsWith("../") || spec.startsWith("file:");
  if (isPath && !/\.[cm]?[jt]s$/.test(spec)) {
    const url = new URL(spec + ".ts", context.parentURL);
    if (existsSync(fileURLToPath(url))) return next(url.href, context);
  }
  return next(spec, context);
}

export async function load(url, context, next) {
  if (url.startsWith(SRC.href) && url.endsWith(".ts")) return next(url, { ...context, format: "module-typescript" });
  return next(url, context);
}
