import paramiko, time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Stop services
print('=== Stopping services ===')
stdin, stdout, stderr = ssh.exec_command('pm2 kill 2>/dev/null; systemctl stop nginx 2>/dev/null; echo done')
print(stdout.read().decode().strip())

# Clean old deployment
print('=== Cleaning /opt/liquid ===')
stdin, stdout, stderr = ssh.exec_command('rm -rf /opt/liquid && echo cleaned')
print(stdout.read().decode().strip())

# Check git
print('=== Checking git ===')
stdin, stdout, stderr = ssh.exec_command('which git && git --version')
print(stdout.read().decode().strip())

# Try cloning (repo might be public or private)
print('=== Cloning repo ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt && git clone https://github.com/biohazard4444/liquid.git liquid 2>&1', timeout=60)
out = stdout.read().decode()
print(out[-500:])
exit_code = stdout.channel.recv_exit_status()
print(f'Exit: {exit_code}')

ssh.close()
