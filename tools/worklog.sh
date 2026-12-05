#!/usr/bin/env bash
# مؤقت العمل الحقيقي: كل تشغيل يسجّل بدايته ونهايته بالثانية في docs/worklog.tsv،
# فتصير التقديرات القادمة مقيسة لا مُخمَّنة.
set -u
f="$(cd "$(dirname "$0")/.." && pwd)/docs/worklog.tsv"
[ -f "$f" ] || printf 'ts\tkind\tlabel\n' > "$f"
now=$(date +%s)
case "${1:-report}" in
  start|stop)
    printf '%s\t%s\t%s\n' "$now" "$1" "${2:-}" >> "$f"
    printf '%s %s %s\n' "$(date -d "@$now" +%H:%M:%S)" "$1" "${2:-}"
    ;;
  report)
    awk -F'\t' 'NR>1 && $2=="start"{s=$1;l=$3} NR>1 && $2=="stop" && s{printf "%7.1f min  %s\n", ($1-s)/60, l; s=0}' "$f"
    ;;
  *) echo "usage: worklog.sh start|stop|report [label]" >&2; exit 2;;
esac
