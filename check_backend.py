import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)

print('=== Backend logs ===')
stdin, stdout, stderr = ssh.exec_command('pm2 logs liquid-backend --lines 30 --nostream 2>&1')
print(stdout.read().decode())

print('\n=== Backend error log ===')
stdin, stdout, stderr = ssh.exec_command('cat /root/.pm2/logs/liquid-backend-error.log 2>/dev/null | tail -30')
print(stdout.read().decode())

print('\n=== Check if port 4000 is listening ===')
stdin, stdout, stderr = ssh.exec_command("ss -tlnp | grep 4000")
print(stdout.read().decode())

ssh.close()
