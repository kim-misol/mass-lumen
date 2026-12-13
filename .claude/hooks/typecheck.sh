#!/bin/sh
# TS 파일을 고쳤을 때만 타입 검사. 오류는 앞 15줄만 돌려준다.
file=$(jq -r '.tool_input.file_path // empty')
case "$file" in *.ts|*.tsx) ;; *) exit 0 ;; esac
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -x node_modules/.bin/tsc ] || exit 0
out=$(node_modules/.bin/tsc --noEmit --incremental --tsBuildInfoFile .expo/tsc.tsbuildinfo 2>&1) && exit 0
printf '%s\n' "$out" | head -15 >&2
exit 2
