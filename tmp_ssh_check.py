import paramiko

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('31.31.197.40', username='u3602651', password='9gugc2vL5Zgjb6UI', timeout=10)

cmd = "ls -la ~/www/liquid-clean.ru/ 2>/dev/null; echo '---'; ps aux 2>/dev/null | grep -E 'node|nginx|apache|httpd' | grep -v grep | head -5"
_, out, err = ssh.exec_command(cmd, timeout=10)
print(out.read().decode())
print(err.read().decode())
ssh.close()
