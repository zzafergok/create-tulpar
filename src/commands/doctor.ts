import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import pc from 'picocolors';

const execFileAsync = promisify(execFile);

interface ToolCheck {
  cmd: string;
  args: string[];
  usedBy: string;
}

const TOOL_CHECKS: ToolCheck[] = [
  { cmd: 'git', args: ['--version'], usedBy: 'Tüm şablonlar' },
  { cmd: 'docker', args: ['--version'], usedBy: 'PostgreSQL / Redis altyapısı' },
  { cmd: 'node', args: ['--version'], usedBy: 'Node / Web / Expo şablonları' },
  { cmd: 'pnpm', args: ['--version'], usedBy: 'tulpar-bn, tulpar-mrb, tulpar-mrf' },
  { cmd: 'npm', args: ['--version'], usedBy: 'tulpar-fb, tulpar-ff' },
  { cmd: 'go', args: ['version'], usedBy: 'tulpar-bg' },
  { cmd: 'task', args: ['--version'], usedBy: 'tulpar-bg' },
  { cmd: 'python3', args: ['--version'], usedBy: 'tulpar-bp' },
  { cmd: 'uv', args: ['--version'], usedBy: 'tulpar-bp' },
  { cmd: 'just', args: ['--version'], usedBy: 'tulpar-bp, tulpar-br' },
  { cmd: 'rustc', args: ['--version'], usedBy: 'tulpar-br' },
  { cmd: 'cargo', args: ['--version'], usedBy: 'tulpar-br' },
  { cmd: 'flutter', args: ['--version'], usedBy: 'tulpar-mfb, tulpar-mff' },
];

async function checkTool(tool: ToolCheck): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(tool.cmd, tool.args, {
      timeout: 5000,
    });
    const firstLine = stdout.trim().split('\n')[0] ?? 'kurulu';
    return firstLine;
  } catch {
    return null;
  }
}

export async function runDoctorCommand(): Promise<void> {
  console.log(pc.bold('\nTULPAR Sistem Ortam Kontrolü (doctor)\n'));

  const results = await Promise.all(
    TOOL_CHECKS.map(async (tool) => ({
      tool,
      version: await checkTool(tool),
    })),
  );

  for (const { tool, version } of results) {
    if (version) {
      console.log(
        `  ${pc.green('✓')} ${tool.cmd.padEnd(10)} ${pc.dim(version)} ${pc.gray(`(${tool.usedBy})`)}`,
      );
    } else {
      console.log(
        `  ${pc.yellow('–')} ${tool.cmd.padEnd(10)} ${pc.yellow('bulunamadı')} ${pc.gray(`(${tool.usedBy})`)}`,
      );
    }
  }
  console.log('');
}
