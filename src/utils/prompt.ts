import { SelectPrompt } from '@clack/core';
import pc from 'picocolors';

const BAR = '│';
const STEP_ACTIVE = '◆';
const STEP_SUBMIT = '◇';
const STEP_CANCEL = '■';
const RADIO_ACTIVE = '●';
const RADIO_INACTIVE = '○';
const BAR_END = '└';

export interface AlignedSelectOption<Value> {
  value: Value;
  label: string;
  hint?: string;
}

export interface AlignedSelectConfig<Value> {
  message: string;
  options: Array<AlignedSelectOption<Value>>;
  initialValue?: Value;
}

/** Word-wraps plain text to fit within `maxWidth` columns without splitting words mid-token unless unavoidable. */
export function wrapText(text: string, maxWidth: number): string[] {
  const safeWidth = Math.max(maxWidth, 20);
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= safeWidth) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += safeWidth) {
          lines.push(word.slice(i, i + safeWidth));
        }
      }
      continue;
    }

    if (current.length + 1 + word.length <= safeWidth) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (word.length <= safeWidth) {
        current = word;
      } else {
        current = '';
        for (let i = 0; i < word.length; i += safeWidth) {
          lines.push(word.slice(i, i + safeWidth));
        }
      }
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines;
}

/**
 * Formats a select option so wrapped lines keep the left `│` border intact
 * and align cleanly under the label text (`│    ...`).
 */
export function formatAlignedOption<Value>(
  option: AlignedSelectOption<Value>,
  state: 'active' | 'inactive' | 'selected' | 'cancelled',
  columns = process.stdout.columns ?? 80,
): string {
  // 5 chars for "│  ● " or "│    " plus 2 chars right safety margin
  const contentWidth = Math.max(columns - 7, 24);
  const labelLines = wrapText(option.label, contentWidth);
  const continuationPrefix = (barColor: (s: string) => string): string =>
    `\n${barColor(BAR)}    `;

  if (state === 'selected') {
    return labelLines.map((line) => pc.dim(line)).join(`\n${pc.gray(BAR)}  `);
  }

  if (state === 'cancelled') {
    return labelLines
      .map((line) => pc.strikethrough(pc.dim(line)))
      .join(`\n${pc.gray(BAR)}  `);
  }

  if (state === 'inactive') {
    return labelLines
      .map((line, idx) =>
        idx === 0 ? `${pc.dim(RADIO_INACTIVE)} ${pc.dim(line)}` : pc.dim(line),
      )
      .join(continuationPrefix(pc.cyan));
  }

  const hintText = option.hint ? `(${option.hint})` : '';
  const singleLineLength =
    option.label.length + (hintText ? 1 + hintText.length : 0);

  if (!hintText || singleLineLength <= contentWidth) {
    const firstPart = labelLines
      .map((line, idx) =>
        idx === 0 ? `${pc.green(RADIO_ACTIVE)} ${line}` : line,
      )
      .join(continuationPrefix(pc.cyan));
    return hintText ? `${firstPart} ${pc.dim(hintText)}` : firstPart;
  }

  const labelPart = labelLines
    .map((line, idx) =>
      idx === 0 ? `${pc.green(RADIO_ACTIVE)} ${line}` : line,
    )
    .join(continuationPrefix(pc.cyan));

  const hintLines = wrapText(hintText, contentWidth).map((line) =>
    pc.dim(line),
  );
  return `${labelPart}${continuationPrefix(pc.cyan)}${hintLines.join(continuationPrefix(pc.cyan))}`;
}

function formatMessageHeader(
  state: 'initial' | 'active' | 'cancel' | 'error' | 'submit',
  message: string,
  columns = process.stdout.columns ?? 80,
): string {
  const symbol =
    state === 'submit'
      ? pc.green(STEP_SUBMIT)
      : state === 'cancel'
        ? pc.red(STEP_CANCEL)
        : pc.cyan(STEP_ACTIVE);
  const contentWidth = Math.max(columns - 5, 24);
  const lines = wrapText(message, contentWidth);
  const formatted = lines
    .map((line, idx) => (idx === 0 ? `${symbol}  ${line}` : line))
    .join(`\n${pc.gray(BAR)}  `);
  return `${pc.gray(BAR)}\n${formatted}\n`;
}

/** Terminal-width-aware select prompt that preserves Clack's left vertical border across wrapped lines. */
export async function alignedSelect<Value>(
  config: AlignedSelectConfig<Value>,
): Promise<Value | symbol> {
  return new SelectPrompt({
    options: config.options,
    initialValue: config.initialValue,
    render() {
      const columns = process.stdout.columns ?? 80;
      const header = formatMessageHeader(this.state, config.message, columns);
      const selected = this.options[this.cursor] ?? this.options[0]!;

      switch (this.state) {
        case 'submit':
          return `${header}${pc.gray(BAR)}  ${formatAlignedOption(selected, 'selected', columns)}`;
        case 'cancel':
          return `${header}${pc.gray(BAR)}  ${formatAlignedOption(selected, 'cancelled', columns)}\n${pc.gray(BAR)}`;
        default: {
          const rows = this.options
            .map((opt, idx) =>
              formatAlignedOption(
                opt,
                idx === this.cursor ? 'active' : 'inactive',
                columns,
              ),
            )
            .join(`\n${pc.cyan(BAR)}  `);
          return `${header}${pc.cyan(BAR)}  ${rows}\n${pc.cyan(BAR_END)}\n`;
        }
      }
    },
  }).prompt() as Promise<Value | symbol>;
}
