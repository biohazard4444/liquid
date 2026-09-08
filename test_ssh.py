import paramiko

# Try port 2222
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
try:
    ssh.connect("158.160.194.92", port=2222, username="root", password="R0B2Wll0+3", timeout=10, allow_agent=False, look_for_keys=False)
    print("CONNECTED on port 2222!")
    stdin, stdout, stderr = ssh.exec_command("hostname && whoami")
    print(stdout.read().decode())
    ssh.close()
except Exception as e:
    print("Port 2222 FAILED:", e)

# Try raw TCP to check if SSH banner is actually there
import socket
s = socket.socket()
s.settimeout(5)
s.connect(("158.160.194.92", 22))
banner = s.recv(1024)
print("Raw banner:", repr(banner))
s.close()
