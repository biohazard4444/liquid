import paramiko, time, json

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

# Generate VAPID keys with node
cmd = """cd /opt/liquid/backend && node -e "
const webpush = require('web-push');
const vapidKeys = webpush.generateVAPIDKeys();
console.log(JSON.stringify(vapidKeys));
" 2>&1"""

stdin, stdout, stderr = ssh.exec_command(cmd, timeout=30)
out = stdout.read().decode().strip()
print('Raw output:', repr(out))

# Parse JSON
try:
    keys = json.loads(out)
    pub = keys['publicKey']
    priv = keys['privateKey']
    print(f'Public: {pub}')
    print(f'Private: {priv}')
except Exception as e:
    print(f'Parse error: {e}')
    # Try reading line by line
    lines = out.strip().split('\n')
    last_line = lines[-1].strip()
    print(f'Last line: {repr(last_line)}')
    keys = json.loads(last_line)
    pub = keys['publicKey']
    priv = keys['privateKey']

# Write .env
env_content = f"""NODE_ENV=production
HOST=0.0.0.0
PORT=4000
DATABASE_URL=file:./dev.db
JWT_SECRET=liquid-prod-secret-2026-change-me
CORS_ORIGIN=https://liquid-clean.ru,https://www.liquid-clean.ru
ADMIN_INITIAL_EMAIL=liquid.don@mail.ru
ADMIN_INITIAL_PASSWORD=OxHtacYjUYf6lXumbSb3yBuA
ADMIN_INITIAL_NAME=Liquid Admin
SLOT_TIMEZONE=Europe/Moscow
VAPID_PUBLIC_KEY={pub}
VAPID_PRIVATE_KEY={priv}
VAPID_SUBJECT=mailto:liquid.don@mail.ru
"""

sftp = ssh.open_sftp()
with sftp.open('/opt/liquid/backend/.env', 'w') as f:
    f.write(env_content)
sftp.close()
print('.env written')

# Verify
stdin, stdout, stderr = ssh.exec_command('grep VAPID /opt/liquid/backend/.env')
print(stdout.read().decode())

# Restart backend
stdin, stdout, stderr = ssh.exec_command('pm2 restart liquid-backend 2>&1')
print(stdout.read().decode()[-100:])

time.sleep(5)

# Health check
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print('Health:', stdout.read().decode())

# PM2 status
stdin, stdout, stderr = ssh.exec_command('pm2 list')
print(stdout.read().decode())

ssh.close()
