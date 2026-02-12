export const pkg = (name: string) => ({
  name,
  version: '0.1.0',
  private: true,
  scripts: {
    dev: 'next dev',
    build: 'next build',
    start: 'next start',
    lint: 'next lint'
  },
  dependencies: {
    next: '14.0.0',
    react: '18.2.0',
    'react-dom': '18.2.0'
  },
  devDependencies: {
    typescript: '5.1.6',
    '@types/react': '18.2.21',
    '@types/node': '20.5.1',
    tailwindcss: '3.5.0',
    postcss: '8.4.24',
    autoprefixer: '10.4.14',
    eslint: '8.50.0'
  }
});

export const tsconfig = `{
  "compilerOptions": {
    "target": "es2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "module": "esnext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve"
  }
}
`;

export const nextConfig = `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true
}

module.exports = nextConfig;
`;

export const appTsx = `import '../styles/globals.css'
import { AppProps } from 'next/app'

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />
}
`;

export const indexTsx = (title = 'Welcome') => `export default function Home() {
  return (
    <main style={{padding:40,fontFamily:'Arial'}}>
      <h1>${title}</h1>
      <p>Starter app scaffolded by Website Starter Agent.</p>
    </main>
  )
}
`;

export const globalsCss = `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n\nbody {\n  margin: 0;\n  padding: 0;\n}\n`;

export const tailwindConfig = `module.exports = {
  content: ['./pages/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
}
`;

export const postcssConfig = `module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  }
}
`;

export const gitignore = `node_modules\n.next\n.env\n.DS_Store\n`;

export const prismaSchema = `generator client {\n  provider = "prisma-client-js"\n}\n\ndatasource db {\n  provider = "sqlite"\n  url = "file:./dev.db"\n}\n\nmodel Example {\n  id Int @id @default(autoincrement())\n  name String\n}\n`;
