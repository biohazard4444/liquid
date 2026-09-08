import paramiko, os, posixpath

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Clean up
ssh.exec_command('rm -rf /opt/liquid')
import time; time.sleep(2)

sftp = ssh.open_sftp()
local_base = r'C:\Users\david\Downloads\liquidActualy\liquid-v0.9'
remote_base = '/opt/liquid'

skip_dirs = {'node_modules', '.next', '.git', '.mimocode', 'docs', 'nginx', 'out', 'dist'}
skip_files = {'.env', '.env.local'}

# Collect all files first
all_files = []
for root, dirs, files in os.walk(local_base):
    dirs[:] = [d for d in dirs if d not in skip_dirs]
    for f in files:
        if f in skip_files:
            continue
        local_path = os.path.join(root, f)
        rel = os.path.relpath(local_path, local_base)
        # Convert Windows path to Linux path
        remote_path = posixpath.join(remote_base, rel.replace(os.sep, '/'))
        all_files.append((local_path, remote_path))

# Create all needed dirs
all_dirs = set()
for _, remote_path in all_files:
    all_dirs.add(posixpath.dirname(remote_path))

for d in sorted(all_dirs):
    try:
        ssh.exec_command(f'mkdir -p {d}')
    except:
        pass
time.sleep(2)

uploaded = 0
failed = 0
for local_path, remote_path in all_files:
    try:
        sftp.put(local_path, remote_path)
        uploaded += 1
    except Exception as e:
        failed += 1
        if failed <= 10:
            print(f'FAIL: {remote_path}: {e}')

sftp.close()
print(f'Uploaded: {uploaded}, Failed: {failed}')

# Verify
stdin, stdout, stderr = ssh.exec_command('find /opt/liquid -maxdepth 2 -type f | wc -l && ls /opt/liquid/backend/package.json /opt/liquid/frontend/package.json /opt/liquid/backend/prisma/schema.prisma 2>&1')
print(stdout.read().decode())
ssh.close()
