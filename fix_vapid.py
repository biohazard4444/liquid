import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

# Generate VAPID keys and write directly
cmd = """cd /opt/liquid/backend && \
VAPID_OUTPUT=$(npx web-push generate-vapid-keys 2>&1) && \
VAPID_PUBLIC=$(echo "$VAPID_OUTPUT" | grep "Public Key:" | sed 's/Public Key: //' | tr -d '[:space:]') && \
VAPID_PRIVATE=$(echo "$VAPID_OUTPUT" | grep "Private Key:" | sed 's/Private Key: //' | tr -d '[:space:]') && \
echo "PUB=$VAPID_PUBLIC" && \
echo "PRIV=$VAPID_PRIVATE" && \
sed -i "s|^VAPID_PUBLIC_KEY=.*|VAPID_PUBLIC_KEY=$VAPID_PUBLIC|" .env && \
sed -i "s|^VAPID_PRIVATE_KEY=.*|VAPID_PRIVATE_KEY=$VAPID_PRIVATE|" .env && \
grep VAPID .env"""

stdin, stdout, stderr = ssh.exec_command(cmd, timeout=30)
print(stdout.read().decode())

# Restart backend
stdin, stdout, stderr = ssh.exec_command('pm2 restart liquid-backend 2>&1')
print(stdout.read().decode()[-100:])

time.sleep(5)

# Check health
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print('Health:', stdout.read().decode())

ssh.close()
