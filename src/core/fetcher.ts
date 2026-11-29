import fs from 'node:fs/promises';
import path from 'node:path';
import { downloadTemplate } from 'giget';
import type { TemplateDefinition } from '../registry/templates.js';

const LOCAL_IGNORE_DIRS = new Set([
  '.git',
  'node_modules',
  '.venv',
  'target',
  '.next',
  'dist',
  'build',
  '.dart_tool',
  'coverage',
  '.turbo',
  '.pytest_cache',
  '.mypy_cache',
  '.ruff_cache',
  '.import_linter_cache',
  '.hypothesis',
]);

export interface FetchOptions {
  ref?: string;
  sourceDir?: string;
}

async function copyFilteredDir(src: string, dest: string): Promise<void> {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    if (LOCAL_IGNORE_DIRS.has(entry.name)) {
      continue;
    }
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyFilteredDir(srcPath, destPath);
    } else if (entry.isSymbolicLink()) {
      const target = await fs.readlink(srcPath);
      await fs.symlink(target, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

/**
 * Downloads a template from GitHub (public repo) at the requested branch/tag
 * or copies from a local directory when `--source-dir` / `TULPAR_TEMPLATES_DIR` is set.
 */
export async function fetchTemplate(
  template: TemplateDefinition,
  destDir: string,
  options: FetchOptions = {},
): Promise<{ sourceLabel: string }> {
  const ref = options.ref?.trim() || template.defaultBranch;
  const localRoot = options.sourceDir || process.env.TULPAR_TEMPLATES_DIR;

  if (localRoot) {
    const candidate = path.resolve(localRoot, template.id);
    const stat = await fs.stat(candidate).catch(() => null);
    if (!stat?.isDirectory()) {
      throw new Error(
        `Yerel şablon klasörü bulunamadı: ${candidate} (--source-dir: ${localRoot})`,
      );
    }
    await copyFilteredDir(candidate, destDir);
    return { sourceLabel: `local:${candidate}` };
  }

  const spec = `github:${template.repo}#${ref}`;
  await downloadTemplate(spec, {
    dir: destDir,
    force: true,
    preferOffline: false,
  });

  return { sourceLabel: spec };
}
