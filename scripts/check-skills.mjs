#!/usr/bin/env node
/**
 * Check the skills in this repo.
 *
 * A skill is a directory with a SKILL.md, and the frontmatter is what a
 * harness reads to decide whether the skill applies. A skill with a broken
 * frontmatter is a skill that never loads, and nothing else would say so.
 *
 * What it checks:
 *
 *   1. Every skill directory has a SKILL.md.
 *   2. The frontmatter parses, and has a name and a description.
 *   3. The name matches the directory name.
 *   4. The description says WHEN to use the skill, not just what it is.
 *   5. No em dash and no en dash anywhere in the skill.
 *
 * Usage:
 *   node scripts/check-skills.mjs
 */

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillsDir = resolve(root, "skills");

const findings = [];

function fail(skill, message) {
  findings.push(`${skill}: ${message}`);
}

if (!existsSync(skillsDir)) {
  console.error(`no skills directory at ${skillsDir}`);
  process.exit(2);
}

const skillDirs = readdirSync(skillsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

if (skillDirs.length === 0) {
  console.error(`no skills in ${skillsDir}`);
  process.exit(2);
}

for (const skill of skillDirs) {
  const skillFile = join(skillsDir, skill, "SKILL.md");
  if (!existsSync(skillFile)) {
    fail(skill, "no SKILL.md");
    continue;
  }

  const text = readFileSync(skillFile, "utf8");

  // The frontmatter is the YAML block between the first two --- lines.
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    fail(skill, "no frontmatter");
    continue;
  }

  const frontmatter = match[1];
  const name = frontmatter.match(/^name:\s*(.+)$/m)?.[1]?.trim();
  const description = frontmatter.match(/^description:\s*(.+)$/m)?.[1]?.trim();

  if (!name) fail(skill, "the frontmatter has no name");
  else if (name !== skill) fail(skill, `the frontmatter name is "${name}" but the directory is "${skill}"`);

  if (!description) {
    fail(skill, "the frontmatter has no description");
  } else {
    // A description that says WHAT the skill is does not tell a harness
    // WHEN to load it. "Use when" is the shape that works.
    const saysWhen = /use when|when (writing|building|reviewing|adding|working|changing|running|verifying|porting|creating|debugging)/i.test(
      description
    );
    if (!saysWhen) {
      fail(skill, "the description does not say WHEN to use the skill");
    }
    if (description.length < 60) {
      fail(skill, "the description is too short to match on");
    }
  }

  const em = (text.match(/—/g) ?? []).length;
  const en = (text.match(/–/g) ?? []).length;
  if (em || en) fail(skill, `has ${em} em dash(es) and ${en} en dash(es)`);
}

if (findings.length > 0) {
  console.error("the skills are not clean:");
  for (const finding of findings) console.error(`  ${finding}`);
  process.exit(1);
}

console.log(`arrow-skills -- clean (${skillDirs.length} skill(s))`);
for (const skill of skillDirs) console.log(`  ${skill}`);
