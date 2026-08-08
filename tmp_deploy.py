import paramiko
import sys

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())

try:
    ssh.connect('158.160.194.92', username='liquid', key_filename='C:\\Users\\david\\.ssh\\yc_key', timeout=10)
    print("Connected!")
    
    commands = [
        "echo '=== SYSTEM ===' && uname -a",
        "echo '=== DOCKER ===' && docker --version 2>/dev/null || echo NO_DOCKER",
        "echo '=== DOCKER COMPOSE ===' && docker compose version 2>/dev/null || echo NO_COMPOSE",
        "echo '=== NGINX ===' && nginx -v 2>&1 || echo NO_NGINX",
        "echo '=== GIT ===' && git --version 2>/dev/null || echo NO_GIT",
        "echo '=== UFW ===' && sudo ufw status 2>/dev/null || echo NO_UFW",
    ]
    
    for cmd in commands:
        _, stdout, stderr = ssh.exec_command(cmd)
        out = stdout.read().decode().strip()
        err = stderr.read().decode().strip()
        print(out or err)
    
    ssh.close()
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
