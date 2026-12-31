import eslint from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  { rules: { 'no-undef': 'off' } }, // TypeScript ya lo comprueba.
  {
    // Los componentes presentan: las llamadas a la API van en composables y stores.
    files: ['**/*.vue'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            // Los tipos no llaman a nada, así que sí se pueden importar.
            { group: ['**/*.api', '**/api/cliente'], allowTypeImports: true },
          ],
        },
      ],
    },
  },
);
