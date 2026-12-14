#!/usr/bin/env bash
# Deterministic CI gate for the agent pipeline: the same checks as .github/workflows/ci.yml,
# plus automatic fixes, the browser (e2e) run with screenshots and the forbidden-path guard.
#
# Usage: ci-gate.sh
# Writes .agent/run/ci-report.md (with a route per failure: coder or qa), logs to .agent/run/ci-logs/
# and the e2e screenshots to .agent/run/screenshots/ (they feed the visual review and the PR).
# On a clean guard it checkpoints the working tree with `git add -A` (auto-fixes included).
# Exit 0 = pass, 1 = fail.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$(git rev-parse --show-toplevel)" || exit 1
# shellcheck source=lib.sh
source "$SCRIPT_DIR/lib.sh"

export CI=true FORCE_COLOR=0 NO_COLOR=1 NG_CLI_ANALYTICS=false

LOG_TAIL_LINES=80
ensure_run_dir
logs="$AGENT_RUN_DIR/ci-logs"
report="$AGENT_RUN_DIR/ci-report.md"
e2e_json="$AGENT_RUN_DIR/e2e.json"
rm -rf "$logs" "$AGENT_SCREENSHOTS_DIR"
mkdir -p "$logs" "$AGENT_SCREENSHOTS_DIR"

# Each failure: "step|route|log file". Route tells the orchestrator which agent fixes it.
failures=()
auto_fixed=()
notes=()

run_step() {
  local name="$1"
  shift
  "$@" >"$logs/$name.log" 2>&1
}

# 1. Build
build_ok=true
if ! run_step build npm run build; then
  build_ok=false
  failures+=("build|coder|build.log")
fi

# 2. Prettier: fix automatically, report only what stays broken.
if ! run_step format npm run format:check; then
  run_step format-write npm run format
  if run_step format npm run format:check; then
    auto_fixed+=("prettier (npm run format)")
  else
    failures+=("format|coder|format.log")
  fi
fi

# 3. ESLint (angular-eslint): --fix first, the rest goes to coder.
if ! run_step lint npm run lint; then
  run_step lint-fix npx ng lint --fix
  if run_step lint npm run lint; then
    auto_fixed+=("ng lint --fix")
  else
    failures+=("lint|coder|lint.log")
  fi
fi

# 4. Unit tests (Vitest) with the coverage thresholds from angular.json.
#    Failing tests or a compile error go to coder, a coverage miss alone goes to qa.
if $build_ok; then
  if ! run_step tests npm run test; then
    if grep -qE '(Tests|Test Files) .*[0-9]+ failed' "$logs/tests.log"; then
      # Vitest's "Failed Tests" section: the names and assertion errors, without the build noise.
      sed -n '/Failed Tests/,/Test Files/p' "$logs/tests.log" >"$logs/failing-tests.log"
      [[ -s "$logs/failing-tests.log" ]] || grep -E 'FAIL|×' "$logs/tests.log" >"$logs/failing-tests.log"
      failures+=("tests|coder|failing-tests.log")
    elif grep -qiE 'does not meet .*threshold' "$logs/tests.log"; then
      grep -iE 'does not meet .*threshold' "$logs/tests.log" >"$logs/coverage.log"
      sed -n '/Coverage summary/,$p' "$logs/tests.log" >>"$logs/coverage.log"
      failures+=("coverage|qa|coverage.log")
    else
      failures+=("tests|coder|tests.log")
    fi
  fi
else
  notes+=("unit tests skipped: the build failed")
fi

