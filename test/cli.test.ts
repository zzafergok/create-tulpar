import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import { TEMPLATES, findTemplate } from '../src/registry/templates.js';
import { executeScaffold, validateCombination } from '../src/core/workspace.js';
import {
  parseTemplateArgs,
  slugifyKebab,
  toSnakeCase,
} from '../src/utils/naming.js';
import { formatAlignedOption, wrapText } from '../src/utils/prompt.js';

const TEMPLATE_ROOT = path.resolve(__dirname, '../..');
const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe('create-tulpar registry and utils', () => {
  it('contains all 10 tulpar templates with main default branch', () => {
    expect(TEMPLATES).toHaveLength(10);
    const ids = new Set(TEMPLATES.map((t) => t.id));
    expect(ids.size).toBe(10);
    for (const tpl of TEMPLATES) {
      expect(tpl.defaultBranch).toBe('main');
      expect(tpl.repo).toBe(`zzafergok/${tpl.id}`);
    }
  });

  it('normalizes project names and template flags', () => {
    expect(slugifyKebab('My Cool App!')).toBe('my-cool-app');
    expect(toSnakeCase('123-Demo App')).toBe('app_123_demo_app');
    expect(parseTemplateArgs(['tulpar-bg,tulpar-fb', 'tulpar-mfb'])).toEqual([
      'tulpar-bg',
      'tulpar-fb',
      'tulpar-mfb',
    ]);
  });

  it('validates multi-template combinations by folderRole', () => {
    const bg = findTemplate('tulpar-bg')!;
    const br = findTemplate('tulpar-br')!;
    const fb = findTemplate('tulpar-fb')!;
    const mfb = findTemplate('tulpar-mfb')!;
    const mrb = findTemplate('tulpar-mrb')!;

    expect(() => validateCombination([])).toThrow();
    expect(() => validateCombination([bg, br])).toThrow(/backend|api/);
    expect(() => validateCombination([mfb, mrb])).toThrow(/mobile/);
    expect(() => validateCombination([bg, fb, mfb])).not.toThrow();
  });

  it('wraps long option labels and hints with aligned left border', () => {
    expect(wrapText('kisa metin', 30)).toEqual(['kisa metin']);

    const rendered = formatAlignedOption(
      {
        value: 'backend',
        label: 'PostgreSQL REST Backend + İstemciler',
        hint: 'Backend servisi ile otomatik URL/CORS eşleştirmesi yapılır',
      },
      'active',
      60,
    );

    const plainLines = stripVTControlCharacters(`│  ${rendered}`).split('\n');
    expect(plainLines.length).toBeGreaterThan(1);
    expect(plainLines[0]).toMatch(/^│  ● /);
    for (const extraLine of plainLines.slice(1)) {
      expect(extraLine).toMatch(/^│    \S/);
    }
    for (const line of plainLines) {
      expect(line.length).toBeLessThanOrEqual(60);
    }
  });
});

describe('create-tulpar full-stack scaffold integration', () => {
  it('scaffolds and wires tulpar-bg + tulpar-fb + tulpar-mfb from local templates', async () => {
    const tmpBase = await fs.mkdtemp(path.join(os.tmpdir(), 'create-tulpar-'));
    tempDirs.push(tmpBase);
    const targetRoot = path.join(tmpBase, 'demo-suite');

    const bg = findTemplate('tulpar-bg')!;
    const fb = findTemplate('tulpar-fb')!;
    const mfb = findTemplate('tulpar-mfb')!;

    const result = await executeScaffold({
      projectName: 'Demo Suite',
      targetRoot,
      templates: [bg, fb, mfb],
      ref: 'main',
      org: 'acme',
      sourceDir: TEMPLATE_ROOT,
      createEnv: true,
      initGit: false,
    });

    expect(result.isMulti).toBe(true);
    expect(result.items).toHaveLength(3);

    const goMod = await fs.readFile(
      path.join(targetRoot, 'apps/api/go.mod'),
      'utf8',
    );
    expect(goMod).toContain('module github.com/acme/demo-suite-api');

    const mainGo = await fs.readFile(
      path.join(targetRoot, 'apps/api/cmd/api/main.go'),
      'utf8',
    );
    expect(mainGo).toContain('github.com/acme/demo-suite-api/');

    const webPkg = JSON.parse(
      await fs.readFile(path.join(targetRoot, 'apps/web/package.json'), 'utf8'),
    ) as { name: string };
    expect(webPkg.name).toBe('demo-suite-web');

    const webEnv = await fs.readFile(
      path.join(targetRoot, 'apps/web/.env.local'),
      'utf8',
    );
    expect(webEnv).toContain('BACKEND_API_URL=http://localhost:8080/api/v1');
    expect(webEnv).not.toContain('tulpar-secret-key-change-in-production');

    const pubspec = await fs.readFile(
      path.join(targetRoot, 'apps/mobile/pubspec.yaml'),
      'utf8',
    );
    expect(pubspec).toContain('name: demo_suite_mobile');

    const mobileMain = await fs.readFile(
      path.join(targetRoot, 'apps/mobile/lib/main.dart'),
      'utf8',
    );
    expect(mobileMain).not.toContain('package:tulpar_mfb/');

    const mobileEnv = await fs.readFile(
      path.join(targetRoot, 'apps/mobile/.env'),
      'utf8',
    );
    expect(mobileEnv).toContain('USE_REST_AUTH=true');
    expect(mobileEnv).toContain('API_BASE_URL=http://localhost:8080/api/v1');

    const rootReadme = await fs.readFile(
      path.join(targetRoot, 'README.md'),
      'utf8',
    );
    expect(rootReadme).toContain('apps/api');
    expect(rootReadme).toContain('apps/web');
    expect(rootReadme).toContain('apps/mobile');
  });
});
