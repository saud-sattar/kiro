# React TypeScript App

A modern React + TypeScript web application built with Vite.

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm

### Install Dependencies

```bash
npm install
```

### Start Development Server

```bash
npm run dev
```

The development server starts with hot module replacement (HMR) enabled. Open [http://localhost:5173](http://localhost:5173) in your browser.

## Available Scripts

### Linting

```bash
npm run lint
```

Runs ESLint against the `src/` directory to check for code quality issues.

### Formatting

```bash
npm run format
```

Formats all source files with Prettier.

```bash
npm run format:check
```

Checks that all source files are properly formatted without making changes.

### Testing

```bash
npm run test
```

Runs all tests using Vitest in single-run mode.

### Build

```bash
npm run build
```

Type-checks with TypeScript and builds the application for production.

### Preview

```bash
npm run preview
```

Serves the production build locally for previewing.

## Project Structure

```
├── .github/workflows/    # CI pipeline (GitHub Actions)
├── .husky/               # Pre-commit hook scripts
├── public/               # Static assets served without processing
├── src/
│   ├── components/       # Shared reusable components
│   │   └── Navigation.tsx
│   ├── pages/            # Page-level components (route targets)
│   │   ├── About.tsx
│   │   ├── Home.tsx
│   │   └── NotFound.tsx
│   ├── test/             # Test setup and utilities
│   │   └── setup.ts
│   ├── App.tsx           # Root component with Router
│   └── main.tsx          # Application entry point
├── index.html            # Vite HTML entry point
├── vite.config.ts        # Build + test configuration
├── tsconfig.json         # TypeScript compiler options
├── eslint.config.js      # ESLint flat config
├── .prettierrc           # Prettier formatting rules
├── .prettierignore       # Prettier ignore patterns
└── package.json          # Dependencies + scripts
```

## Pre-Commit Hooks

This project uses Husky and lint-staged to automatically lint and format staged files before each commit. After installing dependencies, hooks are set up automatically via the `prepare` script.

## CI Pipeline

The GitHub Actions workflow runs on pushes to `main` and pull requests. It executes:

1. `npm ci` - Install dependencies
2. `npm run lint` - Check for lint errors
3. `npm run format:check` - Verify formatting
4. `npm run test` - Run the test suite
