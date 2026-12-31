#!/bin/sh
# 洩漏掃描（不依賴 akv）：掃版本庫內文字檔，命中即失敗，內容不外印。
#   sh tools/secret-scan.sh              # 全部 tracked 檔
#   sh tools/secret-scan.sh --staged     # 已 stage 的變更（對位 akv leaks --staged）
#   sh tools/secret-scan.sh --commit SHA # 該提交動到的檔（CI 用）
# 離開碼 0 乾淨／1 命中／2 用法錯誤
set -u
cd "$(git rev-parse --show-toplevel)" || exit 2
MODE="all"; ARG="${1:-}"
if [ "$ARG" = "--staged" ]; then MODE="staged"
elif [ "$ARG" = "--commit" ]; then MODE="commit"; SHA="${2:?--commit needs a sha}"
elif [ -n "$ARG" ]; then echo "unknown option: $ARG" >&2; exit 2; fi

TEXT_RE='\.(js|mjs|cjs|ts|tsx|json|md|txt|html|css|ya?ml|sh|py|toml|ini|conf|env|xml|svg|sql)$'
case "$MODE" in
  staged) FILES=$(git diff --cached --name-only --diff-filter=ACM) ;;
  commit) FILES=$(git show --name-only --pretty=format: "$SHA" --diff-filter=ACM) ;;
  *)      FILES=$(git ls-files) ;;
esac
FILES=$(printf '%s\n' "$FILES" | grep -Ev '^(node_modules|frontend/dist|\.git)(/|$)|/\.(wrangler|svelte-kit)/|/coverage/' |
        grep -Ei "$TEXT_RE" | sort -u)
if [ -z "$FILES" ]; then echo "secret-scan: 沒有可掃的檔案"; exit 0; fi
SCANNED=$(printf '%s\n' "$FILES" | grep -c .)

PAT='AKIA[0-9A-Z]{16}'
PAT="$PAT|gh[pousr]_[A-Za-z0-9]{36}"
PAT="$PAT|github_pat_[A-Za-z0-9_]{22,}"
PAT="$PAT|xox[abprs]-[A-Za-z0-9-]{10,}"
PAT="$PAT|AIza[0-9A-Za-z_-]{35}"
PAT="$PAT|sk_(live|test)_[A-Za-z0-9]{16,}"
PAT="$PAT|sk-(ant-|proj-)?[A-Za-z0-9]{24,}"
PAT="$PAT|eyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}"
PAT="$PAT|sb_secret_[A-Za-z0-9_-]{20,}"
PAT="$PAT|sbp_[0-9a-f]{40}"
PAT="$PAT|-----BEGIN [A-Z ]*PRIVATE KEY-----"
# 自訂前綴：.secret-patterns 每行一條 grep -E 片段（# 開頭為註解）
if [ -f .secret-patterns ]; then
  while IFS= read -r _p; do
    case "$_p" in ""|\#*) continue;; esac
    PAT="$PAT|$_p"
  done < .secret-patterns
fi
ALLOW='EXAMPLE|example|xxxx|<your|\$\{|\$[A-Z_]+|redacted|placeholder|…|sk-\.\.\.|sk-cpa-…'
OUT=/tmp/secret-scan.out; : > "$OUT"
printf '%s\n' "$FILES" | while IFS= read -r f; do
  [ -f "$f" ] || continue
  L=$(grep -nEI -e "$PAT" -- "$f" 2>/dev/null | grep -Ev "$ALLOW" | cut -d: -f1 | tr '\n' ' ')
  [ -n "$L" ] && echo "  x $f (line $L)" >> "$OUT"
done
if [ "${SECRET_SCAN_ENTROPY:-1}" = "1" ]; then
  printf '%s\n' "$FILES" | xargs awk -f tools/entropy.awk 2>/dev/null |
  while IFS= read -r r; do
    f=${r%%:*}; ln=${r#*:}; ln=${ln%% *}
    echo "  x $f (line $ln entropy)" >> "$OUT"
  done
fi
sort -u -o "$OUT" "$OUT"
cat "$OUT"
N=$(grep -c '^  x ' "$OUT" 2>/dev/null || true)
echo "secret-scan: mode=$MODE files=$SCANNED"
[ "${N:-0}" -gt 0 ] && { echo "FAIL: $N file(s) may contain secrets (values hidden)"; exit 1; }
echo "OK: no secret patterns matched"; exit 0
