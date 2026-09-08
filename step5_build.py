import paramiko
import time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Build frontend
print('=== Building frontend ===')
stdin, stdout, stderr = ssh.exec_command('cd /opt/liquid/frontend && npm run build 2>&1', timeout=600)
out = stdout.read().decode()
print(out[-800:])
print('Exit:', stdout.channel.recv_exit_status())

ssh.close()
