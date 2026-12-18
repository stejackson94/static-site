#!/usr/bin/env bash
# Builds the personal-site image, serves it, and checks routes behave like S3 + CloudFront.
set -euo pipefail

IMAGE=ste-personal-site-smoke
PORT=${PORT:-8089}
HERE=$(cd "$(dirname "$0")/.." && pwd)

docker build -q -t "$IMAGE" "$HERE" >/dev/null
CID=$(docker run -d --rm -p "$PORT:80" "$IMAGE")
trap 'docker stop "$CID" >/dev/null' EXIT

for _ in $(seq 1 20); do
  curl -fs -o /dev/null "http://localhost:$PORT/" && break
  sleep 0.5
done

failures=0
expect() { # expect <path> <status> [body substring]
  local body status
  body=$(curl -s -w '\n%{http_code}' "http://localhost:$PORT$1")
  status=${body##*$'\n'}
  body=${body%$'\n'*}
  if [[ "$status" != "$2" ]]; then
    echo "FAIL $1: status $status, expected $2"; failures=$((failures + 1)); return
  fi
  if [[ -n "${3:-}" && "$body" != *"$3"* ]]; then
    echo "FAIL $1: body missing \"$3\""; failures=$((failures + 1)); return
  fi
  echo "ok   $1 -> $status"
}

expect / 200 "Hey, I"
expect /cv/ 200 "Twenty First Group"
expect /blog/llm-security-work/ 200 "Giving an LLM Security Work"
expect /rss.xml 200 "<rss"
expect /nope/ 404 "Page not found"
expect /blog/nope/ 404 "Page not found"
expect /cv 301

if (( failures > 0 )); then
  echo "smoke-docker: $failures failure(s)"; exit 1
fi
echo "smoke-docker: OK"
