# Design Document

## Introduction

This document describes the technical design for setting up a React + TypeScript web application using Vite as the build tool. The design covers project configuration, folder structure, code quality tooling, testing infrastructure, CI/CD, pre-commit hooks, client-side routing, and documentation.

## Architecture Overview

The project follows a standard Vite + React + TypeScript structure with a layered approach to tooling:

```
Project Root
├── .github/workflows/    # CI pipeline definitions
├── .husky/               # Pre-commit hook scripts
├── public/               # Static assets
├── src/
│   ├── components/       # Shared reusable components
│   ├── pages/            # Page-level components (route targets)
│   ├── App.tsx           # Root component with Router
│   └── main.tsx          # Application entry point
├── index.html            # Vite HTML entry point
├── vite.config.ts        # Build + test configuration
├── tsconfig.json         # TypeScript compiler options
├── eslint.config.js      # ESLint flat config
├── .prettierrc           # Prettier formatting rules
├── .prettierignore       # Prettier ignore patterns
├── package.json          # Dependencies + scripts
└── README.md             # Project documentation
```

**Key Architectural Decisions:**

1. **Vite** as the build system for fast HMR and ESM-native bundling
2. **ESLint flat config** (eslint.config.js) for modern ESLint configuration
3. **Vitest** integrated into vite.config.ts for zero-config test setup
4. **React Router v6** with declarative route definitions in App.tsx
5. **Pages-based folder structure** where each file in `src/pages/` corresponds to a route

## Components

### 1. Build System (Vite)

**File:** `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
```

The Vite configuration serves dual purpose:
- **Build configuration**: Enables the React plugin for JSX transformation and Fast Refresh
- **Test configuration**: Configures Vitest with jsdom environment and global test utilities

### 2. TypeScript Configuration

**File:** `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src"]
}
```

Key settings:
- `jsx: "react-jsx"` enables React 17+ JSX transform (no manual React import needed)
- `strict: true` enables all strict type checking options
- `moduleResolution: "bundler"` aligns with Vite's module resolution

### 3. Application Entry Point

**File:** `index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>React TypeScript App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**File:** `src/main.tsx`

```typescript
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
```

The entry point wraps the App component in:
- `StrictMode` for development warnings
- `BrowserRouter` for client-side routing context

### 4. Routing System

**File:** `src/App.tsx`

```typescript
import { Routes, Route } from 'react-router-dom';
import Navigation from './components/Navigation';
import Home from './pages/Home';
import About from './pages/About';
import NotFound from './pages/NotFound';

function App() {
  return (
    <>
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
```

**Route-to-Page Mapping:**

| Path | Page Component | Purpose |
|------|---------------|---------|
| `/` | `Home` | Landing page |
| `/about` | `About` | Secondary demonstration page |
| `*` | `NotFound` | Fallback for unmatched routes |

### 5. Page Components

**File:** `src/pages/Home.tsx`

```typescript
function Home() {
  return (
    <main>
      <h1>Home</h1>
      <p>Welcome to the React TypeScript application.</p>
    </main>
  );
}

export default Home;
```

**File:** `src/pages/About.tsx`

```typescript
function About() {
  return (
    <main>
      <h1>About</h1>
      <p>This is the about page.</p>
    </main>
  );
}

export default About;
```

**File:** `src/pages/NotFound.tsx`

```typescript
function NotFound() {
  return (
    <main>
      <h1>404 - Page Not Found</h1>
      <p>The page you are looking for does not exist.</p>
    </main>
  );
}

export default NotFound;
```

### 6. Shared Navigation Component

**File:** `src/components/Navigation.tsx`

```typescript
import { Link } from 'react-router-dom';

function Navigation() {
  return (
    <nav>
      <ul>
        <li><Link to="/">Home</Link></li>
        <li><Link to="/about">About</Link></li>
      </ul>
    </nav>
  );
}

export default Navigation;
```

### 7. ESLint Configuration

**File:** `eslint.config.js`

```typescript
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  prettier,
);
```

Key aspects:
- Uses ESLint flat config format (`eslint.config.js`)
- Includes `typescript-eslint` for TypeScript-specific rules
- Includes `eslint-plugin-react-hooks` for React hooks rules
- Extends `eslint-config-prettier` to disable conflicting formatting rules

### 8. Prettier Configuration

**File:** `.prettierrc`

```json
{
  "semi": true,
  "trailingComma": "all",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2
}
```

**File:** `.prettierignore`

```
dist
node_modules
coverage
```

### 9. Testing Infrastructure

**File:** `src/test/setup.ts`

```typescript
import '@testing-library/jest-dom';
```

**File:** `src/pages/Home.test.tsx` (Example test)

```typescript
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Home from './Home';

describe('Home', () => {
  it('renders the home page heading', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Home');
  });
});
```

### 10. CI Pipeline

**File:** `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run format:check
      - run: npm run test
