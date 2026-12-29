#!/bin/sh
set -eu
cd /opt/chessvision
docker run --rm -v "$PWD/certs:/etc/letsencrypt" -v "$PWD/acme:/acme" certbot/certbot renew -q
docker compose exec -T web nginx -s reload
