#!/usr/bin/env bash
# Shared helpers for the agent pipeline scripts. Source this file, don't execute it.

AGENT_RUN_DIR="${AGENT_RUN_DIR:-.agent/run}"
AGENT_BASE_REF="${AGENT_BASE_REF:-origin/develop}"
AGENT_BASE_BRANCH="${AGENT_BASE_BRANCH:-develop}"
AGENT_SCREENSHOTS_DIR="$AGENT_RUN_DIR/screenshots"

LABEL_TRIGGER="agent"
LABEL_IN_PROGRESS="agent:in-progress"
LABEL_DONE="agent:done"
LABEL_BLOCKED="agent:blocked"

AGENT_BRANCH_PREFIX="claude/issue-"

ensure_run_dir() {
  mkdir -p "$AGENT_RUN_DIR"
}

# Every file this branch touches: committed since the merge base, staged, unstaged and untracked.
all_changed_files() {
  {
    git diff --name-only "$AGENT_BASE_REF"...HEAD 2>/dev/null || true
    git diff --name-only --cached
    git diff --name-only
    git ls-files --others --exclude-standard
  } | sed '/^$/d' | sort -u
}

# Changes made after the last checkpoint (`git add -A`): unstaged and untracked files.
# The pipeline stages accepted work, so this is exactly what the last agent changed.
unstaged_files() {
  {
    git diff --name-only
    git ls-files --others --exclude-standard
  } | sed '/^$/d' | sort -u
}

range_files() {
  git diff --name-only "$1"
}

# Files owned by qa: Vitest unit specs, Playwright specs and their API mocks.
is_test_file() {
  case "$1" in
    *.spec.ts | e2e/specs/* | e2e/mocks/*) return 0 ;;
  esac
  return 1
}

# Paths no agent may change during an unattended run: secrets, CI, the pipeline itself, dependencies,
# and every config that could weaken a check (coverage thresholds, lint rules, the e2e guard rails).
is_forbidden_path() {
  local file="$1"
  case "$file" in
    .env | .env.*) return 0 ;;
    .github/* | .claude/* | .gitattributes) return 0 ;;
    package.json | package-lock.json) return 0 ;;
    angular.json | tsconfig*.json | eslint.config.js | .prettierrc | .prettierignore | .editorconfig) return 0 ;;
    playwright.config.ts | e2e/fixtures/* | e2e/constants/*) return 0 ;;
    src/environments/*) return 0 ;;
    dist/* | coverage/* | node_modules/* | .angular/* | test-results/* | playwright-report/*) return 0 ;;
  esac
  return 1
}

# Prints a JSON field of a file, or nothing when the file or field is missing.
json_field() {
  local file="$1" field="$2"
  node -e '
    try {
      const data = require(require("path").resolve(process.argv[1]));
      const value = data[process.argv[2]];
      if (value !== undefined && value !== null) process.stdout.write(String(value));
    } catch {}
  ' "$file" "$field"
}
