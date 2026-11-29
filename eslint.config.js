const parser = require('@typescript-eslint/parser')
const storybook = require('eslint-plugin-storybook')

module.exports = [
  {
    ignores: [
      '.netlify/**',
      '.next/**',
      '.yarn/**',
      'out/**',
      'build/**',
      'storybook-static/**',
      'public/**',
      'dist/**',
      '.astro/**',
    ],
  },
  { files: ['**/*.ts', '**/*.tsx'], languageOptions: { parser } },
  ...storybook.configs['flat/recommended'],
]
