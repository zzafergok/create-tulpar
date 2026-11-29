import pc from 'picocolors';
import {
  getTemplatesByCategory,
  type TemplateCategory,
} from '../registry/templates.js';

const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  backend: 'Backend (PostgreSQL)',
  web: 'Web (Next.js 16)',
  mobile: 'Mobil (Flutter & Expo)',
};

export function runListCommand(): void {
  console.log(pc.bold('\nTULPAR Şablonları (create-tulpar)\n'));

  for (const category of ['backend', 'web', 'mobile'] as const) {
    console.log(pc.cyan(pc.bold(`▸ ${CATEGORY_LABELS[category]}`)));
    for (const tpl of getTemplatesByCategory(category)) {
      const port = tpl.defaultPort ? pc.dim(` :${tpl.defaultPort}`) : '';
      console.log(
        `  ${pc.green(tpl.id.padEnd(11))}${port}  ${pc.bold(tpl.name)}`,
      );
      console.log(`              ${pc.dim(tpl.stack)}`);
    }
    console.log('');
  }

  console.log(
    pc.dim(
      'Tekli kurulum:   npx create-tulpar my-app --template tulpar-br\n' +
        'Çoklu kurulum:   npx create-tulpar my-platform --template tulpar-bg,tulpar-fb,tulpar-mfb\n' +
        'İnteraktif mod:  npx create-tulpar\n',
    ),
  );
}
