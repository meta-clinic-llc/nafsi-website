#!/bin/sh
set -eu

case " ${RENEWED_DOMAINS:-} " in
  *" audit.nafsihealth.com "*)
    /usr/sbin/nginx -t
    /usr/bin/systemctl reload nginx
    ;;
esac
