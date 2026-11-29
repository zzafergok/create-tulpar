import path from 'node:path';
import * as p from '@clack/prompts';
import pc from 'picocolors';
import {
  DEFAULT_GITHUB_OWNER,
  findTemplate,
  getTemplatesByCategory,
  type TemplateCategory,
  type TemplateDefinition,
} from '../registry/templates.js';
import { executeScaffold, validateCombination } from '../core/workspace.js';
import { parseTemplateArgs, slugifyKebab } from '../utils/naming.js';
import { alignedSelect } from '../utils/prompt.js';

export interface CreateCliOptions {
  template?: string[];
  mode?: 'single' | 'fullstack';
  ref: string;
  org: string;
  sourceDir?: string;
  env: boolean;
  git: boolean;
  yes?: boolean;
}

function handleCancel<T>(value: T | symbol): T {
  if (p.isCancel(value)) {
    p.cancel('İşlem iptal edildi.');
    process.exit(0);
  }
  return value;
}

async function promptSingleTemplate(): Promise<TemplateDefinition[]> {
  const category = handleCancel(
    await alignedSelect<TemplateCategory>({
      message: 'Hangi katman için proje oluşturmak istiyorsunuz?',
      options: [
        { value: 'backend', label: 'Backend (Node.js / Go / Python / Rust)' },
        { value: 'web', label: 'Web (Next.js 16)' },
        { value: 'mobile', label: 'Mobil (Flutter / Expo)' },
      ],
    }),
  );

  const options = getTemplatesByCategory(category).map((t) => ({
    value: t.id,
    label: t.name,
    hint: t.summary,
  }));

  const selectedId = handleCancel(
    await alignedSelect<string>({
      message: 'Şablon seçin:',
      options,
    }),
  );

  const tpl = findTemplate(selectedId);
  if (!tpl) {
    throw new Error(`Şablon bulunamadı: ${selectedId}`);
  }
  return [tpl];
}

async function promptFullstackTemplates(): Promise<TemplateDefinition[]> {
  const architecture = handleCancel(
    await alignedSelect<'backend' | 'firebase'>({
      message: 'Ekosistem altyapısını seçin:',
      options: [
        {
          value: 'backend',
          label: 'PostgreSQL REST Backend + İstemciler',
          hint: 'Backend servisi ile otomatik URL/CORS eşleştirmesi yapılır',
        },
        {
          value: 'firebase',
          label: 'Firebase Ekosistemi',
          hint: 'Next.js ve/veya Flutter/Expo Firebase şablonları',
        },
      ],
    }),
  );

  const selected: TemplateDefinition[] = [];

  if (architecture === 'backend') {
    const backendId = handleCancel(
      await alignedSelect<string>({
        message: 'Backend şablonu seçin:',
        options: [
          ...getTemplatesByCategory('backend').map((t) => ({
            value: t.id,
            label: t.name,
            hint: `Port :${t.defaultPort}`,
          })),
          {
            value: 'none',
            label: 'Backend ekleme',
            hint: 'Harici API kullanacağım',
          },
        ],
      }),
    );
    if (backendId !== 'none') {
      const tpl = findTemplate(backendId);
      if (tpl) selected.push(tpl);
    }

    const webId = handleCancel(
      await alignedSelect<string>({
        message: 'Web şablonu eklensin mi?',
        options: [
          {
            value: 'tulpar-fb',
            label: 'TULPAR-FB (Next.js + BFF Proxy)',
            hint: 'Seçilen backend portuna otomatik bağlanır',
          },
          { value: 'none', label: 'Web ekleme' },
        ],
      }),
    );
    if (webId !== 'none') {
      const tpl = findTemplate(webId);
      if (tpl) selected.push(tpl);
    }

    const mobileId = handleCancel(
      await alignedSelect<string>({
        message: 'Mobil şablon eklensin mi?',
        options: [
          {
            value: 'tulpar-mfb',
            label: 'TULPAR-MFB (Flutter + REST/JWT)',
            hint: 'Seçilen backend portuna otomatik bağlanır',
          },
          {
            value: 'tulpar-mrb',
            label: 'TULPAR-MRB (Expo + Prisma API Monorepo)',
            hint: 'Kendi API katmanını içerir',
          },
          { value: 'none', label: 'Mobil ekleme' },
        ],
      }),
    );
    if (mobileId !== 'none') {
      const tpl = findTemplate(mobileId);
      if (tpl) selected.push(tpl);
    }
  } else {
    const webId = handleCancel(
      await alignedSelect<string>({
        message: 'Web şablonu eklensin mi?',
        options: [
          {
            value: 'tulpar-ff',
            label: 'TULPAR-FF (Next.js + Firebase)',
            hint: 'Firebase Auth + Firestore',
          },
          { value: 'none', label: 'Web ekleme' },
        ],
      }),
    );
    if (webId !== 'none') {
      const tpl = findTemplate(webId);
      if (tpl) selected.push(tpl);
    }

    const mobileId = handleCancel(
      await alignedSelect<string>({
        message: 'Mobil şablon eklensin mi?',
        options: [
          {
            value: 'tulpar-mff',
            label: 'TULPAR-MFF (Flutter + Firebase)',
          },
          {
            value: 'tulpar-mrf',
            label: 'TULPAR-MRF (Expo + Firebase Monorepo)',
          },
          { value: 'none', label: 'Mobil ekleme' },
        ],
      }),
    );
    if (mobileId !== 'none') {
      const tpl = findTemplate(mobileId);
      if (tpl) selected.push(tpl);
    }
  }

  if (selected.length === 0) {
    throw new Error('Kombinasyon için en az bir şablon seçmelisiniz.');
  }

  return selected;
}

