import paramiko
import time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Check what we got
stdin, stdout, stderr = ssh.exec_command('ls /opt/liquid/')
print('Files:', stdout.read().decode()[:300])

# Backend
print('\n=== Backend npm install ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npm install 2>&1', timeout=300)
print(stdout.read().decode()[-300:])
print('Exit:', stdout.channel.recv_exit_status())

print('\n=== Prisma generate ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npx prisma generate 2>&1', timeout=120)
print(stdout.read().decode()[-300:])
print('Exit:', stdout.channel.recv_exit_status())

print('\n=== Prisma migrate ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/backend && npx prisma migrate deploy 2>&1', timeout=120)
print(stdout.read().decode()[-300:])
print('Exit:', stdout.channel.recv_exit_status())

# Frontend
print('\n=== Frontend npm install ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/frontend && npm install 2>&1', timeout=300)
print(stdout.read().decode()[-300:])
print('Exit:', stdout.channel.recv_exit_status())

ssh.close()
print('\nDone!')
