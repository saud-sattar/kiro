# Implementation Plan: React + TypeScript Setup

## Overview

Set up a complete React + TypeScript web application scaffold using Vite, including code quality tooling (ESLint, Prettier), testing infrastructure (Vitest, React Testing Library), CI pipeline (GitHub Actions), pre-commit hooks (Husky, lint-staged), client-side routing (React Router), pages-based folder structure, and project documentation.

## Tasks

- [ ] 1. Initialize Vite project with React + TypeScript
  - [ ] 1.1 Create `package.json` with all production and dev dependencies
    - Include `react`, `react-dom`, `react-router-dom` as production dependencies
    - Include `typescript`, `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `eslint`, `typescript-eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-config-prettier`, `prettier`, `globals`, `husky`, `lint-staged` as dev dependencies
    - Define all scripts: `dev`, `build`, `preview`, `lint`, `format`, `format:check`, `test`, `prepare`
    - Include `lint-staged` configuration for staged file processing
    - _Requirements: 1.1, 3.4, 4.3, 5.3, 8.2, 8.3, 8.4_

  - [ ] 1.2 Create `vite.config.ts` with React plugin and Vitest configuration
    - Configure the React plugin for JSX transformation
    - Add test configuration with `globals: true`, `environment: 'jsdom'`, and `setupFiles`
    - _Requirements: 1.2, 5.1_

  - [ ] 1.3 Create `tsconfig.json` with strict type checking and React JSX support
    - Set `jsx: "react-jsx"`, `strict: true`, `moduleResolution: "bundler"`
    - Include `src` directory
    - _Requirements: 1.3_

  - [ ] 1.4 Create `index.html` entry point referencing `src/main.tsx`
    - Add root div element and module script tag
    - _Requirements: 1.4_

- [ ] 2. Set up folder structure and core application files
  - [ ] 2.1 Create `src/main.tsx` entry point
    - Render root component wrapped in `StrictMode` and `BrowserRouter`
    - _Requirements: 1.5, 2.1_

  - [ ] 2.2 Create `src/App.tsx` with React Router route definitions
    - Import and configure `Routes` and `Route` components
    - Map `/` to Home, `/about` to About, and `*` to NotFound
    - Include the shared Navigation component
    - _Requirements: 2.4, 6.1_

  - [ ] 2.3 Create page components in `src/pages/`
    - Create `src/pages/Home.tsx` as the landing page
    - Create `src/pages/About.tsx` as the secondary page
    - Create `src/pages/NotFound.tsx` as the 404 fallback
    - _Requirements: 2.2, 6.2, 6.3_

  - [ ] 2.4 Create `src/components/Navigation.tsx` shared component
    - Use React Router `Link` components to navigate between all defined routes
    - _Requirements: 2.3, 6.4_

  - [ ] 2.5 Create `public/` directory with a placeholder `.gitkeep` file
    - Ensure the static assets directory exists in version control
    - _Requirements: 2.5_

- [ ] 3. Configure code quality tooling
  - [ ] 3.1 Create `eslint.config.js` with flat config format
    - Configure `typescript-eslint` for TypeScript rules
    - Include `eslint-plugin-react-hooks` for React hooks best practices
    - Include `eslint-plugin-react-refresh` for HMR compatibility
    - Extend `eslint-config-prettier` to prevent formatting conflicts
    - _Requirements: 3.1, 3.2, 3.3, 4.4_

  - [ ] 3.2 Create `.prettierrc` and `.prettierignore` files
    - Define formatting rules: semi, trailingComma, singleQuote, printWidth, tabWidth
    - Ignore `dist`, `node_modules`, and `coverage` directories
    - _Requirements: 4.1, 4.2_

- [ ] 4. Set up testing infrastructure
  - [ ] 4.1 Create `src/test/setup.ts` test setup file
    - Import `@testing-library/jest-dom` for custom DOM matchers
    - _Requirements: 5.2_

  - [ ] 4.2 Create `src/pages/Home.test.tsx` example test
    - Demonstrate rendering a component and asserting content with React Testing Library
    - _Requirements: 5.4, 5.5_

  - [ ]* 4.3 Write property test for route rendering
    - **Property 1: Defined routes render correct page components**
    - **Validates: Requirements 6.1**

  - [ ]* 4.4 Write property test for fallback routing
    - **Property 2: Unmatched routes render the fallback component**
    - **Validates: Requirements 6.3**

- [ ] 5. Checkpoint - Verify core setup
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Configure CI and pre-commit hooks
  - [ ] 6.1 Create `.github/workflows/ci.yml` GitHub Actions workflow
    - Trigger on push to main and pull requests to main
    - Use Node.js 20 with npm cache
    - Run `npm ci`, `npm run lint`, `npm run format:check`, `npm run test` sequentially
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [ ] 6.2 Create `.husky/pre-commit` hook and configure lint-staged
    - Create the pre-commit hook script that runs `npx lint-staged`
    - _Requirements: 8.1, 8.2, 8.3_

- [ ] 7. Add project documentation
  - [ ] 7.1 Create `README.md` with setup and usage instructions
    - Include sections for: installing dependencies, starting dev server, running lint/format/tests, and folder structure overview
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 8. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design
- The lint-staged configuration is embedded in `package.json` rather than a separate file
- ESLint uses the modern flat config format (`eslint.config.js`) rather than legacy `.eslintrc`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.3", "1.4"] },
    { "id": 1, "tasks": ["1.2", "2.5", "3.2"] },
    { "id": 2, "tasks": ["2.1", "2.3", "2.4", "3.1"] },
    { "id": 3, "tasks": ["2.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4"] },
    { "id": 5, "tasks": ["6.1", "6.2", "7.1"] }
  ]
}
```