export async function runCreateCommand(
  projectArg: string | undefined,
  options: CreateCliOptions,
): Promise<void> {
  const isNonInteractive = Boolean(options.yes || options.template?.length);

  if (!isNonInteractive) {
    p.intro(
      pc.bgCyan(pc.black(' create-tulpar ')) + ' TULPAR Proje Oluşturucu',
    );
  }

  let projectName = projectArg;
  if (!projectName) {
    if (options.yes) {
      projectName = 'my-tulpar-app';
    } else {
      projectName = handleCancel(
        await p.text({
          message: 'Proje adı / hedef klasör:',
          placeholder: 'my-tulpar-app',
          defaultValue: 'my-tulpar-app',
          validate(value) {
            if (!value.trim()) return 'Proje adı boş olamaz.';
            return undefined;
          },
        }),
      );
    }
  }

  let templates: TemplateDefinition[];
  if (options.template?.length) {
    const ids = parseTemplateArgs(options.template);
    templates = ids.map((id) => {
      const found = findTemplate(id);
      if (!found) {
        throw new Error(
          `Bilinmeyen şablon kimliği: "${id}". Geçerli şablonları görmek için: create-tulpar list`,
        );
      }
      return found;
    });
    validateCombination(templates);
  } else {
    const mode =
      options.mode ??
      handleCancel(
        await alignedSelect<'single' | 'fullstack'>({
          message: 'Kurulum modunu seçin:',
          options: [
            {
              value: 'single',
              label: 'Tekli Şablon',
              hint: 'Tek bir backend, web veya mobil şablonu kurar',
            },
            {
              value: 'fullstack',
              label: 'Full-Stack Kombinasyon (Çoklu)',
              hint: 'Backend + Web + Mobil birlikte kurar ve ortam değişkenlerini bağlar',
            },
          ],
        }),
      );

    templates =
      mode === 'single'
        ? await promptSingleTemplate()
        : await promptFullstackTemplates();
  }

  const projectSlug = slugifyKebab(projectName);
  const targetRoot = path.resolve(process.cwd(), projectSlug);
  const spinner = p.spinner();

  spinner.start(
    `${templates.map((t) => t.id).join(' + ')} hazırlanıyor (${projectSlug})...`,
  );

  let result;
  try {
    result = await executeScaffold({
      projectName: projectSlug,
      targetRoot,
      templates,
      ref: options.ref,
      org: options.org || DEFAULT_GITHUB_OWNER,
      sourceDir: options.sourceDir,
      createEnv: options.env,
      initGit: options.git,
      onProgress: (msg) => spinner.message(msg),
    });
  } catch (err) {
    spinner.stop(pc.red('Kurulum başarısız oldu.'), 1);
    throw err;
  }

  spinner.stop(pc.green('Proje başarıyla oluşturuldu!'));

  console.log('');
  console.log(pc.bold('Oluşturulan yapı:'), pc.cyan(result.targetRoot));
  for (const item of result.items) {
    const envNote = item.envFile
      ? pc.green(` [${item.envFile} hazırlandı]`)
      : '';
    console.log(
      `  • ${pc.bold(item.relativeDir.padEnd(12))} → ${item.template.id}${envNote}`,
    );
  }

  console.log('');
  console.log(pc.bold('Sonraki adımlar:'));
  console.log(`  cd ${projectSlug}`);
  if (result.isMulti) {
    for (const item of result.items) {
      console.log(`  cd ${item.relativeDir} && ${item.template.devCommand}`);
    }
  } else if (result.items[0]) {
    console.log(`  ${result.items[0].template.devCommand}`);
  }
  console.log(
    pc.dim(
      `\nNot: Şablonlar '${options.ref}' referansından alındı. İleride tag bazlı sürümleme eklendiğinde --ref v1.0.0 desteklenecektir.`,
    ),
  );

  if (!isNonInteractive) {
    p.outro('İyi geliştirmeler!');
  }
}
