import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Kill any existing PM2
ssh.exec_command('pm2 kill 2>/dev/null')
time.sleep(1)

# Start backend
print('=== Starting backend ===')
stdin, stdout, stderr = ssh.exec_command(
    "cd /opt/liquid/backend && pm2 start 'node --import tsx src/server.ts' --name liquid-backend 2>&1",
    timeout=30
)
print(stdout.read().decode()[-300:])

# Start frontend
print('=== Starting frontend ===')
stdin, stdout, stderr = ssh.exec_command(
    "cd /opt/liquid/frontend && pm2 start 'npx next start -p 3000' --name liquid-frontend 2>&1",
    timeout=30
)
print(stdout.read().decode()[-300:])

time.sleep(5)

# PM2 save
print('=== PM2 save ===')
stdin, stdout, stderr = ssh.exec_command('pm2 save 2>&1')
print(stdout.read().decode()[-200:])

# Status
print('=== PM2 list ===')
stdin, stdout, stderr = ssh.exec_command('pm2 list')
print(stdout.read().decode())

# Test backend
print('=== Backend health ===')
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print(stdout.read().decode())

# Test frontend
print('=== Frontend ===')
stdin, stdout, stderr = ssh.exec_command("curl -s -o /dev/null -w '%{http_code}' http://localhost:3000")
print('Status:', stdout.read().decode().strip())

ssh.close()
