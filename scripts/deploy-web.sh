#!/bin/sh
# 웹 버전을 GitHub Pages(gh-pages 브랜치)에 올린다: npm run deploy:web
set -eu
cd "$(dirname "$0")/.."
if [ -n "$(ls -A src/content/private 2>/dev/null)" ]; then
  echo "src/content/private 에 파일이 있어 중단: 승인받은 전례문은 공개 배포하지 않는다" >&2
  exit 1
fi
npm run typecheck
rm -rf dist
npx expo export --platform web
touch dist/.nojekyll
remote=$(git remote get-url origin)
name=$(git config user.name)
email=$(git config user.email)
cd dist
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "웹 배포"
git push -q -f "$remote" gh-pages