# 5. Browser tests (Playwright, mocked API). Each test's capture() writes a screenshot.
#    A failure goes to coder; coder answers with test-dispute when the scenario itself is wrong.
if $build_ok; then
  rm -f "$e2e_json"
  if ! E2E_SCREENSHOTS_DIR="$AGENT_SCREENSHOTS_DIR" E2E_REPORT_FILE="$e2e_json" run_step e2e npm run e2e; then
    node -e '
      const fs = require("fs");
      const file = process.argv[1];
      const lines = [];
      if (!fs.existsSync(file)) {
        lines.push("No JSON report: the dev server or the Playwright config failed. See e2e.log.");
      } else {
        const report = JSON.parse(fs.readFileSync(file, "utf8"));
        const strip = (text) => (text ?? "").replace(/\u001b\[[0-9;]*m/g, "");
        const walk = (suite, titles) => {
          const path = suite.title ? [...titles, suite.title] : titles;
          for (const spec of suite.specs ?? []) {
            for (const test of spec.tests ?? []) {
              const failed = (test.results ?? []).filter((r) => r.status !== "passed" && r.status !== "skipped");
              if (failed.length === 0) continue;
              lines.push(`## ${[...path, spec.title].join(" › ")}  (${spec.file}:${spec.line})`);
              for (const result of failed) {
                for (const error of result.errors ?? [result.error].filter(Boolean)) {
                  lines.push(strip(error.message).slice(0, 1500));
                }
                for (const attachment of result.attachments ?? []) {
                  if (attachment.path) lines.push(`attachment (${attachment.name}): ${attachment.path}`);
                }
              }
              lines.push("");
            }
          }
          for (const child of suite.suites ?? []) walk(child, path);
        };
        for (const suite of report.suites ?? []) walk(suite, []);
        for (const error of report.errors ?? []) lines.push(strip(error.message));
      }
      fs.writeFileSync(process.argv[2], lines.join("\n"));
    ' "$e2e_json" "$logs/failing-e2e.log"
    failures+=("e2e|coder|failing-e2e.log")
  fi
else
  notes+=("e2e skipped: the build failed")
fi
screenshot_count="$(find "$AGENT_SCREENSHOTS_DIR" -name '*.png' | wc -l | tr -d ' ')"
notes+=("screenshots: $screenshot_count in \`$AGENT_SCREENSHOTS_DIR\`")

# 6. Forbidden paths.
guard_ok=true
if ! bash "$SCRIPT_DIR/diff-guard.sh" --scope any >"$logs/guard.log" 2>&1; then
  guard_ok=false
  failures+=("guard|coder|guard.log")
fi

# Checkpoint the accepted state (including auto-fixes) unless the guard found forbidden changes.
if $guard_ok; then
  git add -A
fi

status="pass"
[[ ${#failures[@]} -gt 0 ]] && status="fail"
routes="$(printf '%s\n' "${failures[@]}" | cut -d'|' -f2 | sort -u | paste -sd, -)"

{
  echo "# CI gate: ${status^^}"
  echo
  if [[ ${#auto_fixed[@]} -gt 0 ]]; then
    echo "Auto-fixed: ${auto_fixed[*]}"
    echo
  fi
  for note in "${notes[@]}"; do
    echo "> $note"
  done
  [[ ${#notes[@]} -gt 0 ]] && echo
  if [[ "$status" == "fail" ]]; then
    echo "| step | route | log |"
    echo "| --- | --- | --- |"
    for failure in "${failures[@]}"; do
      IFS='|' read -r step route log <<<"$failure"
      echo "| $step | $route | \`$logs/$log\` |"
    done
    for failure in "${failures[@]}"; do
      IFS='|' read -r step route log <<<"$failure"
      echo
      echo "## $step (route: $route)"
      echo
      echo '```'
      tail -n "$LOG_TAIL_LINES" "$logs/$log" 2>/dev/null
      echo '```'
    done
  fi
} >"$report"

head -n 20 "$report"
echo "CI_GATE_STATUS=$status"
echo "CI_GATE_ROUTES=${routes:-none}"
echo "CI_GATE_REPORT=$report"
echo "CI_GATE_SCREENSHOTS=$screenshot_count"
[[ "$status" == "pass" ]]
