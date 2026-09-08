import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

# Install web-push and generate VAPID keys
print('=== Installing web-push ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npm install web-push 2>&1', timeout=120)
print(stdout.read().decode()[-200:])

print('=== Generating VAPID keys ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npx web-push generate-vapid-keys 2>&1', timeout=30)
vapid_output = stdout.read().decode()
print(vapid_output)

# Parse keys
vapid_public = ''
vapid_private = ''
for line in vapid_output.split('\n'):
    if 'Public Key:' in line:
        vapid_public = line.split('Public Key:')[1].strip()
    if 'Private Key:' in line:
        vapid_private = line.split('Private Key:')[1].strip()

print(f'Public: {vapid_public}')
print(f'Private: {vapid_private}')

# Update .env
print('=== Updating .env ===')
env_cmd = f"""cd /opt/liquid/backend && \
sed -i 's|^VAPID_PUBLIC_KEY=.*|VAPID_PUBLIC_KEY={vapid_public}|' .env 2>/dev/null; \
grep -q VAPID_PUBLIC_KEY .env || echo 'VAPID_PUBLIC_KEY={vapid_public}' >> .env; \
sed -i 's|^VAPID_PRIVATE_KEY=.*|VAPID_PRIVATE_KEY={vapid_private}|' .env 2>/dev/null; \
grep -q VAPID_PRIVATE_KEY .env || echo 'VAPID_PRIVATE_KEY={vapid_private}' >> .env; \
grep -q VAPID_SUBJECT .env || echo 'VAPID_SUBJECT=mailto:liquid.don@mail.ru' >> .env; \
cat .env"""

stdin, stdout, stderr = ssh.exec_command(env_cmd, timeout=15)
print(stdout.read().decode())

# Restart backend
print('=== Restarting backend ===')
stdin, stdout, stderr = ssh.exec_command('pm2 restart liquid-backend 2>&1')
print(stdout.read().decode()[-200:])

time.sleep(5)

# Check
print('=== Backend health ===')
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print(stdout.read().decode())

ssh.close()
