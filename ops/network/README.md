# HTTPS: ограничение MSS

9 сентября 2026 при внешней проверке liquid-clean.ru TCP-соединение
устанавливалось, но TLS зависал. Захват на ens1 показывал отсутствующий или
неполный ClientHello (первый сегмент 1460 байт без продолжения). Локальный
HTTPS на сервере работал. После установки MSS 1200 внешние curl, Python TLS
и браузер успешно открыли сайт. Контрольный запрос после снятия правила тоже
прошёл: точный сетевой узел и механизм потери пакетов не установлены.

Это серверная мера совместимости для IPv4 HTTPS. Она ограничивает MSS,
объявляемый клиентам, не открывает порты и не отключает проверку сертификатов.
Меньшие сегменты могут немного увеличить сетевые накладные расходы.
См. [документацию TCPMSS](https://man7.org/linux/man-pages/man8/iptables-extensions.8.html).

Установка из корня репозитория на сервере:

```sh
install -m 0755 ops/network/liquid-https-mss.sh /usr/local/sbin/liquid-https-mss
install -m 0644 ops/network/liquid-https-mss.service /etc/systemd/system/liquid-https-mss.service
systemctl daemon-reload
systemctl enable --now liquid-https-mss.service
```

Проверка:

```sh
systemctl status liquid-https-mss.service
iptables -t mangle -nvL OUTPUT
curl --connect-timeout 8 --max-time 15 -I https://liquid-clean.ru/
```

Откат без изменения остальных правил:

```sh
systemctl disable --now liquid-https-mss.service
```
