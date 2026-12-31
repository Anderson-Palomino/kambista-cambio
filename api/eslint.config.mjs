import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Regla de dependencias: el núcleo no conoce frameworks ni infraestructura.
    files: ['src/**/domain/**/*.ts', 'src/**/application/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['mongoose', 'bcrypt'],
          patterns: ['@nestjs/*', '**/infrastructure/**', '**/interfaces/**'],
        },
      ],
    },
  },
);
