import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import type { TemplateDefinition } from '../registry/templates.js';
import { slugifyKebab, toTitleCase } from '../utils/naming.js';
import { generateEnvFile, type EnvWiringContext } from './env.js';
import { fetchTemplate } from './fetcher.js';
import { hydrateTemplate } from './hydrate.js';

const execFileAsync = promisify(execFile);

export interface ScaffoldPlanItem {
  template: TemplateDefinition;
  relativeDir: string;
  targetDir: string;
  appName: string;
}

export interface ScaffoldOptions {
  projectName: string;
  targetRoot: string;
  templates: TemplateDefinition[];
  ref: string;
  org: string;
  sourceDir?: string;
  createEnv: boolean;
  initGit: boolean;
  onProgress?: (message: string) => void;
}

export interface ScaffoldResult {
  projectSlug: string;
  targetRoot: string;
  isMulti: boolean;
  items: Array<ScaffoldPlanItem & { envFile: string | null; sourceLabel: string }>;
  gitInitialized: boolean;
}

export function validateCombination(templates: TemplateDefinition[]): void {
  if (templates.length === 0) {
    throw new Error('En az bir şablon seçilmelidir.');
  }
  if (templates.length === 1) {
    return;
  }
  const seenRoles = new Set<string>();
  for (const tpl of templates) {
    if (seenRoles.has(tpl.folderRole)) {
      throw new Error(
        `Aynı katmandan (${tpl.folderRole}) birden fazla şablon kombinasyonu seçilemez: ${tpl.id}`,
      );
    }
    seenRoles.add(tpl.folderRole);
  }
}

export function buildScaffoldPlan(
  projectName: string,
  targetRoot: string,
  templates: TemplateDefinition[],
): ScaffoldPlanItem[] {
  validateCombination(templates);
  const slug = slugifyKebab(projectName);

  if (templates.length === 1) {
    const only = templates[0]!;
    return [
      {
        template: only,
        relativeDir: '.',
        targetDir: targetRoot,
        appName: slug,
      },
    ];
  }

  return templates.map((tpl) => ({
    template: tpl,
    relativeDir: `apps/${tpl.folderRole}`,
    targetDir: path.join(targetRoot, 'apps', tpl.folderRole),
    appName: `${slug}-${tpl.folderRole}`,
  }));
}

async function writeWorkspaceDocs(
  projectSlug: string,
  targetRoot: string,
  items: Array<ScaffoldPlanItem & { envFile: string | null }>,
): Promise<void> {
  const title = toTitleCase(projectSlug);
  const rows = items
    .map(
      (i) =>
        `| \`${i.relativeDir}\` | **${i.template.id}** | ${i.template.stack} | \`${i.template.devCommand}\` |`,
    )
    .join('\n');

  const apiItem = items.find((i) => i.template.category === 'backend');
  const webItem = items.find((i) => i.template.category === 'web');
  const mobileItem = items.find((i) => i.template.category === 'mobile');

  const wiringNotes: string[] = [];
  if (apiItem && webItem?.envFile) {
    wiringNotes.push(
      `- \`${webItem.relativeDir}/${webItem.envFile}\` içindeki \`BACKEND_API_URL\`, \`${apiItem.template.id}\` varsayılan portu (\`:${apiItem.template.defaultPort}\`) ile otomatik eşleştirildi.`,
    );
  }
  if (apiItem && mobileItem?.template.id === 'tulpar-mfb' && mobileItem.envFile) {
    wiringNotes.push(
      `- \`${mobileItem.relativeDir}/${mobileItem.envFile}\` içinde \`USE_REST_AUTH=true\` ve \`API_BASE_URL=http://localhost:${apiItem.template.defaultPort}${apiItem.template.apiPrefix}\` tanımlandı.`,
    );
  }

  const readme = `# ${title}

\`create-tulpar\` CLI ile oluşturulan çoklu TULPAR çalışma alanı.

## Bileşenler

| Dizin | Şablon | Teknoloji | Geliştirme Komutu |
| :--- | :--- | :--- | :--- |
${rows}

${wiringNotes.length > 0 ? `## Otomatik Yapılandırılan Bağlantılar\n\n${wiringNotes.join('\n')}\n` : ''}
## Başlangıç

Her uygulama dizinine girip kendi \`README.md\` adımlarını izleyin:

\`\`\`bash
${items.map((i) => `# ${i.template.id}\ncd ${i.relativeDir} && ${i.template.devCommand}`).join('\n\n')}
\`\`\`
`;

  const rootGitignore = `.DS_Store
*.log
.env
.env.local
`;

  await fs.writeFile(path.join(targetRoot, 'README.md'), readme, 'utf8');
  await fs.writeFile(path.join(targetRoot, '.gitignore'), rootGitignore, 'utf8');
}

async function tryInitGit(targetRoot: string): Promise<boolean> {
  try {
    await execFileAsync('git', ['init'], { cwd: targetRoot });
    return true;
  } catch {
    return false;
  }
}

/** Executes template fetching, hydration, env wiring, workspace docs, and optional git init. */
export async function executeScaffold(
  options: ScaffoldOptions,
): Promise<ScaffoldResult> {
  const projectSlug = slugifyKebab(options.projectName);
  const plan = buildScaffoldPlan(
    projectSlug,
    options.targetRoot,
    options.templates,
  );

  const existedBefore = await fs
    .stat(options.targetRoot)
    .then(() => true)
    .catch(() => false);
  const existing = existedBefore ? await fs.readdir(options.targetRoot) : [];
  if (existing.length > 0) {
    throw new Error(
      `Hedef klasör boş değil: ${options.targetRoot}. Lütfen boş bir klasör veya yeni bir proje adı seçin.`,
    );
  }

  await fs.mkdir(options.targetRoot, { recursive: true });

  const wiringContext: EnvWiringContext = {
    backend: options.templates.find((t) => t.category === 'backend'),
    web: options.templates.find((t) => t.category === 'web'),
  };

  const results: Array<
    ScaffoldPlanItem & { envFile: string | null; sourceLabel: string }
  > = [];

  try {
    for (const item of plan) {
      options.onProgress?.(
        `${item.template.id} indiriliyor (${item.relativeDir === '.' ? projectSlug : item.relativeDir})...`,
      );
      const { sourceLabel } = await fetchTemplate(
        item.template,
        item.targetDir,
        {
          ref: options.ref,
          sourceDir: options.sourceDir,
        },
      );

      options.onProgress?.(`${item.template.id} proje adına göre uyarlanıyor...`);
      await hydrateTemplate(item.targetDir, item.template, {
        appName: item.appName,
        org: options.org,
      });

      const envFile = options.createEnv
        ? await generateEnvFile(item.targetDir, item.template, wiringContext)
        : null;

      results.push({ ...item, envFile, sourceLabel });
    }

    const isMulti = plan.length > 1;
    if (isMulti) {
      await writeWorkspaceDocs(projectSlug, options.targetRoot, results);
    }

    const gitInitialized = options.initGit
      ? await tryInitGit(options.targetRoot)
      : false;

    return {
      projectSlug,
      targetRoot: options.targetRoot,
      isMulti,
      items: results,
      gitInitialized,
    };
  } catch (err) {
    if (!existedBefore) {
      await fs
        .rm(options.targetRoot, { recursive: true, force: true })
        .catch(() => undefined);
    }
    throw err;
  }
}
