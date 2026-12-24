import type { Config } from 'tailwindcss';
export default { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: { colors: { ink:'#171717', paper:'#F5F1E8', orange:'#FF5A36', lime:'#D7FF64', cobalt:'#454BFF' } } }, plugins: [] } satisfies Config;
