import paramiko
import time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')

for attempt in range(5):
    try:
        ssh = paramiko.SSHClient()
        ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=10, allow_agent=False, look_for_keys=False)
        print(f'Connected on attempt {attempt+1}')

        # Stop services
        ssh.exec_command('pm2 kill 2>/dev/null')
        ssh.exec_command('systemctl stop nginx 2>/dev/null')
        time.sleep(1)

        # Clean
        stdin, stdout, stderr = ssh.exec_command('rm -rf /opt/liquid && echo cleaned')
        print(stdout.read().decode().strip())

        # Generate SSH key for GitHub
        print('=== Generating SSH key ===')
        stdin, stdout, stderr = ssh.exec_command('ssh-keygen -t ed25519 -f /root/.ssh/github_deploy -N "" -C "deploy@liquid" 2>&1')
        print(stdout.read().decode()[-200:])

        # Show public key
        stdin, stdout, stderr = ssh.exec_command('cat /root/.ssh/github_deploy.pub')
        pub_key = stdout.read().decode().strip()
        print(f'Public key: {pub_key}')

        ssh.close()
        break
    except Exception as e:
        print(f'Attempt {attempt+1}: {type(e).__name__}')
        time.sleep(15)
