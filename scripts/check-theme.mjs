import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const themePath = join('src', 'app', 'theme.css');
const theme = readFileSync(themePath, 'utf8');
const defined = new Set([...theme.matchAll(/(--theme-[\w-]+)\s*:/g)].map(match => match[1]));
const utilityColors = new Set([...theme.matchAll(/--color-([\w-]+)\s*:/g)].map(match => match[1]));
const issues = [];
let checked = 0;
function inspect(file) {
  const source = readFileSync(file, 'utf8');
  checked++;
  for (const [index, line] of source.split('\n').entries()) {
    if (file !== themePath && /#[\da-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/.test(line)) {
      issues.push(`${relative('.', file)}:${index + 1}: hardcoded color; use theme.css`);
    }
    for (const match of line.matchAll(/var\((--theme-[\w-]+)/g)) {
      if (!defined.has(match[1])) issues.push(`${file}:${index + 1}: undefined ${match[1]}`);
    }
    if (file !== themePath && file.endsWith('.css') && /(?<![-\w])(?:white|black)(?![-\w])/.test(line)) {
      issues.push(`${file}:${index + 1}: use a theme variable for named colors`);
    }
    if (file.endsWith('.tsx')) for (const match of line.matchAll(/(?:bg|text|border|ring|fill|stroke)-((?:red|rose|pink|emerald|green|teal|amber|orange|yellow|blue|indigo|cyan|purple|gray|slate)-\d+)/g)) {
      if (!utilityColors.has(match[1])) issues.push(`${file}:${index + 1}: map ${match[1]} in theme.css first`);
    }
  }
}
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (/\.(?:css|tsx)$/.test(file)) inspect(file);
  }
}
walk('src');
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else console.log(`Theme check passed: ${checked} UI files use centralized colors.`);
