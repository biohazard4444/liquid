import paramiko

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

# Check captcha in build
stdin, stdout, stderr = ssh.exec_command('grep -r "ysc1_SQpL2XiA2EG4Ef0YhNjl4YkIq6d31r4r6Ryhzg5tc06dac04" /opt/liquid/frontend/.next/ 2>/dev/null | wc -l')
count = stdout.read().decode().strip()
print(f'Captcha sitekey found in {count} files in build')

# Check it appears in page
stdin, stdout, stderr = ssh.exec_command("curl -sk https://liquid-clean.ru -H 'Host: liquid-clean.ru' 2>/dev/null | grep -o 'ysc1[A-Za-z0-9_-]*' | head -1")
key_in_page = stdout.read().decode().strip()
print(f'Captcha key in page: {key_in_page}')

# Backend health
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print(f'Backend: {stdout.read().decode().strip()}')

# Frontend
stdin, stdout, stderr = ssh.exec_command("curl -s -o /dev/null -w '%{http_code}' http://localhost:3000")
print(f'Frontend: {stdout.read().decode().strip()}')

ssh.close()
