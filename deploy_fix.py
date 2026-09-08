import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

sftp = ssh.open_sftp()
local_base = r'C:\Users\david\Downloads\liquidActualy\liquid-v0.9'

# Upload changed files
files_to_upload = [
    (r'frontend\src\lib\hooks\use-asset-loading.ts', '/opt/liquid/frontend/src/lib/hooks/use-asset-loading.ts'),
    (r'frontend\src\components\ui\preloader.tsx', '/opt/liquid/frontend/src/components/ui/preloader.tsx'),
    (r'frontend\src\components\layout\ClientShell.tsx', '/opt/liquid/frontend/src/components/layout/ClientShell.tsx'),
    (r'frontend\.env.production', '/opt/liquid/frontend/.env.production'),
    (r'frontend\.env.local', '/opt/liquid/frontend/.env.local'),
]

for local_rel, remote_path in files_to_upload:
    local_path = f'{local_base}\\{local_rel}'
    try:
        sftp.put(local_path, remote_path)
        print(f'Uploaded: {local_rel}')
    except Exception as e:
        print(f'FAIL: {local_rel}: {e}')

sftp.close()

# Also update .env on server for production
print('\n=== Updating server .env ===')
stdin, stdout, stderr = ssh.exec_command(
    'cd /opt/liquid/frontend && '
    'grep -q CAPTCHA_SITEKEY .env 2>/dev/null && echo "already set" || '
    'echo "NEXT_PUBLIC_CAPTCHA_SITEKEY=ysc1_SQpL2XiA2EG4Ef0YhNjl4YkIq6d31r4r6Ryhzg5tc06dac04" >> .env && echo "added"'
)
print(stdout.read().decode().strip())

# Verify
stdin, stdout, stderr = ssh.exec_command('grep CAPTCHA /opt/liquid/frontend/.env')
print('Server env:', stdout.read().decode().strip())

# Rebuild frontend
print('\n=== Rebuilding frontend ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/frontend && npm run build 2>&1', timeout=300)
out = stdout.read().decode()
print(out[-800:])
print('Exit:', stdout.channel.recv_exit_status())

# Restart frontend
print('\n=== Restarting frontend ===')
stdin, stdout, stderr = ssh.exec_command('pm2 restart liquid-frontend 2>&1')
print(stdout.read().decode()[-200:])

time.sleep(3)

# Test
print('\n=== Testing ===')
stdin, stdout, stderr = ssh.exec_command("curl -sk -o /dev/null -w '%{http_code}' https://liquid-clean.ru")
print('HTTPS:', stdout.read().decode().strip())

ssh.close()
print('\nDone!')
