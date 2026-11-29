import { Command } from 'commander';
import pc from 'picocolors';
import { DEFAULT_GITHUB_OWNER } from './registry/templates.js';
import { runCreateCommand, type CreateCliOptions } from './commands/create.js';
import { runDoctorCommand } from './commands/doctor.js';
import { runListCommand } from './commands/list.js';

const program = new Command();

program
  .name('create-tulpar')
  .description(
    'TULPAR ekosistemindeki Backend, Web ve Mobil şablonlarını tekli veya full-stack kombinasyon olarak oluşturan CLI.',
  )
  .version('0.1.0')
  .argument('[project-name]', 'Oluşturulacak proje klasör adı')
  .option(
    '-t, --template <ids...>',
    'Tekli veya virgülle ayrılmış çoklu şablon (ör. tulpar-bg,tulpar-fb,tulpar-mfb)',
  )
  .option('-m, --mode <mode>', 'Kurulum modu: single | fullstack')
  .option(
    '--ref <branch-or-tag>',
    'Çekilecek Git dalı veya etiketi (varsayılan: main)',
    'main',
  )
  .option(
    '--org <org>',
    'Go modülü vb. için organizasyon/kullanıcı öneki',
    DEFAULT_GITHUB_OWNER,
  )
  .option(
    '--source-dir <path>',
    'GitHub yerine yerel şablon dizininden kopyala (çevrimdışı / test için)',
  )
  .option('--no-env', '.env / .env.local dosyalarını otomatik üretme')
  .option('--no-git', 'git init çalıştırma')
  .option('-y, --yes', 'Etkileşimsiz modda çalıştır')
  .action(async (projectName: string | undefined, opts: CreateCliOptions) => {
    await runCreateCommand(projectName, opts);
  });

program
  .command('list')
  .description('Tüm TULPAR şablonlarını kategorilere göre listeler')
  .action(() => {
    runListCommand();
  });

program
  .command('doctor')
  .description('Şablonların gerektirdiği sistem araçlarını kontrol eder')
  .action(async () => {
    await runDoctorCommand();
  });

program.parseAsync(process.argv).catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(pc.red(`\nHata: ${message}`));
  process.exit(1);
});
