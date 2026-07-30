# Contributing to noolmatch

Thank you for considering contributing to noolmatch! This document provides guidelines and information for contributors.

## Code of Conduct

This project adheres to the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## How to Contribute

### Reporting Bugs

1. Check [existing issues](https://github.com/noolinc/noolmatch/issues) to avoid duplicates
2. Open a new issue using the **Bug Report** template
3. Include:
   - Node.js version
   - noolmatch version
   - Minimal reproduction case
   - Expected vs actual behavior

### Suggesting Features

1. Check [existing issues](https://github.com/noolinc/noolmatch/issues) for similar requests
2. Open a new issue using the **Feature Request** template
3. Explain the use case and expected behavior

### Submitting Pull Requests

1. **Fork** the repository
2. **Clone** your fork:
   ```bash
   git clone git@github.com:your-username/noolmatch.git
   cd noolmatch
   ```
3. **Install** dependencies:
   ```bash
   npm install
   ```
4. **Create** a branch:
   ```bash
   git checkout -b feature/my-feature
   ```
5. **Make** your changes
6. **Add** tests for your changes
7. **Run** the full test suite:
   ```bash
   npm test
   npm run lint
   ```
8. **Commit** your changes:
   ```bash
   git commit -m "feat: add new feature"
   ```
9. **Push** to your fork:
   ```bash
   git push origin feature/my-feature
   ```
10. **Open** a Pull Request

### Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` new feature
- `fix:` bug fix
- `docs:` documentation changes
- `test:` adding or updating tests
- `perf:` performance improvements
- `refactor:` code refactoring
- `chore:` maintenance tasks

### Pull Request Guidelines

- Keep PRs focused on a single change
- Include tests for new functionality
- Update documentation if needed
- Ensure all CI checks pass
- Fill out the PR template completely

## Development Setup

### Prerequisites

- Node.js >= 18
- npm

### Commands

```bash
npm install          # Install dependencies
npm run build        # Build the project
npm test             # Run tests
npm run bench        # Run benchmarks
npm run lint         # Type check
```

### Project Structure

```
src/
  types.ts           # TypeScript interfaces
  braces.ts          # Brace expansion
  compiler.ts        # Pattern compiler
  noolmatch.ts       # Public API
  index.ts           # Barrel export
tests/
  noolmatch.test.mjs # Test suite (413 tests)
bench/
  benchmark.mjs      # Benchmark runner
  report.mjs         # Report generator
```

## Testing

Tests use Node.js built-in test runner:

```bash
npm test                    # Run all tests
node --test --watch tests/  # Watch mode
```

Write tests for all new features. Aim for comprehensive edge case coverage.

## Benchmarks

Before and after performance changes, run benchmarks:

```bash
npm run bench
```

Include benchmark results in your PR description for performance-related changes.

## Release Process

Releases are automated via GitHub Actions:

1. Update `version` in `package.json`
2. Create a git tag:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
3. GitHub Actions will:
   - Run tests
   - Build the package
   - Publish to npm
   - Create a GitHub Release

## Questions?

Open an issue for any questions about contributing.
