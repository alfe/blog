import { defineConfig } from 'vite-plus';

// 生成物・コンテンツファイルは Vite+ のチェック対象外（従来の biome / oxlint の除外設定と同じ）
const ignored = [
  '.astro/**',
  '.netlify/**',
  '.next/**',
  '.yarn/**',
  'build/**',
  'dist/**',
  'out/**',
  'storybook-static/**',
  'public/**',
  '__snapshots__/**',
  'content/**',
  'reports/**',
  'node_modules/**',
];

export default defineConfig({
  staged: {
    '*': ['vp check --fix', 'vp run check:astro'],
    'content/**/*.md': 'vp exec textlint --fix',
  },
  fmt: {
    ignorePatterns: ignored,
    singleQuote: true,
    semi: true,
    tabWidth: 2,
    useTabs: false,
  },
  lint: {
    ignorePatterns: ignored,
    plugins: ['eslint', 'typescript', 'react', 'import', 'jsx-a11y'],
    categories: {
      correctness: 'error',
      suspicious: 'error',
      perf: 'error',
      style: 'off',
    },
    rules: {
      'typescript/no-explicit-any': 'off',
      // any を前提にした型アサーションが既存コードに多いため、書き直しまでは無効化（typeCheck は有効のまま）
      'typescript/no-unsafe-type-assertion': 'off',
      // tsconfig のjsx: react-jsx（自動ランタイム）を使うため、React の明示インポートは要求しない
      'react/react-in-jsx-scope': 'off',
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
});
