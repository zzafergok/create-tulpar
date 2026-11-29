import fs from 'node:fs/promises';
import path from 'node:path';
import type { TemplateDefinition } from '../registry/templates.js';
import { slugifyKebab, toSnakeCase } from '../utils/naming.js';

export interface HydrateOptions {
  appName: string;
  org: string;
}

async function walkFiles(
  dir: string,
  exts: string[],
  acc: string[] = [],
): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.dart_tool') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkFiles(full, exts, acc);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      acc.push(full);
    }
  }
  return acc;
}

async function hydrateNodePackage(
  targetDir: string,
  kebabName: string,
): Promise<void> {
  const pkgPath = path.join(targetDir, 'package.json');
  const raw = await fs.readFile(pkgPath, 'utf8').catch(() => null);
  if (!raw) return;
  const pkg = JSON.parse(raw) as Record<string, unknown>;
  pkg.name = kebabName;
  await fs.writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
}

async function hydrateGoModule(
  targetDir: string,
  kebabName: string,
  org: string,
): Promise<void> {
  const goModPath = path.join(targetDir, 'go.mod');
  const raw = await fs.readFile(goModPath, 'utf8').catch(() => null);
  if (!raw) return;

  const match = raw.match(/^module\s+(\S+)/m);
  const oldModule = match?.[1];
  const newModule = `github.com/${slugifyKebab(org)}/${kebabName}`;
  if (!oldModule || oldModule === newModule) return;

  await fs.writeFile(
    goModPath,
    raw.replace(/^module\s+\S+/m, `module ${newModule}`),
    'utf8',
  );

  const goFiles = await walkFiles(targetDir, ['.go']);
  for (const file of goFiles) {
    const content = await fs.readFile(file, 'utf8');
    if (content.includes(oldModule)) {
      await fs.writeFile(file, content.replaceAll(oldModule, newModule), 'utf8');
    }
  }
}

async function hydratePythonProject(
  targetDir: string,
  kebabName: string,
): Promise<void> {
  const pyprojectPath = path.join(targetDir, 'pyproject.toml');
  const raw = await fs.readFile(pyprojectPath, 'utf8').catch(() => null);
  if (!raw) return;
  const updated = raw.replace(
    /^name\s*=\s*"[^"]+"/m,
    `name = "${kebabName}"`,
  );
  await fs.writeFile(pyprojectPath, updated, 'utf8');
}

async function hydrateRustProject(
  targetDir: string,
  kebabName: string,
): Promise<void> {
  const baseTomlPath = path.join(targetDir, 'config', 'base.toml');
  const raw = await fs.readFile(baseTomlPath, 'utf8').catch(() => null);
  if (!raw) return;
  const updated = raw
    .replace(/^name\s*=\s*"[^"]+"/m, `name = "${kebabName}"`)
    .replace(/^issuer\s*=\s*"[^"]+"/m, `issuer = "${kebabName}"`);
  await fs.writeFile(baseTomlPath, updated, 'utf8');
}

async function hydrateFlutterProject(
  targetDir: string,
  snakeName: string,
): Promise<void> {
  const pubspecPath = path.join(targetDir, 'pubspec.yaml');
  const raw = await fs.readFile(pubspecPath, 'utf8').catch(() => null);
  if (!raw) return;

  const match = raw.match(/^name:\s*([a-zA-Z0-9_]+)/m);
  const oldPkg = match?.[1];
  if (!oldPkg || oldPkg === snakeName) return;

  await fs.writeFile(
    pubspecPath,
    raw.replace(/^name:\s*[a-zA-Z0-9_]+/m, `name: ${snakeName}`),
    'utf8',
  );

  const dartFiles = await walkFiles(targetDir, ['.dart']);
  const oldImport = `package:${oldPkg}/`;
  const newImport = `package:${snakeName}/`;
  for (const file of dartFiles) {
    const content = await fs.readFile(file, 'utf8');
    if (content.includes(oldImport)) {
      await fs.writeFile(file, content.replaceAll(oldImport, newImport), 'utf8');
    }
  }
}

/**
 * Updates stack-specific manifest identifiers, module paths, and Dart/Go imports
 * to match the user's chosen project name and organization.
 */
export async function hydrateTemplate(
  targetDir: string,
  template: TemplateDefinition,
  options: HydrateOptions,
): Promise<void> {
  const kebabName = slugifyKebab(options.appName);
  const snakeName = toSnakeCase(options.appName);

  switch (template.packageType) {
    case 'node':
      await hydrateNodePackage(targetDir, kebabName);
      break;
    case 'go':
      await hydrateGoModule(targetDir, kebabName, options.org);
      break;
    case 'python':
      await hydratePythonProject(targetDir, kebabName);
      break;
    case 'rust':
      await hydrateRustProject(targetDir, kebabName);
      break;
    case 'flutter':
      await hydrateFlutterProject(targetDir, snakeName);
      break;
  }
}
