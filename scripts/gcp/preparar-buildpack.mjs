import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, cp, mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

// Cloud Build usa Buildpacks en los pushes a main. El Dockerfile instala djxl
// con apt. Aquí se extrae el ejecutable estático del lanzamiento oficial.
const release = "v0.13.0";
const builds = {
  x64: { arch: "x86_64", sha256: "637599dae477dbb4e6d6ee71b0554e8a65c20dc25fd2892cf2bebb935d54d527" },
  arm64: { arch: "aarch64", sha256: "387ccda06301ebda7128c33dc2cce39962cf978eca5ddb6fb288775fc53ee2fc" },
};
const build = builds[process.arch];
if (process.platform !== "linux" || !build) throw new Error("El códec de Cloud Run requiere Linux x64 o arm64.");

const root = new URL("../../", import.meta.url);
const standalone = new URL(".next/standalone/", root);
const bin = new URL("bin/", standalone);
const response = await fetch(`https://github.com/libjxl/libjxl/releases/download/${release}/jxl-linux-${build.arch}-static.tar.lz`, {
  signal: AbortSignal.timeout(60_000),
});
if (!response.ok) throw new Error(`No se pudo descargar djxl (${response.status}).`);
const bytes = Buffer.from(await response.arrayBuffer());
if (createHash("sha256").update(bytes).digest("hex") !== build.sha256) throw new Error("La descarga de djxl no coincide con el SHA-256 esperado.");

const tmp = await mkdtemp(path.join(tmpdir(), "arte-buildpack-"));
const run = promisify(execFile);
try {
  const archive = path.join(tmp, "jpeg-xl.tar.lz");
  await writeFile(archive, bytes);
  await run("tar", ["-I", "xz --format=lzip", "-xf", archive, "-C", tmp, "--wildcards", "tools/djxl", "LICENSE.*"]);
  await mkdir(bin, { recursive: true });
  await copyFile(path.join(tmp, "tools/djxl"), new URL("djxl", bin));
  const licenses = (await readdir(tmp)).filter((name) => name.startsWith("LICENSE."));
  await Promise.all(licenses.map((license) => copyFile(path.join(tmp, license), new URL(license, bin))));
} finally {
  await rm(tmp, { recursive: true, force: true });
}

await Promise.all([
  cp(new URL("public/", root), new URL("public/", standalone), { recursive: true }),
  cp(new URL("medios-teselas/", root), new URL("medios-teselas/", standalone), { recursive: true }),
  cp(new URL(".next/static/", root), new URL(".next/static/", standalone), { recursive: true }),
  copyFile(new URL("../arranque.mjs", import.meta.url), new URL("arranque.mjs", standalone)),
]);
