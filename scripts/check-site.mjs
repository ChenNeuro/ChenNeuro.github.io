#!/usr/bin/env node

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const expectedOrigin = "https://chenneuro.github.io";
const failures = [];
const passes = [];

function check(condition, message) {
  if (condition) {
    passes.push(message);
  } else {
    failures.push(message);
  }
}

function read(relativePath) {
  return readFileSync(join(root, relativePath), "utf8");
}

function publicFiles(directory = root) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === ".git") continue;
    const absolute = join(directory, entry.name);
    const pathFromRoot = relative(root, absolute).split(sep).join("/");
    if (entry.isDirectory()) {
      files.push(...publicFiles(absolute));
    } else {
      files.push(pathFromRoot);
    }
  }
  return files.sort();
}

function attributes(tag) {
  const parsed = new Map();
  for (const match of tag.matchAll(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    parsed.set(match[1].toLowerCase(), match[2] ?? match[3] ?? "");
  }
  return parsed;
}

function idsIn(html) {
  return [...html.matchAll(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)].map(
    (match) => match[1] ?? match[2],
  );
}

function balancedHtml(html, filename) {
  const voidElements = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
  ]);
  const stack = [];
  const tags = html.matchAll(/<\s*(\/?)\s*([a-z][\w-]*)(?:\s[^<>]*?)?\s*(\/?)>/gi);
  for (const match of tags) {
    const closing = Boolean(match[1]);
    const name = match[2].toLowerCase();
    const selfClosing = Boolean(match[3]) || voidElements.has(name);
    if (selfClosing) continue;
    if (!closing) {
      stack.push(name);
      continue;
    }
    const open = stack.pop();
    if (open !== name) {
      failures.push(`${filename}: closing </${name}> does not match <${open ?? "none"}>`);
      return;
    }
  }
  check(stack.length === 0, `${filename}: HTML elements are balanced`);
}

function localTargetExists(value, sourceFile) {
  const clean = value.split("#")[0].split("?")[0];
  if (!clean || clean === "/") return existsSync(join(root, "index.html"));
  let decoded;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    failures.push(`${sourceFile}: malformed URL encoding in ${value}`);
    return false;
  }
  const withoutLeadingSlash = decoded.replace(/^\/+/, "");
  const candidate = resolve(root, withoutLeadingSlash);
  if (candidate !== root && !candidate.startsWith(`${root}${sep}`)) return false;
  return existsSync(candidate) && statSync(candidate).isFile();
}

const expectedFiles = [
  ".gitignore",
  ".nojekyll",
  "404.html",
  "README.md",
  "assets/css/styles.css",
  "assets/cv/Chen_Yihao_CV.pdf",
  "assets/cv/Chen_Yihao_CV_CN.pdf",
  "assets/images/og.png",
  "assets/images/profile.jpg",
  "assets/images/project-agentic.webp",
  "assets/images/project-ccta.webp",
  "assets/images/project-delta.webp",
  "assets/images/project-piv.webp",
  "assets/js/main.js",
  "index.html",
  "robots.txt",
  "scripts/check-site.mjs",
  "sitemap.xml",
].sort();

const files = publicFiles();
check(
  JSON.stringify(files) === JSON.stringify(expectedFiles),
  `public file whitelist matches (${expectedFiles.length} files)`,
);
if (JSON.stringify(files) !== JSON.stringify(expectedFiles)) {
  const unexpected = files.filter((file) => !expectedFiles.includes(file));
  const missing = expectedFiles.filter((file) => !files.includes(file));
  if (unexpected.length) failures.push(`unexpected public files: ${unexpected.join(", ")}`);
  if (missing.length) failures.push(`missing public files: ${missing.join(", ")}`);
}

try {
  const gitRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  check(resolve(gitRoot) === root, "Git root is isolated from the applications folder");
} catch {
  failures.push("unable to verify the isolated Git root");
}

const textExtensions = new Set([".css", ".html", ".js", ".md", ".txt", ".xml"]);
const privacyPatterns = [
  /passport/i,
  /national[\s_-]*id/i,
  /identity[\s_-]*card/i,
  /student[\s_-]*id/i,
  /date[\s_-]*of[\s_-]*birth/i,
  /birth[\s_-]*date/i,
  /home[\s_-]*address/i,
  /residence[\s_-]*permit/i,
  /non[\s_-]*disclosure/i,
  /\bNDA\b/,
  /\bsignature\b/i,
  /\b(?:phone|telephone|mobile)(?:\s+(?:number|no\.?))?\s*[:：]/i,
  /护照|身份证|出生日期|家庭住址|保密协议|签名/,
];

for (const file of files) {
  const filenameHit = privacyPatterns.find((pattern) => pattern.test(file));
  check(!filenameHit, `${file}: filename has no blocked privacy marker`);
  if (!textExtensions.has(extname(file).toLowerCase())) continue;
  const content = read(file);
  const contentHit = privacyPatterns.find((pattern) => pattern.test(content));
  check(!contentHit, `${file}: text has no blocked privacy marker`);
}

