import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

# Backend health
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print('Backend health:', stdout.read().decode())

# Frontend
stdin, stdout, stderr = ssh.exec_command("curl -s -o /dev/null -w '%{http_code}' http://localhost:3000")
print('Frontend:', stdout.read().decode().strip())

# PM2
stdin, stdout, stderr = ssh.exec_command('pm2 list')
print(stdout.read().decode())

ssh.close()
