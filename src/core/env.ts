import fs from 'node:fs/promises';
import path from 'node:path';
import type { TemplateDefinition } from '../registry/templates.js';
import { generateSecret } from '../utils/naming.js';

export interface EnvWiringContext {
  backend?: TemplateDefinition;
  web?: TemplateDefinition;
}

const SECRET_KEY_RE =
  /^([A-Z0-9_]*(?:JWT|SESSION|COOKIE|CRON|WEBHOOK|ENCRYPTION)[A-Z0-9_]*SECRET[A-Z0-9_]*)=.+$/gm;

const PLACEHOLDER_RE =
  /replace|change[-_]?this|change-in-production|dev_access_secret|dev_refresh_secret|your-secret/i;

function replacePlaceholderSecrets(content: string): string {
  return content.replace(SECRET_KEY_RE, (full, key: string, offset: number) => {
    const line = full;
    if (PLACEHOLDER_RE.test(line)) {
      return `${key}=${generateSecret(32)}`;
    }
    void offset;
    return full;
  });
}

function wireEnvContent(
  content: string,
  template: TemplateDefinition,
  context: EnvWiringContext,
): string {
  let out = replacePlaceholderSecrets(content);

  if (template.id === 'tulpar-fb' && context.backend?.defaultPort) {
    const prefix = context.backend.apiPrefix ?? '/api/v1';
    const backendUrl = `http://localhost:${context.backend.defaultPort}${prefix}`;
    out = out
      .replace(/^#\s*BACKEND_API_URL=.*$/m, `BACKEND_API_URL=${backendUrl}`)
      .replace(/^BACKEND_API_URL=.*$/m, `BACKEND_API_URL=${backendUrl}`)
      .replace(/^#\s*(BACKEND_(?:LOGIN|REGISTER|ME|LOGOUT)_PATH=.*)$/gm, '$1')
      .replace(/^ALLOW_DEMO_AUTH=true$/m, 'ALLOW_DEMO_AUTH=false');
  }

  if (template.id === 'tulpar-mfb' && context.backend?.defaultPort) {
    const prefix = context.backend.apiPrefix ?? '/api/v1';
    const backendUrl = `http://localhost:${context.backend.defaultPort}${prefix}`;
    out = out
      .replace(/^USE_REST_AUTH=.*$/m, 'USE_REST_AUTH=true')
      .replace(/^API_BASE_URL=.*$/m, `API_BASE_URL=${backendUrl}`);
  }

  if (
    template.category === 'backend' &&
    context.web &&
    out.includes('CORS_ORIGINS=') &&
    !out.includes('http://localhost:3000')
  ) {
    out = out.replace(
      /^(CORS_ORIGINS=)(.*)$/m,
      (_m, key: string, val: string) =>
        val.trim() === '["*"]' ? `${key}${val}` : `${key}http://localhost:3000,${val}`,
    );
  }

  return out;
}

/**
 * Generates `.env` / `.env.local` from `.env.example`, fills secure random secrets,
 * and wires selected full-stack backend URLs automatically.
 */
export async function generateEnvFile(
  targetDir: string,
  template: TemplateDefinition,
  context: EnvWiringContext,
): Promise<string | null> {
  const examplePath = path.join(targetDir, '.env.example');
  const raw = await fs.readFile(examplePath, 'utf8').catch(() => null);
  if (raw === null) {
    return null;
  }

  const wired = wireEnvContent(raw, template, context);
  const envPath = path.join(targetDir, template.envTargetFile);
  await fs.writeFile(envPath, wired, 'utf8');
  return template.envTargetFile;
}
