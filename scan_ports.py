import socket

target = "158.255.4.134"
ports = [22, 2222, 10022, 80, 443, 3000, 4000, 8080, 8443, 9090, 9418]

for port in ports:
    try:
        s = socket.socket()
        s.settimeout(3)
        result = s.connect_ex((target, port))
        status = "OPEN" if result == 0 else "closed"
        print("Port %d: %s" % (port, status))
        s.close()
    except Exception as e:
        print("Port %d: error - %s" % (port, e))
