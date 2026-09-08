import paramiko
import time

key = paramiko.Ed25519Key.from_private_key_file(r'C:\Users\david\.ssh\LIQUID\liquid_deploy')
ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('77.91.93.71', port=22, username='root', pkey=key, timeout=15, allow_agent=False, look_for_keys=False)
print('Connected')

# Nginx config (HTTP first for certbot)
nginx_conf = """server {
    listen 80;
    listen [::]:80;
    server_name liquid-clean.ru www.liquid-clean.ru;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_buffering off;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
"""

sftp = ssh.open_sftp()
with sftp.open('/etc/nginx/conf.d/liquid.conf', 'w') as f:
    f.write(nginx_conf)
sftp.close()

# Remove default, test, restart
print('=== Configuring nginx ===')
stdin, stdout, stderr = ssh.exec_command('rm -f /etc/nginx/conf.d/default && nginx -t 2>&1')
print(stdout.read().decode())
print(stderr.read().decode())

stdin, stdout, stderr = ssh.exec_command('systemctl restart nginx 2>&1')
print('Nginx restart:', stdout.read().decode(), stderr.read().decode())

# Test HTTP
stdin, stdout, stderr = ssh.exec_command("curl -s -o /dev/null -w '%{http_code}' http://localhost -H 'Host: liquid-clean.ru'")
print('HTTP:', stdout.read().decode().strip())

# SSL cert
print('\n=== Getting SSL cert ===')
stdin, stdout, stderr = ssh.exec_command(
    'certbot --nginx -d liquid-clean.ru -d www.liquid-clean.ru --non-interactive --agree-tos --email liquid.don@mail.ru --redirect 2>&1',
    timeout=120
)
out = stdout.read().decode()
print(out[-600:])
print('Exit:', stdout.channel.recv_exit_status())

# Start services with PM2
print('\n=== Starting backend ===')
stdin, stdout, stderr = ssh.exec_command("cd /opt/liquid/backend && pm2 start 'node --import tsx src/server.ts' --name liquid-backend 2>&1")
print(stdout.read().decode()[-200:])

print('\n=== Starting frontend ===')
stdin, stdout, stderr = ssh.exec_command("cd /opt/liquid/frontend && pm2 start 'npx next start -p 3000' --name liquid-frontend 2>&1")
print(stdout.read().decode()[-200:])

time.sleep(5)

# PM2 save and startup
stdin, stdout, stderr = ssh.exec_command('pm2 save 2>&1')
print('PM2 save:', stdout.read().decode()[-100:])

stdin, stdout, stderr = ssh.exec_command('pm2 startup systemd -u root --hp /root 2>&1')
print('PM2 startup:', stdout.read().decode()[-200:])

# Enable nginx on boot
stdin, stdout, stderr = ssh.exec_command('systemctl enable nginx 2>&1')
print('Nginx enable:', stdout.read().decode()[-100:])

# Final checks
print('\n=== PM2 list ===')
stdin, stdout, stderr = ssh.exec_command('pm2 list')
print(stdout.read().decode())

print('\n=== Backend health ===')
stdin, stdout, stderr = ssh.exec_command('curl -s http://localhost:4000/api/v1/health')
print(stdout.read().decode())

print('\n=== HTTPS check ===')
stdin, stdout, stderr = ssh.exec_command("curl -sk -o /dev/null -w '%{http_code}' https://liquid-clean.ru -H 'Host: liquid-clean.ru'")
print('HTTPS:', stdout.read().decode().strip())

ssh.close()
print('\n=== DEPLOY COMPLETE ===')
