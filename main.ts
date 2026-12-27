// The Four-Minute Lighthouse: series-so-far entry for make.fun.
// Reads entry.txt from this file's own directory, validates it against the
// competition's gate (1 to 1000 characters, not whitespace-only), and writes
// the accepted line plus a single trailing newline to /output/entry.txt
// (or $MAKEFUN_OUTPUT_DIR when set, for local runs).
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const CAP = 1000;

function fail(msg: string): never {
  console.error("entry gate: " + msg);
  process.exit(1);
}

// Own directory, resolved against the process cwd. This works for both
// `node main.ts` (relative argv, as the README runs it) and an absolute
// path; the file must be a regular file or the path is useless.
function ownDir(): string {
  const argv = resolve(process.argv[1]);
  const st = statSync(argv, { throwIfNoEntry: true });
  if (!st.isFile()) fail("argv[1] is not a file: " + argv);
  return dirname(argv);
}

function readLine(dir: string): string {
  const p = join(dir, "entry.txt");
  if (!existsSync(p)) fail("entry.txt is missing from " + dir);
  const raw = readFileSync(p, "utf8");
  // A leading UTF-8 BOM would otherwise count as one of the 1000 characters
  // and would not be what the gate sees.
  const clean = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const line = clean.replace(/\n+$/, "");
  if (line.trim().length === 0) fail("entry is whitespace only");
  const bytes = Buffer.byteLength(line, "utf8");
  if (bytes > CAP) fail("entry is " + bytes + " bytes, over the cap of " + CAP);
  const words = line.split(/\s+/).filter(Boolean).length;
  console.log("entry accepted: " + bytes + " bytes, " + words + " words, cap headroom " + (CAP - bytes));
  return line;
}

function outDir(): string {
  const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

function verify(outFile: string, line: string): void {
  // Read the file back so a silent write failure cannot pass the run.
  const written = readFileSync(outFile, "utf8").replace(/\n+$/, "");
  if (written !== line) fail("output did not match the accepted entry");
}

function main(): void {
  const line = readLine(ownDir());
  const out = join(outDir(), "entry.txt");
  writeFileSync(out, line + "\n", "utf8");
  verify(out, line);
  console.log("wrote " + out);
}

main();
