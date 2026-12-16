// ESLint flat config. Focuses on the generator runtime, library modules,
// audits and tests. Custom safety rules forbid direct innerHTML assignment in
// generated-runtime modules and dynamic code evaluation in tooling.
export default [
  {
    ignores: ['node_modules/**', 'out/**', 'deploy/**', 'content/**', 'assets/**']
  },
  {
    files: ['generator/lib/**/*.mjs', 'generator/audits/*.mjs', 'generator/tests/**/*.mjs', 'generator/build-site.mjs'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { process: 'readonly', console: 'readonly', Buffer: 'readonly', URL: 'readonly', URLSearchParams: 'readonly', fetch: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly', TextEncoder: 'readonly', TextDecoder: 'readonly' }
    },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      'no-undef': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-restricted-syntax': [
        'error',
        { selector: "AssignmentExpression[left.property.name='innerHTML']", message: 'Avoid direct innerHTML assignment in generator code.' },
        { selector: "AssignmentExpression[left.property.name='outerHTML']", message: 'Avoid direct outerHTML assignment in generator code.' }
      ]
    }
  }
];