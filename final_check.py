import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

# PM2 startup
print('=== PM2 startup ===')
stdin, stdout, stderr = ssh.exec_command('pm2 startup systemd -u root --hp /root 2>&1')
print(stdout.read().decode()[-300:])
stdin, stdout, stderr = ssh.exec_command('pm2 save 2>&1')
print(stdout.read().decode()[-200:])

# Nginx auto-restart
print('\n=== Nginx systemd ===')
stdin, stdout, stderr = ssh.exec_command('systemctl enable nginx 2>&1')
print(stdout.read().decode())

# Final checks
print('\n=== Final HTTPS check ===')
stdin, stdout, stderr = ssh.exec_command("curl -sk -o /dev/null -w '%{http_code}' https://liquid-clean.ru")
print('HTTPS status:', stdout.read().decode().strip())

print('\n=== API check ===')
stdin, stdout, stderr = ssh.exec_command('curl -s https://liquid-clean.ru/api/v1/services -H "Host: liquid-clean.ru" 2>&1')
print(stdout.read().decode()[:300])

print('\n=== Backend health ===')
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print(stdout.read().decode())

print('\n=== PM2 list ===')
stdin, stdout, stderr = ssh.exec_command('pm2 list')
print(stdout.read().decode())

ssh.close()
print('\n=== DONE! Site is live at https://liquid-clean.ru ===')