const htmlFiles = ["index.html", "404.html"];
for (const filename of htmlFiles) {
  const html = read(filename);
  balancedHtml(html, filename);

  const ids = idsIn(html);
  check(new Set(ids).size === ids.length, `${filename}: IDs are unique`);

  for (const match of html.matchAll(/<(?:a|img|link|script)\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    const target = attrs.get("href") ?? attrs.get("src");
    if (!target) continue;
    if (/^(?:https?:|mailto:|tel:|data:)/i.test(target)) continue;
    if (target.startsWith("#")) {
      check(ids.includes(target.slice(1)), `${filename}: anchor ${target} resolves`);
    } else {
      check(localTargetExists(target, filename), `${filename}: local resource ${target} exists`);
    }
  }

  for (const match of html.matchAll(/\b(?:aria-labelledby|aria-controls)="([^"]+)"/gi)) {
    for (const referencedId of match[1].trim().split(/\s+/)) {
      check(ids.includes(referencedId), `${filename}: ARIA reference #${referencedId} resolves`);
    }
  }

  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    check(attrs.has("alt"), `${filename}: ${attrs.get("src") ?? "image"} has alt text`);
    check(
      /^\d+$/.test(attrs.get("width") ?? "") && /^\d+$/.test(attrs.get("height") ?? ""),
      `${filename}: ${attrs.get("src") ?? "image"} declares integer dimensions`,
    );
  }
}

const index = read("index.html");
check(/^<!doctype html>/i.test(index.trimStart()), "index.html: HTML5 doctype is present");
check(/<html\s+lang="en"/i.test(index), "index.html: document language is declared");
check((index.match(/<h1\b/gi) ?? []).length === 1, "index.html: exactly one H1 is present");
check((index.match(/<title>/gi) ?? []).length === 1, "index.html: exactly one title is present");
check((index.match(/name="description"/gi) ?? []).length === 1, "index.html: one description is present");
check(
  index.includes(`<link rel="canonical" href="${expectedOrigin}/" />`),
  "index.html: canonical URL is correct",
);
check(index.includes(`property="og:url" content="${expectedOrigin}/"`), "index.html: OG URL is correct");
check(
  index.includes(`property="og:image" content="${expectedOrigin}/assets/images/og.png"`),
  "index.html: OG image is absolute",
);
check(index.includes('name="twitter:card" content="summary_large_image"'), "index.html: X card is present");
check(!/\b(?:href|src)="http:\/\//i.test(index), "index.html: no insecure page assets or links");

const jsonLdMatch = index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
check(Boolean(jsonLdMatch), "index.html: JSON-LD is present");
if (jsonLdMatch) {
  try {
    const data = JSON.parse(jsonLdMatch[1]);
    check(data["@type"] === "Person", "index.html: JSON-LD describes a Person");
    check(data.name === "Chen Yihao", "index.html: JSON-LD name is correct");
    check(data.affiliation?.name === "Peking University", "index.html: current affiliation is correct");
    check(!Object.hasOwn(data, "alumniOf"), "index.html: current student is not marked as an alumnus");
    check(data.sameAs?.includes("https://github.com/ChenNeuro"), "index.html: GitHub identity is linked");
  } catch (error) {
    failures.push(`index.html: invalid JSON-LD (${error.message})`);
  }
}

const requiredFacts = [
  "Chen Yihao",
  "陈奕好",
  "chenyihao@stu.pku.edu.cn",
  "Expected Jun 2027",
  "Microsoft Research Asia",
  "Coronary 3D Reconstruction",
  "PiERN",
  "Built a prototype combining LLM reasoning",
  "BoardFlowBench",
  "An initial benchmark framework",
  "Wake-based Shape Classification",
  "Developed a pipeline to infer upstream obstacle shape",
  "adjacent-frame leakage",
  "PIV-JEPA",
  "CFD-initialized fine-tuning",
  "3-DOF Delta Parallel Robot",
  "SolidWorks collision checks",
  "assembly reliability",
  "Award for Academic Excellence",
  "Jiang Zehan Cup",
  "National Undergraduate Mathematics Competition",
  "Zhou Peiyuan National Mechanics Competition",
  "Mathematical Contest in Modeling",
  "TOEFL iBT 97",
  "failure analysis",
];
for (const fact of requiredFacts) {
  check(index.includes(fact), `index.html: CV fact is present: ${fact}`);
}

const cvPath = join(root, "assets/cv/Chen_Yihao_CV.pdf");
const cv = readFileSync(cvPath);
const cvSha256 = createHash("sha256").update(cv).digest("hex");
check(cv.subarray(0, 5).toString("ascii") === "%PDF-", "downloadable CV has a PDF signature");
check(cv.length > 50_000 && cv.length < 2_000_000, "downloadable CV has a plausible file size");
check(
  cvSha256 === "bc4f52d94afba6e2e0a093c500813180814429ea6c47b82da4a64c2267730121",
  "downloadable CV matches the reviewed 2026-08-06 release",
);

const robots = read("robots.txt");
check(robots.includes("User-agent: *") && robots.includes("Allow: /"), "robots.txt permits crawling");
check(robots.includes(`${expectedOrigin}/sitemap.xml`), "robots.txt links the canonical sitemap");

const sitemap = read("sitemap.xml");
check(sitemap.includes(`<loc>${expectedOrigin}/</loc>`), "sitemap.xml contains the canonical homepage");
check(!/<(?:changefreq|priority)>/i.test(sitemap), "sitemap.xml avoids ignored priority hints");

if (failures.length) {
  console.error(`Site check failed: ${failures.length} issue(s)`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`Site check passed: ${passes.length} checks across ${files.length} public files.`);
