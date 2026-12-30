#!/bin/sh
# Two processes in one container: nginx serves the site, Node the sync behind it.
# If one of them ends, the container ends too, and Docker starts it again.
data=${DATA:-/data}
mkdir -p "$data" && chown nginx:nginx "$data"

DATA=$data su -s /bin/sh nginx -c 'exec node /srv/server/main.ts' &
nginx -g 'daemon off;' &

# Both finish what they are doing.
trap 'trap - TERM INT; kill -TERM $(jobs -p); wait; exit 0' TERM INT
wait -n
exit 1