```

Pipeline steps execute sequentially. If any step fails, subsequent steps are skipped and the workflow reports failure (default GitHub Actions behavior).

### 11. Pre-Commit Hooks

**File:** `.husky/pre-commit`

```bash
npx lint-staged
```

**lint-staged configuration (in `package.json`):**

```json
{
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix"],
    "*.{ts,tsx,js,jsx,json,md,css,html}": ["prettier --write"]
  }
}
```

## Interfaces

### Package.json Scripts Interface

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `vite` | Start development server with HMR |
| `build` | `tsc && vite build` | Type-check and build for production |
| `preview` | `vite preview` | Preview production build locally |
| `lint` | `eslint src/` | Run ESLint on source directory |
| `format` | `prettier --write "src/**/*.{ts,tsx,js,jsx,json,md,css}"` | Format source files |
| `format:check` | `prettier --check "src/**/*.{ts,tsx,js,jsx,json,md,css}"` | Check formatting without writing |
| `test` | `vitest --run` | Run tests in non-watch mode |
| `prepare` | `husky` | Install Git hooks |

### Dependencies Interface

**Production Dependencies:**
- `react` - UI library
- `react-dom` - DOM rendering
- `react-router-dom` - Client-side routing

**Dev Dependencies:**
- `typescript` - Type system
- `vite` - Build tool
- `@vitejs/plugin-react` - Vite React plugin
- `vitest` - Test runner
- `jsdom` - DOM simulation for tests
- `@testing-library/react` - Component testing utilities
- `@testing-library/jest-dom` - Custom Jest matchers for DOM
- `eslint` - Linter
- `typescript-eslint` - TypeScript ESLint integration
- `@eslint/js` - ESLint recommended rules
- `eslint-plugin-react-hooks` - React hooks lint rules
- `eslint-plugin-react-refresh` - React Refresh lint rules
- `eslint-config-prettier` - Disable ESLint rules conflicting with Prettier
- `prettier` - Code formatter
- `globals` - Global variable definitions for ESLint
- `husky` - Git hooks manager
- `lint-staged` - Run linters on staged files

## Data Models

This project is a scaffolding/setup task and does not define application-specific data models. The primary data structures are configuration objects defined by the respective tools (Vite, TypeScript, ESLint, etc.) as documented in the Components section above.

## Error Handling

### Build Errors
- TypeScript compilation errors are surfaced by `tsc` during the build step
- Vite reports module resolution and syntax errors during development

### Lint Errors
- ESLint reports issues to stdout with file locations and rule IDs
- In CI, lint errors cause the workflow to fail with a non-zero exit code
- In pre-commit hooks, lint-staged runs `eslint --fix` and re-stages fixed files

### Test Failures
- Vitest reports failed assertions with expected vs. actual values
- In CI, test failures cause the workflow to fail
- Tests use `--run` mode to ensure single-pass execution (no watch mode in CI)

### Routing Errors
- Unmatched URLs render the NotFound component (catch-all `*` route)
- No runtime errors are thrown for invalid routes

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Defined routes render correct page components

*For any* defined route path in the application's route configuration, navigating to that path SHALL render the page component associated with that route and no other page component.

**Validates: Requirements 6.1**

### Property 2: Unmatched routes render the fallback component

*For any* URL path that does not match any defined route in the application's route configuration, the router SHALL render the NotFound fallback component.

**Validates: Requirements 6.3**
