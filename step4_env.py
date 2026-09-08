import paramiko
import time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Create backend .env
print('=== Creating backend .env ===')
env_content = """NODE_ENV=production
HOST=0.0.0.0
PORT=4000
DATABASE_URL=file:./dev.db
JWT_SECRET=liquid-prod-jwt-secret-2026-xK9m2pL
CORS_ORIGIN=https://liquid-clean.ru,https://www.liquid-clean.ru
ADMIN_INITIAL_EMAIL=liquid.don@mail.ru
ADMIN_INITIAL_PASSWORD=OxHtacYjUYf6lXumbSb3yBuA
ADMIN_INITIAL_NAME=Liquid Admin
SLOT_TIMEZONE=Europe/Moscow
VAPID_PUBLIC_KEY=placeholder
VAPID_PRIVATE_KEY=placeholder
VAPID_SUBJECT=mailto:liquid.don@mail.ru"""

sftp = ssh.open_sftp()
with sftp.open('/opt/liquid/backend/.env', 'w') as f:
    f.write(env_content)
sftp.close()
print('.env created')

# Generate VAPID keys
print('\n=== Generating VAPID keys ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npm install web-push 2>&1', timeout=120)
print(stdout.read().decode()[-200:])

stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && node -e "const wp=require(\'web-push\');console.log(JSON.stringify(wp.generateVAPIDKeys()))" 2>&1')
vapid_raw = stdout.read().decode().strip()
print(f'VAPID raw: {vapid_raw}')

import json
try:
    keys = json.loads(vapid_raw)
    pub = keys['publicKey']
    priv = keys['privateKey']
except:
    lines = vapid_raw.strip().split('\n')
    keys = json.loads(lines[-1].strip())
    pub = keys['publicKey']
    priv = keys['privateKey']

print(f'Public: {pub}')
print(f'Private: {priv}')

# Rewrite .env with real VAPID keys
env_content = f"""NODE_ENV=production
HOST=0.0.0.0
PORT=4000
DATABASE_URL=file:./dev.db
JWT_SECRET=liquid-prod-jwt-secret-2026-xK9m2pL
CORS_ORIGIN=https://liquid-clean.ru,https://www.liquid-clean.ru
ADMIN_INITIAL_EMAIL=liquid.don@mail.ru
ADMIN_INITIAL_PASSWORD=OxHtacYjUYf6lXumbSb3yBuA
ADMIN_INITIAL_NAME=Liquid Admin
SLOT_TIMEZONE=Europe/Moscow
VAPID_PUBLIC_KEY={pub}
VAPID_PRIVATE_KEY={priv}
VAPID_SUBJECT=mailto:liquid.don@mail.ru"""

sftp = ssh.open_sftp()
with sftp.open('/opt/liquid/backend/.env', 'w') as f:
    f.write(env_content)
sftp.close()
print('.env updated with VAPID keys')

# Prisma migrate
print('\n=== Prisma migrate ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npx prisma migrate deploy 2>&1', timeout=120)
print(stdout.read().decode()[-300:])
print('Exit:', stdout.channel.recv_exit_status())

# Seed
print('\n=== Seed ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npx tsx prisma/seed.ts 2>&1', timeout=60)
print(stdout.read().decode()[-300:])
print('Exit:', stdout.channel.recv_exit_status())

# Create frontend .env
print('\n=== Creating frontend .env ===')
frontend_env = """NEXT_PUBLIC_API_URL=/api/v1
NEXT_PUBLIC_USE_MOCKS=false
NEXT_PUBLIC_CAPTCHA_SITEKEY=ysc1_SQpL2XiA2EG4Ef0YhNjl4YkIq6d31r4r6Ryhzg5tc06dac04"""

sftp = ssh.open_sftp()
with sftp.open('/opt/liquid/frontend/.env', 'w') as f:
    f.write(frontend_env)
sftp.close()
print('Frontend .env created')

ssh.close()
print('\nDone!')
