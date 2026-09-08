import paramiko
import time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Configure git to use deploy key
cmds = [
    ('Configure git SSH', 'mkdir -p /root/.ssh && chmod 700 /root/.ssh && echo "Host github.com\n  IdentityFile /root/.ssh/github_deploy\n  StrictHostKeyChecking no" > /root/.ssh/config && chmod 600 /root/.ssh/config'),
    ('Test GitHub SSH', 'ssh -T git@github.com 2>&1 || true'),
    ('Clone repo', 'cd /opt && git clone git@github.com:biohazard4444/liquid.git liquid 2>&1'),
]

for label, cmd in cmds:
    print(f'\n=== {label} ===')
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=60)
    out = stdout.read().decode()
    err = stderr.read().decode()
    if out: print(out[-500:])
    if err: print('ERR:', err[-300:])
    exit_code = stdout.channel.recv_exit_status()
    print(f'Exit: {exit_code}')
    if exit_code != 0 and label != 'Test GitHub SSH':
        print(f'FAILED at: {label}')
        ssh.close()
        exit(1)

ssh.close()
print('\nClone done!')
