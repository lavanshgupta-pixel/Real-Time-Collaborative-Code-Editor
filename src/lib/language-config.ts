import type { LanguageDefinition } from '@/types/editor.types';
import type { SupportedLanguage } from '@/types/file.types';

export const LANGUAGES: readonly LanguageDefinition[] = [
  {
    id: 'typescript',
    label: 'TypeScript',
    shortLabel: 'TS',
    monacoLanguage: 'typescript',
    extensions: ['.ts', '.tsx', '.mts', '.cts'],
    color: '#3178c6',
    defaultTemplate: `export function greet(name: string): string {\n  return \`Hello, \${name}!\`;\n}\n\nconsole.log(greet('Developer'));\n`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    shortLabel: 'JS',
    monacoLanguage: 'javascript',
    extensions: ['.js', '.jsx', '.mjs', '.cjs'],
    color: '#eab308',
    defaultTemplate: `function greet(name) {\n  return \`Hello, \${name}!\`;\n}\n\nconsole.log(greet('Developer'));\n`,
  },
  {
    id: 'python',
    label: 'Python',
    shortLabel: 'PY',
    monacoLanguage: 'python',
    extensions: ['.py'],
    color: '#3b82f6',
    defaultTemplate: `def greet(name: str) -> str:\n    return f"Hello, {name}!"\n\n\nif __name__ == "__main__":\n    print(greet("Developer"))\n`,
  },
  {
    id: 'cpp',
    label: 'C++',
    shortLabel: 'C++',
    monacoLanguage: 'cpp',
    extensions: ['.cpp', '.cc', '.cxx', '.hpp', '.h'],
    color: '#a855f7',
    defaultTemplate: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string name = "Developer";\n    std::cout << "Hello, " << name << "!" << std::endl;\n    return 0;\n}\n`,
  },
  {
    id: 'java',
    label: 'Java',
    shortLabel: 'JAVA',
    monacoLanguage: 'java',
    extensions: ['.java'],
    color: '#f97316',
    defaultTemplate: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, Developer!");\n    }\n}\n`,
  },
  {
    id: 'html',
    label: 'HTML',
    shortLabel: 'HTML',
    monacoLanguage: 'html',
    extensions: ['.html', '.htm'],
    color: '#ef4444',
    defaultTemplate: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Document</title>\n</head>\n<body>\n  <h1>Hello, Developer!</h1>\n</body>\n</html>\n`,
  },
  {
    id: 'css',
    label: 'CSS',
    shortLabel: 'CSS',
    monacoLanguage: 'css',
    extensions: ['.css'],
    color: '#06b6d4',
    defaultTemplate: `:root {\n  --surface: #0b1020;\n  --text: #e2e8f0;\n}\n\nbody {\n  margin: 0;\n  background: var(--surface);\n  color: var(--text);\n}\n`,
  },
  {
    id: 'json',
    label: 'JSON',
    shortLabel: 'JSON',
    monacoLanguage: 'json',
    extensions: ['.json'],
    color: '#10b981',
    defaultTemplate: `{\n  "name": "collab-workspace",\n  "version": "1.0.0",\n  "private": true\n}\n`,
  },
] as const;

export const LANGUAGE_MAP: Record<SupportedLanguage, LanguageDefinition> = LANGUAGES.reduce(
  (acc, lang) => {
    acc[lang.id] = lang;
    return acc;
  },
  {} as Record<SupportedLanguage, LanguageDefinition>,
);

export function getLanguageById(languageId: SupportedLanguage): LanguageDefinition {
  return LANGUAGE_MAP[languageId];
}

export function detectLanguageFromFileName(fileName: string): SupportedLanguage {
  const lower = fileName.toLowerCase().trim();
  const dotIndex = lower.lastIndexOf('.');
  if (dotIndex === -1) {
    return 'typescript';
  }
  const ext = lower.slice(dotIndex);
  const match = LANGUAGES.find((lang) => lang.extensions.includes(ext));
  return match ? match.id : 'typescript';
}

export function getMonacoLanguage(languageId: SupportedLanguage): string {
  return LANGUAGE_MAP[languageId].monacoLanguage;
}
