import paramiko

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

# Check if sitekey is in the built HTML
stdin, stdout, stderr = ssh.exec_command('grep -r "ysc1" /opt/liquid/frontend/.next/ 2>/dev/null | head -3')
print('In .next build:', stdout.read().decode().strip() or 'NOT FOUND')

# Check if it's in the env at build time
stdin, stdout, stderr = ssh.exec_command('grep CAPTCHA /opt/liquid/frontend/.env')
print('Server .env:', stdout.read().decode().strip())

# Check frontend logs
stdin, stdout, stderr = ssh.exec_command('pm2 logs liquid-frontend --lines 5 --nostream 2>&1')
print('Frontend logs:', stdout.read().decode()[-300:])

# Quick curl test
stdin, stdout, stderr = ssh.exec_command("curl -sk https://liquid-clean.ru -H 'Host: liquid-clean.ru' 2>/dev/null | grep -o 'ysc1[A-Za-z0-9_-]*' | head -1")
print('Captcha key in page:', stdout.read().decode().strip() or 'NOT FOUND')

ssh.close()
