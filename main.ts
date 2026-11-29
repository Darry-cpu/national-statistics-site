// Atlas of Nations, handed in: this program stages the site for the judge.
//
// The site itself is the static files under app/ (opened at app/index.html)
// plus the screenshots/ captures of it running. Nothing here fetches anything
// over the network. The program copies both folders into the hand-in
// directory — MAKEFUN_OUTPUT_DIR when set, /output otherwise — then asks the
// vendored make.fun library to write the dossier.json the judge reads from
// that copy. The library's own copy is the authority on the dossier's bytes,
// so this file only stages files and passes the limits along; it never
// invents dossier text.
//
// When the library refuses the entry, the program says why in full: it
// re-audits the staged copy itself (every rule the library enforces, not
// just the first one it tripped on), prints each problem, and exits 1
// without a dossier.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_PATH_MAX_BYTES,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-frontend.ts';

// The hand-in limits for this bounty: the text budget shapes the dossier's
// bytes; the rest only refuse an entry the scorer would refuse.
const HAND_IN_LIMITS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- auditing the staged copy ----------------------------------------------

const pretty = (n: number): string => n.toLocaleString('en-US');

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

function leadingBytes(path: string, count: number): Buffer {
  const fd = openSync(path, 'r');
  const buf = Buffer.alloc(count);
  try {
    readSync(fd, buf, 0, count, 0);
  } finally {
    closeSync(fd);
  }
  return buf;
}

function looksPng(head: Buffer): boolean {
  return PNG_MAGIC.every((b, i) => head[i] === b);
}

function looksJpeg(head: Buffer): boolean {
  return JPEG_MAGIC.every((b, i) => head[i] === b);
}

interface TreeTally {
  entries: number;
  bytes: number;
  indexBytes: number | null;
  entriesFlagged: boolean;
  bytesFlagged: boolean;
  problems: string[];
}

function walkTree(dir: string, rel: string, limits: DossierCaps, tally: TreeTally): void {
  let children;
  try {
    children = readdirSync(dir, { withFileTypes: true });
  } catch {
    tally.problems.push(`dossier: app/${rel === '' ? '' : `${rel}/`} cannot be read`);
    return;
  }
  for (const child of children) {
    const childRel = rel === '' ? child.name : `${rel}/${child.name}`;
    const childPath = join(dir, child.name);
    const pathBytes = Buffer.byteLength(childRel);
    if (pathBytes > APP_PATH_MAX_BYTES) {
      tally.problems.push(`dossier cap: app/${childRel} is a path of ${pretty(pathBytes)} bytes (max ${pretty(APP_PATH_MAX_BYTES)})`);
    }
    tally.entries += 1;
    const maxEntries = limits.app_max_files ?? Infinity;
    if (!tally.entriesFlagged && tally.entries > maxEntries) {
      tally.entriesFlagged = true;
      tally.problems.push(`dossier cap: app/ has more than ${pretty(maxEntries)} files and directories`);
    }
    let info;
    try {
      info = lstatSync(childPath);
    } catch {
      tally.problems.push(`dossier: app/${childRel} cannot be read`);
      continue;
    }
    if (info.isDirectory()) {
      walkTree(childPath, childRel, limits, tally);
    } else if (info.isFile()) {
      tally.bytes += info.size;
      const maxBytes = limits.app_max_bytes ?? Infinity;
      if (!tally.bytesFlagged && tally.bytes > maxBytes) {
        tally.bytesFlagged = true;
        tally.problems.push(`dossier cap: app/'s files come to more than ${pretty(maxBytes)} bytes`);
      }
      if (childRel === INDEX_HTML) tally.indexBytes = info.size;
    } else {
      tally.problems.push(`dossier: app/${childRel} is a symbolic link or special file (app/ holds plain files and directories only)`);
    }
  }
}

function auditApp(outDir: string, limits: DossierCaps): string[] {
  const appDir = join(outDir, 'app');
  let root;
  try {
    root = lstatSync(appDir);
  } catch {
    return ['dossier: app/ is missing or not a directory (the site is a directory of static files, its index.html at its root)'];
  }
  if (!root.isDirectory()) {
    return ['dossier: app/ is missing or not a directory (the site is a directory of static files, its index.html at its root)'];
  }
  const tally: TreeTally = {
    entries: 0,
    bytes: 0,
    indexBytes: null,
    entriesFlagged: false,
    bytesFlagged: false,
    problems: [],
  };
  walkTree(appDir, '', limits, tally);
  const problems = [...tally.problems];
  if (tally.indexBytes === null) {
    problems.push("dossier: app/index.html is missing (the page a browser opens, at app/'s root)");
  } else if (tally.indexBytes > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: app/index.html is ${pretty(tally.indexBytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
  }
  return problems;
}

function auditShots(shotsDir: string, limits: DossierCaps): string[] {
  const problems: string[] = [];
  const maxCount = Math.min(limits.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(limits.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  let names: string[];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return problems;
  }
  if (names.length === 0) {
    problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  }
  if (names.length > maxCount) {
    problems.push(`dossier cap: screenshots/ has ${names.length} files (max ${maxCount}): ${names.join(', ')}`);
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const shotPath = join(shotsDir, name);
    const size = lstatSync(shotPath).size;
    if (size > maxBytes) {
      problems.push(`dossier cap: screenshots/${name} is ${pretty(size)} bytes (max ${pretty(maxBytes)})`);
    }
    const head = leadingBytes(shotPath, 8);
    if (!looksPng(head) && !looksJpeg(head)) {
      problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
  return problems;
}

function refusalSummary(outDir: string, limits: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = [...auditApp(outDir, limits), ...auditShots(join(outDir, 'screenshots'), limits)];
  } catch {
    // A file that went away mid-audit: the library's own words below still name what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const noun = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: the staged entry fails its hand-in limits (${noun}):`,
    ...problems.map((line) => `  - ${line}`),
    `(the library stopped at the first it met: ${err.message})`,
  ].join('\n');
}

// ---- staging and dossier ---------------------------------------------------

mkdirSync(destination, { recursive: true });
cpSync(join(projectRoot, 'app'), join(destination, 'app'), { recursive: true });
mkdirSync(join(destination, 'screenshots'), { recursive: true });
if (existsSync(join(projectRoot, 'screenshots'))) {
  cpSync(join(projectRoot, 'screenshots'), join(destination, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(destination, 'dossier.json'), buildDossier(destination, HAND_IN_LIMITS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalSummary(destination, HAND_IN_LIMITS, err));
  process.exitCode = 1;
}
