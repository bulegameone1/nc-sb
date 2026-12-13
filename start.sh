#!/bin/sh
UUID="${UUID:-c0353345-c422-449e-8054-cffa307f7c59}"
cat > /app/sb.json <<JSON
{
  "log": { "level": "warn" },
  "inbounds": [{
    "type": "vmess", "tag": "vmess-ws", "listen": "127.0.0.1", "listen_port": 10000,
    "users": [{ "uuid": "$UUID", "alterId": 0 }],
    "transport": { "type": "ws", "path": "/$UUID-vm", "early_data_header_name": "Sec-WebSocket-Protocol" }
  }],
  "outbounds": [{ "type": "direct", "tag": "direct" }]
}
JSON
sing-box run -c /app/sb.json &
exec node /app/server.js
