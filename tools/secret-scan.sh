#!/bin/bash
# Local secret scan over the working tree and the full git history. Exit 1 on a hit.
# js/cloud-config.js is allowlisted: it holds the Firebase WEB api key, which is public client config by design (access is enforced by Firestore rules), not a secret.
PAT='github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{30,}|gho_[A-Za-z0-9]{30,}|ghs_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9]{32,}|sk_live_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|ya29\.[0-9A-Za-z_-]{30,}|(password|passwd|secret|api[_-]?key|token)["'"'"' ]*[:=]["'"'"' ]*[A-Za-z0-9/+_-]{16,}'
cd "$(git rev-parse --show-toplevel)"
fail=0
echo "== working tree"; out=$(git grep -nIE "$PAT" -- . ':!package-lock.json' ':!js/vendor' ':!js/cloud-config.js' ':!tools/secret-scan.sh' | cut -c1-140); [ -n "$out" ] && { echo "$out"; fail=1; }
echo "== history ($(git rev-list --count HEAD) commits)"
git log -p --all -G"$PAT" --pretty=format:'COMMIT %h' -- . ':!package-lock.json' ':!js/vendor' ':!js/cloud-config.js' ':!tools/secret-scan.sh' | grep -E "^COMMIT|^\+.*($PAT)" | cut -c1-140 | head -40 > /tmp/ss.out; [ -s /tmp/ss.out ] && { cat /tmp/ss.out; fail=1; }
echo "== env files in history"; git log --all --name-only --pretty=format: | grep -E '(^|/)\.env|\.pem$|\.key$|id_rsa|service-account' | sort -u > /tmp/ss2.out; [ -s /tmp/ss2.out ] && { cat /tmp/ss2.out; fail=1; }
[ $fail = 0 ] && echo "CLEAN" || echo "FINDINGS ABOVE"
exit $fail
