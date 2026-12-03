// Punto de arranque que espera el activador de Cloud Build.
import path from "node:path";
import { fileURLToPath } from "node:url";

const standalone = new URL("../.next/standalone/", import.meta.url);
process.chdir(fileURLToPath(standalone));
process.env.HOSTNAME = "0.0.0.0";
process.env.PATH = [fileURLToPath(new URL("bin/", standalone)), process.env.PATH].filter(Boolean).join(path.delimiter);
await import(new URL("arranque.mjs", standalone));
