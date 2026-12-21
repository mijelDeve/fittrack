import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import boundaries from 'eslint-plugin-boundaries';

/**
 * Reglas de dependencia entre capas (FITTRACK-SPEC §3.4).
 * `npm run lint` falla si una capa importa algo que no le corresponde.
 */
const sameModule = { module: '{{ from.captured.module }}' };

const elements = [
  { type: 'shared-domain', pattern: 'src/shared/domain' },
  { type: 'shared-application', pattern: 'src/shared/application' },
  { type: 'shared-infrastructure', pattern: 'src/shared/infrastructure' },
  { type: 'domain', pattern: 'src/modules/*/domain', capture: ['module'] },
  { type: 'application', pattern: 'src/modules/*/application', capture: ['module'] },
  { type: 'infrastructure', pattern: 'src/modules/*/infrastructure', capture: ['module'] },
  // Lo que queda directamente en src/modules/<m>/ (su index.ts) es la API pública del módulo
  { type: 'module-public', pattern: 'src/modules/*', capture: ['module'] },
  { type: 'composition-root', pattern: 'src/composition-root' },
  { type: 'app', pattern: 'src/app' },
  { type: 'ui', pattern: 'src/ui' },
];

const allow = (from, to) => ({ from: { element: from }, allow: { to: { element: to } } });

const policies = [
  allow({ type: 'shared-domain' }, [{ type: 'shared-domain' }]),
  allow({ type: 'shared-application' }, [
    { type: 'shared-domain' },
    { type: 'shared-application' },
  ]),
  allow({ type: 'shared-infrastructure' }, [
    { type: 'shared-domain' },
    { type: 'shared-application' },
    { type: 'shared-infrastructure' },
  ]),
  // 1. domain → solo su domain y shared/domain
  allow({ type: 'domain' }, [{ type: 'domain', captured: sameModule }, { type: 'shared-domain' }]),
  // 2. application → solo domain (y puertos compartidos)
  allow({ type: 'application' }, [
    { type: 'domain', captured: sameModule },
    { type: 'application', captured: sameModule },
    { type: 'shared-domain' },
    { type: 'shared-application' },
  ]),
  // 3. infrastructure → application y domain de su propio módulo
  allow({ type: 'infrastructure' }, [
    { type: 'domain', captured: sameModule },
    { type: 'application', captured: sameModule },
    { type: 'infrastructure', captured: sameModule },
    { type: 'shared-domain' },
    { type: 'shared-application' },
    { type: 'shared-infrastructure' },
  ]),
  // API pública del módulo: solo DTOs de application
  allow({ type: 'module-public' }, [{ type: 'application', captured: sameModule }]),
  // El composition-root ensambla todo
  allow({ type: 'composition-root' }, [
    { type: 'composition-root' },
    { type: 'module-public' },
    { type: 'domain' },
    { type: 'application' },
    { type: 'infrastructure' },
    { type: 'shared-domain' },
    { type: 'shared-application' },
    { type: 'shared-infrastructure' },
  ]),
  // 4. app/ y ui/ → composition-root y DTOs públicos; nunca infrastructure
  allow({ type: 'app' }, [
    { type: 'app' },
    { type: 'ui' },
    { type: 'composition-root' },
    { type: 'module-public' },
  ]),
  allow({ type: 'ui' }, [{ type: 'ui' }, { type: 'module-public' }]),
];

/** domain y application no pueden importar paquetes externos (Next, React, Drizzle, Zod, Node…). */
const pureLayerRestriction = {
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          regex: '^(?!\\.|@/).+',
          message:
            'domain/ y application/ son TypeScript puro: no importan paquetes externos ni APIs de Node.',
        },
      ],
    },
  ],
};

const config = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'dist/**',
      'drizzle/**',
      'playwright-report/**',
      'test-results/**',
      'public/sw.js',
      'next-env.d.ts',
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': elements,
      'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.json' } },
    },
    rules: {
      'boundaries/dependencies': [2, { default: 'disallow', policies }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: [
      'src/shared/domain/**/*.ts',
      'src/shared/application/**/*.ts',
      'src/modules/*/domain/**/*.ts',
      'src/modules/*/application/**/*.ts',
    ],
    ignores: ['**/*.test.ts'],
    rules: pureLayerRestriction,
  },
  {
    // Los tests pueden ensamblar los adaptadores en memoria de su propio módulo
    files: ['src/**/*.test.ts'],
    rules: { 'boundaries/dependencies': 'off' },
  },
];

export default config;
