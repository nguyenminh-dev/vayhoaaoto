import tseslint from 'typescript-eslint';
export default [{ignores:['node_modules/**','dist/**','.astro/**','src/data/generated/**']},...tseslint.configs.recommended];
