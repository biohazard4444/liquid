import paramiko
import sys
import time

# ─── Configuration ────────────────────────────────────────────────────────────
SERVER_IP = "158.255.4.134"
SERVER_USER = "root"
SSH_KEY_PATH = "C:\\Users\\david\\.ssh\\yc_key"
DOMAIN = "liquid-clean.ru"

# ─── Helpers ──────────────────────────────────────────────────────────────────
def run(ssh, cmd, label=""):
    if label:
        print(f"\n>>> {label}")
    print(f"$ {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=120)
    out = stdout.read().decode().strip()
    err = stderr.read().decode().strip()
    if out:
        print(out)
    if err and "WARNING" not in err and "debconf" not in err:
        print(err)
    exit_code = stdout.channel.recv_exit_status()
    return exit_code

print("=========================================")
print("  Liquid v0.9 — Автоматический деплой")
print("=========================================")

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())

try:
    print(f"\nПодключение к серверу ({SERVER_IP})...")
    ssh.connect(SERVER_IP, username=SERVER_USER, key_filename=SSH_KEY_PATH, timeout=15)
    print("Подключено!\n")
except Exception as e:
    print(f"Ошибка подключения: {e}")
    sys.exit(1)

# Step 1: System update
run(ssh, "sudo apt update -y", "[1/8] Обновление системы")
run(ssh, "sudo apt upgrade -y", "[1/8] Обновление пакетов")

# Step 2: Docker
run(ssh, "sudo apt install -y docker.io docker-compose-plugin", "[2/8] Установка Docker")
run(ssh, "sudo systemctl enable --now docker", "[2/8] Запуск Docker")
run(ssh, "docker --version", "[2/8] Проверка Docker")
run(ssh, "docker compose version", "[2/8] Проверка Docker Compose")

# Step 3: Nginx
run(ssh, "sudo apt install -y nginx", "[3/8] Установка Nginx")
run(ssh, "sudo systemctl enable --now nginx", "[3/8] Запуск Nginx")

# Step 4: Certbot
run(ssh, "sudo apt install -y certbot python3-certbot-nginx", "[4/8] Установка Certbot")

# Step 5: Git
run(ssh, "sudo apt install -y git", "[5/8] Установка Git")

# Step 6: Firewall
run(ssh, "sudo ufw allow 22/tcp", "[6/8] Открытие SSH")
run(ssh, "sudo ufw allow 80/tcp", "[6/8] Открытие HTTP")
run(ssh, "sudo ufw allow 443/tcp", "[6/8] Открытие HTTPS")
run(ssh, "sudo ufw --force enable", "[6/8] Включение файрвола")

# Step 7: Clone project
run(ssh, "cd /opt && sudo git clone https://github.com/biohazard4444/liquid.git", "[7/8] Клонирование проекта")
run(ssh, "sudo chown -R liquid:liquid /opt/liquid", "[7/8] Права доступа")

# Step 8: Configure .env files
print("\n>>> [8/8] Настройка .env файлов...")

# Generate JWT secret and admin password
stdin, stdout, stderr = ssh.exec_command("openssl rand -base64 48")
jwt_secret = stdout.read().decode().strip()
stdin, stdout, stderr = ssh.exec_command("openssl rand -base64 24")
admin_password = stdout.read().decode().strip()

# Backend .env
backend_env = f"""NODE_ENV=production
HOST=0.0.0.0
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET={jwt_secret}
CORS_ORIGIN=https://{DOMAIN},https://www.{DOMAIN}
ADMIN_INITIAL_EMAIL=admin@{DOMAIN}
ADMIN_INITIAL_PASSWORD={admin_password}
ADMIN_INITIAL_NAME=Liquid Admin
SLOT_TIMEZONE=Europe/Moscow"""

sftp = ssh.open_sftp()
with sftp.open('/opt/liquid/backend/.env', 'w') as f:
    f.write(backend_env)
print("Backend .env создан")

# Frontend .env
frontend_env = f"""NEXT_PUBLIC_API_URL=/api/v1
NEXT_PUBLIC_USE_MOCKS=false
NEXT_PUBLIC_PHONE_RAW=+79494143275
NEXT_PUBLIC_PHONE_DISPLAY=+7 (949) 414-32-75
NEXT_PUBLIC_PHONE_2_RAW=+79491112233
NEXT_PUBLIC_PHONE_2_DISPLAY=+7 949 111 22 33
NEXT_PUBLIC_EMAIL=liquid.don@mail.ru
NEXT_PUBLIC_SUPPORT_BOT_URL=https://t.me/liquid_support_bot
NEXT_PUBLIC_CHANNEL_URL=https://t.me/liquid_service
NEXT_PUBLIC_YM_ID=0"""

with sftp.open('/opt/liquid/frontend/.env', 'w') as f:
    f.write(frontend_env)
print("Frontend .env создан")
sftp.close()

# Step 9: Docker build and run
run(ssh, "cd /opt/liquid && sudo docker compose build", "[9/10] Сборка Docker образов")
run(ssh, "cd /opt/liquid && sudo docker compose up -d", "[10/10] Запуск контейнеров")

# Final check
print("\n>>> Проверка статуса...")
run(ssh, "cd /opt/liquid && sudo docker compose ps")
run(ssh, "curl -s http://localhost:3000 | head -c 200 || echo 'Frontend not ready yet'")
run(ssh, "curl -s http://localhost:4000/api/v1/health || echo 'Backend not ready yet'")

print("\n=========================================")
print("  Деплой завершён!")
print("=========================================")
print(f"\nДальнейшие шаги:")
print(f"1. Настройте DNS: A-записи {DOMAIN} → {SERVER_IP}")
print(f"2. Получите SSL: sudo certbot --nginx -d {DOMAIN} -d www.{DOMAIN}")
print(f"\nДанные для входа:")
print(f"  Email: admin@{DOMAIN}")
print(f"  Пароль: {admin_password}")

ssh.close()
