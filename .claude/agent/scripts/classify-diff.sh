#!/usr/bin/env bash
# Decides which conditional reviewers must run, from paths and added or removed lines of the branch diff.
# Removed lines count too: dropping a guard, an interceptor check or a sanitizer is a security change.
#
# Usage: classify-diff.sh
# Output:
#   SECURITY_REVIEW=true|false
#   VISUAL_REVIEW=true|false
#   SCREENSHOTS=<number of screenshots from the last CI gate>
#   followed by the reasons, one per line.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$(git rev-parse --show-toplevel)" || exit 1
# shellcheck source=lib.sh
source "$SCRIPT_DIR/lib.sh"

# Added or removed lines that make a change security-relevant even outside the security paths.
SECURITY_CODE_PATTERN='innerHTML|outerHTML|bypassSecurityTrust|DomSanitizer|localStorage|sessionStorage|document\.cookie|withCredentials|Authorization|Bearer|accessToken|refreshToken|canActivate|authGuard|guestGuard|isSuperAdmin|AUTH_ROLES|postMessage|BroadcastChannel|window\.open|target="_blank"|fetch\(|eval\(|new Function|http://|https://'

security_reasons=()
visual_reasons=()

is_security_path() {
  case "$1" in
    src/app/core/interceptors/* | src/app/core/guards/* | src/app/core/services/auth/*) return 0 ;;
    src/app/core/helpers/api-url/* | src/app/core/constants/api.constant.ts | src/app/core/constants/auth.constant.ts) return 0 ;;
    # Routes carry the guards: a new route without one adds no matching line.
    src/app/app.routes.ts | src/app/app.config.ts | src/main.ts | src/index.html) return 0 ;;
    src/app/pages/login/*) return 0 ;;
    src/environments/* | package.json | package-lock.json) return 0 ;;
  esac
  return 1
}

# What the user sees: templates, styles, texts, components, shared UI and the e2e scenarios.
is_visual_path() {
  local file="$1"
  [[ "$file" == *.spec.ts ]] && return 1
  case "$file" in
    src/*.html | src/*.scss | src/*.css) return 0 ;;
    src/ui/*) return 0 ;;
    src/*/constants/*.constants.ts) return 0 ;;
    e2e/specs/*) return 0 ;;
    src/app/core/* | src/*/services/* | src/*/helpers/* | src/*/models/*) return 1 ;;
    src/app/*.ts) return 0 ;;
  esac
  return 1
}

merge_base="$(git merge-base "$AGENT_BASE_REF" HEAD 2>/dev/null || echo "$AGENT_BASE_REF")"

# The file's diff against the merge base, working tree included. An untracked file counts as all added;
# a deleted file shows up as all removed.
file_diff() {
  local file="$1"
  git diff -U0 "$merge_base" -- "$file" 2>/dev/null
  if [[ -f "$file" ]] && ! git ls-files --error-unmatch -- "$file" >/dev/null 2>&1; then
    sed 's/^/+/' "$file"
  fi
}

# Comma-separated security patterns found on the diff lines (stdin) that start with the given sign: + or -.
security_matches() {
  local sign="$1"
  grep -E "^[$sign]" | grep -vE '^(\+\+\+|---) (a/|b/|/dev/null)' |
    grep -oiE "$SECURITY_CODE_PATTERN" | sort -u | paste -sd, -
}

while read -r file; do
  [[ -z "$file" ]] && continue
  if is_security_path "$file"; then
    security_reasons+=("security: path \`$file\`")
  elif [[ "$file" == src/*.ts || "$file" == src/*.html ]] && [[ "$file" != *.spec.ts ]]; then
    diff="$(file_diff "$file")"
    added="$(security_matches '+' <<<"$diff")"
    removed="$(security_matches '-' <<<"$diff")"
    changes=()
    [[ -n "$added" ]] && changes+=("adds $added")
    [[ -n "$removed" ]] && changes+=("removes $removed")
    if [[ ${#changes[@]} -gt 0 ]]; then
      security_reasons+=("security: \`$file\` $(printf '%s; ' "${changes[@]}" | sed 's/; $//')")
    fi
  fi
  if is_visual_path "$file"; then
    visual_reasons+=("visual: path \`$file\`")
  fi
done <<<"$(all_changed_files)"

screenshots=0
if [[ -d "$AGENT_SCREENSHOTS_DIR" ]]; then
  screenshots="$(find "$AGENT_SCREENSHOTS_DIR" -name '*.png' | wc -l | tr -d ' ')"
fi

echo "SECURITY_REVIEW=$([[ ${#security_reasons[@]} -gt 0 ]] && echo true || echo false)"
echo "VISUAL_REVIEW=$([[ ${#visual_reasons[@]} -gt 0 ]] && echo true || echo false)"
echo "SCREENSHOTS=$screenshots"
printf '%s\n' "${security_reasons[@]}" "${visual_reasons[@]}" | sed '/^$/d'
