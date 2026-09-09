#!/usr/bin/env bash
set -euo pipefail

# Limit the MSS advertised to HTTPS clients without changing firewall access.
# A conservative value avoids oversized TLS ClientHello segments on bad paths.
rule=(-p tcp --sport 443 --tcp-flags SYN,RST SYN -m comment --comment liquid-https-mss -j TCPMSS --set-mss 1200)
case "${1:-apply}" in
  apply)
    if ! /usr/sbin/iptables -w -t mangle -C OUTPUT "${rule[@]}" 2>/dev/null; then
      /usr/sbin/iptables -w -t mangle -I OUTPUT 1 "${rule[@]}"
    fi
    ;;
  remove)
    if /usr/sbin/iptables -w -t mangle -C OUTPUT "${rule[@]}" 2>/dev/null; then
      /usr/sbin/iptables -w -t mangle -D OUTPUT "${rule[@]}"
    fi
    ;;
  *) echo "Usage: $0 [apply|remove]" >&2; exit 2 ;;
esac
