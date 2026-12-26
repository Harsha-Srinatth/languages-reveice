import { Q, flow, loop, vs, table, bars, layers, tree, steps, cells, plot } from './kit.js';

export default {
  id: 'networking', name: 'Computer Networks', field: 'Tools and cloud', lang: 'python',
  blurb: 'How computers find and talk to each other: addresses, DNS, TCP, routers and firewalls.',
  startNote: 'You need no special device. Your own phone and computer are already in a network, and most commands work on every system.',
  resources: [
    ['read', 'What happens on the internet: the learning centre', 'Cloudflare', 'https://www.cloudflare.com/learning/', 'Short, clear articles on DNS, TLS, routing and more'],
    ['course', 'Networking basics', 'Cisco Networking Academy', 'https://www.netacad.com/courses/networking-basics', 'Free course by the company behind the CCNA exam'],
    ['read', 'High Performance Browser Networking', 'Ilya Grigorik', 'https://hpbn.co/', 'Free book: why pages are slow, and what helps'],
    ['practice', 'Subnetting practice', 'subnettingpractice.com', 'https://subnettingpractice.com/', 'Quick exercises for the most asked interview topic'],
  ],
  easy: [
    Q('what-is-network', 'What is a computer network?',
      'Two or more devices that can send data to each other, by cable or by radio.',
      ['A LAN is small: your home or an office. A WAN covers long distances. The internet connects very many networks with each other.',
       'All of them follow the same rules, so that a phone from one company can talk to a server from another one. Such rules are called protocols.'],
      flow([['Phone', 'Wi-Fi'], ['Home router', ''], ['Provider', ''], ['Server', 'far away']]),
      ['What is a protocol?', 'A set of rules for talking', 'A list of all devices', 'A very fast cable', 'Both sides must follow the same rules.']),
    Q('ip-address', 'What is an IP address?',
      'The number under which a device can be reached in a network, for example 192.168.1.20.',
      ['An IPv4 address has four numbers from 0 to 255. Behind them are 32 bits, eight for each number.',
       'It works like a postal address: it says where something is, and it changes if you go to another network.'],
      cells([['Numbers', ['192', '168', '1', '20']], ['Bits', ['11000000', '10101000', '00000001', '00010100']]]),
      ['Which one is not a valid IPv4 address?', '192.168.1.300', '10.0.0.1', '8.8.8.8', 'Eight bits only reach up to 255.'],
      `import ipaddress

for text in ["192.168.1.20", "192.168.1.300"]:
    try:
        print(int(ipaddress.ip_address(text)), "is", text)
    except ValueError:
        print(text, "is not valid")`, '3232235796 is 192.168.1.20\n192.168.1.300 is not valid'),
    Q('mac-address', 'What is a MAC address, and why is an IP address not enough?',
      'A MAC address belongs to the network card. It is used only for the next step inside the same network.',
      ['The IP address says where the data finally goes. The MAC address says who gets it next, for example the router.',
       'It looks like `3c:22:fb:0a:91:7e`. Many phones use a random one in each Wi-Fi, so that shops cannot follow you.'],
      vs(['IP address', 'where in the world', 'changes with the network'], ['MAC address', 'next device', 'belongs to the card']),
      ['Your packet goes to a server far away. Whose MAC address is on it first?', 'The one of your router', 'The one of the server', 'The one of the DNS server', 'Outside your network, MAC addresses are replaced at each step.']),
    Q('switch-router', 'What is the difference between a switch and a router?',
      'A switch connects devices inside one network. A router connects different networks.',
      ['The switch learns which MAC address sits behind which socket. The router looks at the IP address and chooses the way.',
       'The box at home is several things in one: router, switch, Wi-Fi and firewall.'],
      vs(['Switch', 'inside one network', 'looks at MAC addresses'], ['Router', 'between networks', 'looks at IP addresses']),
      ['Your laptop wants to reach a website. Which device takes the data out of your network?', 'The router', 'The switch', 'The screen', 'Only a router leads to other networks.']),
    Q('packets', 'How does a large file travel through the network?',
      'In small pieces, called packets. Usually each has up to 1,500 bytes.',
      ['Each packet carries the address of the sender and of the receiver. They may take different ways and arrive in another order. The receiver puts them together.',
       'If one gets lost, only this one is sent again, and not the whole file. And many people can share a line, because their packets take turns.'],
      flow([['File', '3 MB'], ['About 2,000 packets', ''], ['Network', ''], ['File', 'together again']]),
      ['One packet of a large download is lost. What is sent again?', 'Only this packet', 'The whole file', 'Nothing at all', 'This is the advantage of small pieces.'],
      `import math

size = 3 * 1000 * 1000          # 3 MB
data_per_packet = 1460          # 1500 minus 40 bytes for addresses and so on
print(math.ceil(size / data_per_packet), "packets")`, '2055 packets'),
    Q('tcp-ip-layers', 'Why do people speak of layers in a network?',
      'Each layer has one job and uses the one below. So you can exchange one without touching the others.',
      ['The browser does not care if you use Wi-Fi or a cable. That is the job of the lowest layer.',
       'Your message is packed like a letter in an envelope in a bigger envelope. At the other end, it is unpacked in the opposite order.'],
      layers([['Application', 'HTTP, DNS: what is said'], ['Transport', 'TCP, UDP: which program, is it complete'], ['Internet', 'IP: which computer'], ['Link', 'Wi-Fi, Ethernet: the next step']]),
      ['You change from cable to Wi-Fi. What must change in the website?', 'Nothing', 'The HTTP messages', 'The address of the page', 'Only the lowest layer is different.']),
    Q('osi', 'What are the seven OSI layers?',
      'From the bottom: Physical, Data link, Network, Transport, Session, Presentation, Application.',
      ['In real life, layers 5 to 7 belong together. But everybody uses the numbers: "layer 3" means IP, "layer 4" means TCP and ports, "layer 7" means HTTP.',
       'To remember them from 1 to 7: Please Do Not Throw Sausage Pizza Away.'],
      layers([['7 Application', 'HTTP, DNS'], ['6 Presentation', 'format, encryption'], ['5 Session', 'conversation'], ['4 Transport', 'TCP, UDP, ports'], ['3 Network', 'IP, routers'], ['2 Data link', 'MAC, switches'], ['1 Physical', 'cable, radio']]),
      ['A load balancer decides by the path of the web address, like /shop. On which layer does it work?', '7', '4', '3', 'The path is part of HTTP.']),
    Q('ports', 'What is a port?',
      'A number that says which program on the computer gets the data.',
      ['One computer can run a website, a database and SSH at the same time. The IP address is the house, and the port is the door.',
       'Worth knowing by heart: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 3306 MySQL, 5432 Postgres.'],
      table(['Port', 'Service'], [['22', 'SSH'], ['53', 'DNS'], ['80', 'HTTP'], ['443', 'HTTPS'], ['5432', 'Postgres']]),
      ['Which port does https://example.com use?', '443', '80', '22', '80 is for HTTP without encryption.'],
      `from urllib.parse import urlsplit

usual = {"http": 80, "https": 443}
for url in ["https://example.com/a", "http://example.com", "http://localhost:5173/"]:
    u = urlsplit(url)
    print(u.hostname, u.port or usual[u.scheme])`, 'example.com 443\nexample.com 80\nlocalhost 5173'),
    Q('tcp-udp', 'What is the difference between TCP and UDP?',
      'TCP makes sure that everything arrives, and in the right order. UDP just sends, quick and without a promise.',
      ['A bank transfer or a web page must be complete, so TCP. In a video call, a lost picture is not worth waiting for, so UDP.',
       'DNS questions are short and mostly use UDP. The newest web version, HTTP/3, uses UDP too and adds its own checks on top. This is called QUIC.'],
      vs(['TCP', 'complete and in order', 'asks again if lost', 'web, mail, files'], ['UDP', 'no promise', 'less waiting', 'calls, games, DNS']),
      ['A voice call loses 20 ms of sound. What is best?', 'Go on without it', 'Stop and send it again', 'Start the call again', 'Old sound that arrives late is useless.']),
    Q('handshake', 'What happens in the TCP handshake?',
      'Three short messages before the first data: SYN, SYN-ACK, ACK. "Can we talk?" "Yes, and you?" "Yes."',
      ['Both sides tell each other a starting number, so that they can count the bytes.',
       'This costs one round trip. If the server is 150 ms away, you wait 150 ms before you can ask anything. So programs keep connections open and use them again.'],
      steps([['You → server', 'SYN', 'my number is 100'], ['Server → you', 'SYN-ACK', 'mine is 700, I expect 101'], ['You → server', 'ACK', 'I expect 701'], ['Data', 'now it starts', '']]),
      ['You send SYN and get no answer at all. What is likely?', 'A firewall drops it, or the server is off', 'The password is wrong', 'The page does not exist', 'Without an answer, no conversation has started yet.']),
    Q('dns', 'What does DNS do?',
      'It turns a name such as example.com into an IP address.',
      ['Your computer asks a resolver, mostly the one of your provider. If it does not know, it asks step by step: root, then .com, then the server that is responsible for example.com.',
       'The answer is remembered for some time. So the second visit does not need this way.'],
      steps([['Root', 'who knows .com?', ''], ['.com', 'who knows example.com?', ''], ['Its own name server', 'www.example.com is 192.0.2.10', ''], ['Resolver', 'remembers it', 'valid for 300 s']]),
      ['You can open 192.0.2.10 but not www.example.com. What is broken?', 'DNS', 'The cable', 'The web server', 'The connection works, only the name is not found.']),
    Q('dns-records', 'Which DNS records should you know?',
      'A: name to IPv4. AAAA: name to IPv6. CNAME: another name for a name. MX: where mail goes. TXT: free text, often as a proof. NS: who is responsible.',
      ['If you connect a website to your domain, you add an A or a CNAME record.',
       'A CNAME may not stand on the bare domain (example.com), only on names such as www. Many providers offer a special record for this case.'],
      table(['Record', 'Example'], [['A', 'www → 192.0.2.10'], ['AAAA', 'www → 2001:db8::10'], ['CNAME', 'shop → shops.example.net'], ['MX', 'mail → mx1.example.com'], ['TXT', '"v=spf1 …"']]),
      ['Mail to your domain does not arrive, but the website works. Which record do you check?', 'MX', 'A', 'CNAME', 'MX says which server takes the mail.']),
    Q('dhcp', 'Who gives your phone its address when you join a Wi-Fi?',
      'A DHCP server, usually in the router. It lends you an IP address, and tells you the gateway and the DNS server.',
      ['The four steps are Discover, Offer, Request, Acknowledge. In short: DORA.',
       'The address is only lent. If it is not renewed, somebody else can get it. If you see an address that begins with 169.254, nobody answered, and the device made one up.'],
      steps([['Discover', 'is there a DHCP server?', 'to all'], ['Offer', 'you can have 192.168.1.20', ''], ['Request', 'yes, I take it', ''], ['Acknowledge', 'yours for 24 hours', '']]),
      ['Your laptop has the address 169.254.7.3. What happened?', 'No DHCP server answered', 'The internet is too slow', 'You have a virus', 'The device chose an emergency address by itself.']),
    Q('private-nat', 'Millions of homes use 192.168.1.20. Why does this work?',
      'It is a private address that is valid only at home. The router replaces it with its public address. This is called NAT.',
      ['Private ranges: 10.x.x.x, 172.16.x.x to 172.31.x.x, and 192.168.x.x. They are never used on the open internet.',
       'The router keeps a table: port 40001 belongs to the phone, port 40002 to the laptop. So it knows who gets each answer.'],
      table(['Inside', 'Outside'], [['192.168.1.20 : 51000', '203.0.113.5 : 40001'], ['192.168.1.21 : 51000', '203.0.113.5 : 40002']]),
      ['Which address can a website see from you at home?', 'The public one of the router', '192.168.1.20', 'The MAC address of the phone', 'The router has replaced the private address.'],
      `import ipaddress

for a in ["192.168.1.20", "172.20.0.9", "172.32.0.9", "10.4.4.4", "8.8.8.8"]:
    print(a, "private" if ipaddress.ip_address(a).is_private else "public")`, '192.168.1.20 private\n172.20.0.9 private\n172.32.0.9 public\n10.4.4.4 private\n8.8.8.8 public'),
    Q('mask', 'What does the subnet mask 255.255.255.0 say?',
      'Which part of the address is the network, and which part is the device. Here: the first three numbers are the network.',
      ['192.168.1.20 and 192.168.1.99 are in the same network and talk directly. 192.168.2.20 is in another one, so the data goes through the router.',
       'In short, you write /24, because 24 bits belong to the network.'],
      cells([['Address', ['192', '168', '1', '20'], [0, 1, 2]], ['Mask', ['255', '255', '255', '0'], [0, 1, 2]]], 'Marked: the network part.'),
      ['The mask is 255.255.255.0. Which one is in the same network as 10.0.5.7?', '10.0.5.200', '10.0.6.7', '10.1.5.7', 'The first three numbers must be equal.'],
      `import ipaddress

home = ipaddress.ip_network("192.168.1.0/24")
for a in ["192.168.1.99", "192.168.2.20"]:
    print(a, ipaddress.ip_address(a) in home)`, '192.168.1.99 True\n192.168.2.20 False'),
    Q('cidr', 'How many devices fit into a /24 network?',
      '254. There are 8 bits left, so 256 addresses. The first is the network itself, and the last one is for messages to all.',
      ['Each step doubles or halves it: /25 has 128 addresses, /26 has 64, and /23 has 512.',
       'The bigger the number after the slash, the smaller the network. In the cloud, a few more addresses are taken by the provider. AWS keeps five in each subnet.'],
      bars([['/23', 510], ['/24', 254], ['/25', 126], ['/26', 62], ['/27', 30]], ' devices'),
      ['How many devices fit into a /26?', '62', '64', '26', '32 − 26 = 6 bits, 64 addresses, minus 2.'],
      `for prefix in (23, 24, 26, 30):
    print(f"/{prefix}: {2 ** (32 - prefix) - 2} devices")`, '/23: 510 devices\n/24: 254 devices\n/26: 62 devices\n/30: 2 devices'),
    Q('gateway', 'What is the default gateway?',
      'The router to which a device sends everything that is not in its own network.',
      ['If the gateway is wrong, you can still print in your office, but no website opens.',
       'It must be in the same network as the device. Otherwise the device could not reach it.'],
      flow([['Same network?', 'yes: directly'], ['No', 'to the gateway'], ['Router', 'knows the next step']]),
      ['The printer in the office works, but no website, not even by its IP address. What do you check first?', 'The default gateway', 'The printer cable', 'The colour of the page', 'Inside works, outside does not.']),
    Q('arp', 'Your laptop knows the IP address of the printer. How does it find the MAC address?',
      'It asks everybody in the network: "Who has 192.168.1.50?" Only the printer answers. This is called ARP.',
      ['The answer is remembered for some minutes. You can see the list with `arp -a`.',
       'ARP believes every answer, so somebody in the same Wi-Fi could pretend to be the router. This is one reason to use HTTPS everywhere.'],
      steps([['Laptop → all', 'who has 192.168.1.50?', ''], ['Printer → laptop', 'I do, 3c:22:fb:0a:91:7e', ''], ['Laptop', 'remembers it and sends', '']]),
      ['Who hears an ARP question?', 'All devices in the same network', 'Only the printer', 'All devices on the internet', 'Routers do not pass it on.']),
    Q('ping', 'What does ping tell you?',
      'If a computer answers, and how long a message needs there and back.',
      ['It uses ICMP, a small protocol for messages about the network itself.',
       'No answer does not prove that the computer is off. Many firewalls block ping, while the website works well.'],
      flow([['ping example.com', ''], ['Request', 'there'], ['Reply', 'and back'], ['time=24 ms', '']]),
      ['ping gets no answer, but the website opens. What is the reason?', 'A firewall blocks ping', 'The website is broken', 'ping only works at night', 'ICMP and HTTPS are treated separately.']),
    Q('traceroute', 'How do you find out where on the way the data gets stuck?',
      'With traceroute (on Windows: tracert). It shows each router on the way and the time to it.',
      ['The trick: each packet has a number, the TTL. Each router lowers it by one, and at 0 it sends an error back. So it sends with TTL 1, then 2, then 3, and collects who complains.',
       'The TTL has another job in daily life: it stops packets that would otherwise run in a circle for ever.'],
      steps([['TTL 1', '192.168.1.1', '2 ms'], ['TTL 2', 'router of the provider', '9 ms'], ['TTL 3', 'next city', '14 ms'], ['TTL 4', '* * *', 'no answer']]),
      ['What does each router do with the TTL?', 'It lowers it by one', 'It doubles it', 'It sets it back to 64', 'At 0 the packet is thrown away.']),
    Q('bandwidth-latency', 'What is the difference between bandwidth and latency?',
      'Bandwidth: how much fits through per second. Latency: how long one message needs until it arrives.',
      ['A truck full of hard disks has a huge bandwidth and a terrible latency.',
       'A large download needs bandwidth. A web page with many small requests needs low latency. Watch the units: 100 Mbit/s are only 12.5 megabytes per second.'],
      vs(['Bandwidth', 'Mbit per second', 'large files'], ['Latency', 'milliseconds', 'games, calls, many small requests']),
      ['How long does 100 MB take at 80 Mbit/s, at best?', '10 seconds', '1.25 seconds', '80 seconds', '80 Mbit/s are 10 MB per second.'],
      `megabytes, mbit_per_s = 100, 80
print(megabytes * 8 / mbit_per_s, "seconds")`, '10.0 seconds'),
    Q('firewall', 'What does a firewall do?',
      'It looks at each connection and lets it through or not, by rules: from where, to where, which port.',
      ['The best rule is the last one: "everything else is forbidden". Then you open only what is needed, for example 443 for all, and 22 only for the office.',
       'The rules are read from top to bottom, and the first one that fits counts. In the cloud, this is often called a security group.'],
      table(['From', 'Port', 'Action'], [['anywhere', '443', 'allow'], ['office', '22', 'allow'], ['anywhere', 'all', 'deny']], [2]),
      ['Who should be able to reach the port of your database?', 'Only your own servers', 'Everybody with a password', 'Everybody on the internet', 'A closed door cannot be attacked.'],
      `rules = [("any", 443, "allow"), ("office", 22, "allow"), ("any", None, "deny")]

def decide(source, port):
    for who, p, action in rules:
        if who in ("any", source) and p in (None, port):
            return action

print(decide("home", 443), decide("office", 22), decide("home", 22))`, 'allow allow deny'),
    Q('https', 'What does HTTPS protect?',
      'Nobody on the way can read or change the data, and you know that you talk to the real server of this name.',
      ['The browser checks a certificate: a trusted office confirms that this key belongs to example.com. Then both agree on a secret key for this conversation. This is called TLS.',
       'It does not say that the shop is honest. A fraud can have a lock in the address bar too. And others still see which server you talk to, but not which page.'],
      flow([['Hello', 'I speak TLS'], ['Certificate', 'I am example.com'], ['Key', 'agreed together'], ['Data', 'unreadable for others']]),
      ['You see the lock in the browser. What is sure?', 'The connection is private and to this name', 'The shop is honest', 'The page has no viruses', 'TLS protects the way and not the intention.']),
    Q('ipv6', 'Why is there IPv6?',
      'IPv4 has only about 4.3 billion addresses, and they are used up. IPv6 has 128 bits instead of 32.',
      ['An address looks like `2001:db8::10`. Two colons stand for a row of zeros, and may appear only once.',
       'Both exist side by side for many years. Devices usually have both and take the one that works better.'],
      table(['', 'IPv4', 'IPv6'], [['Bits', '32', '128'], ['Looks like', '192.0.2.10', '2001:db8::10'], ['Private ranges needed?', 'yes', 'hardly']]),
      ['What does :: mean in 2001:db8::10?', 'A row of zeros', 'A missing part', 'A port follows', 'It only makes the address shorter.'],
      `import ipaddress

a = ipaddress.ip_address("2001:db8::10")
print(a.exploded)
print(2 ** 32)`, '2001:0db8:0000:0000:0000:0000:0000:0010\n4294967296'),
    Q('order-of-search', 'Somebody says "the internet does not work". In which order do you search?',
      'From near to far: cable or Wi-Fi, own address, gateway, an address outside, a name, and then the website.',
      ['Each step rules something out. If `ping 192.168.1.1` works, the Wi-Fi is fine. If an outside address answers but no name does, it is DNS.',
       'Ask first: only you or everybody? Only this page or all? Since when, and what was changed? These questions often save half an hour.'],
      steps([['Own address', '192.168.1.20, not 169.254…', 'ok'], ['ping gateway', '192.168.1.1', 'ok'], ['ping outside', '1.1.1.1', 'ok'], ['Name', 'nslookup example.com', 'fails → DNS']]),
      ['The gateway answers, but nothing outside does. Where is the problem?', 'Behind your router', 'In your Wi-Fi', 'In your browser', 'The way to the router works.']),
  ],
  medium: [
    Q('subnetting', 'You have 192.168.10.0/24 and need four networks of the same size. How do you split it?',
      'Borrow two bits: 2 × 2 = 4 parts. Each is a /26 with 64 addresses: .0, .64, .128 and .192.',
      ['A quick way in the head: 256 minus the last number of the mask is the size of the step. /26 has the mask 255.255.255.192, so 256 − 192 = 64.',
       'In each part, the first address is the network and the last is for messages to all. So .64 to .127 has devices from .65 to .126.'],
      table(['Network', 'Devices', 'Broadcast'], [['.0/26', '.1 to .62', '.63'], ['.64/26', '.65 to .126', '.127'], ['.128/26', '.129 to .190', '.191'], ['.192/26', '.193 to .254', '.255']]),
      ['In which /26 is 192.168.10.130?', '192.168.10.128', '192.168.10.64', '192.168.10.130', '130 lies between 128 and 191.'],
      `import ipaddress

for part in ipaddress.ip_network("192.168.10.0/24").subnets(new_prefix=26):
    hosts = list(part.hosts())
    print(part, hosts[0], "to", hosts[-1])`, '192.168.10.0/26 192.168.10.1 to 192.168.10.62\n192.168.10.64/26 192.168.10.65 to 192.168.10.126\n192.168.10.128/26 192.168.10.129 to 192.168.10.190\n192.168.10.192/26 192.168.10.193 to 192.168.10.254'),
    Q('longest-prefix', 'A router has several routes that fit. Which one does it take?',
      'The most exact one, with the longest prefix. /24 wins over /16, and /16 wins over /0.',
      ['0.0.0.0/0 fits everything. It is the default route for all that is not known better.',
       'So you can send a whole company network one way and one small part of it another way, without removing the big route. The order in the table plays no role.'],
      table(['Route', 'Next', '10.1.5.9 fits?'], [['0.0.0.0/0', 'internet', 'yes'], ['10.1.0.0/16', 'Delhi', 'yes'], ['10.1.5.0/24', 'Pune', 'yes, most exact']], [2]),
      ['Routes: 10.0.0.0/8 to A, 10.2.0.0/16 to B. Where does 10.3.1.1 go?', 'A', 'B', 'Nowhere', '10.3 is not in 10.2.0.0/16.'],
      `import ipaddress as ip

routes = {"0.0.0.0/0": "internet", "10.1.0.0/16": "Delhi", "10.1.5.0/24": "Pune"}

def next_hop(address):
    fits = [ip.ip_network(r) for r in routes if ip.ip_address(address) in ip.ip_network(r)]
    return routes[str(max(fits, key=lambda n: n.prefixlen))]

print(next_hop("10.1.5.9"), next_hop("10.1.9.9"), next_hop("8.8.8.8"))`, 'Pune Delhi internet'),
    Q('vlan', 'Guests and the accounting department use the same switch. How do you keep them apart?',
      'With VLANs: the switch acts as if it were several separate switches.',
      ['Each socket belongs to a VLAN number. Between two switches, a tag with this number travels along, on a so-called trunk.',
       'To get from one VLAN to another, data must pass a router or firewall. There you write the rules: guests may go to the internet, but not to accounting.'],
      tree(['One switch', [['VLAN 10: accounting', ['PC 1', 'PC 2']], ['VLAN 20: guests', ['Phone', 'Laptop']]]]),
      ['A guest in VLAN 20 wants to reach a PC in VLAN 10. What does the data have to pass?', 'A router or firewall', 'Only the switch', 'A longer cable', 'Different VLANs are different networks.']),
    Q('ttl-cache', 'You change an A record, but some users still land on the old server. Why?',
      'Their resolver remembers the old answer until its time is over. This time is the TTL of the record.',
      ['With a TTL of 86,400 seconds, it can take a whole day. So lower the TTL to 300 the day before you move, wait, and only then change the address.',
       'Leave the old server running until the last answers have expired. Afterwards, raise the TTL again, because short times mean more questions and a bit more waiting.'],
      steps([['Day before', 'TTL from 86400 to 300', ''], ['Wait a day', 'old answers expire', ''], ['Move', 'new address', 'at most 5 minutes'], ['Later', 'switch off the old server', 'TTL back up']]),
      ['The TTL was 3600 seconds when somebody asked. You change the record now. How long can they see the old one, at most?', '1 hour', '5 minutes', '24 hours', '3600 seconds.'],
      `cache = {}

def lookup(name, now, real, ttl):
    if name not in cache or now >= cache[name][1]:
        cache[name] = (real, now + ttl)
    return cache[name][0]

print(lookup("shop", 0, "old", 300))
print(lookup("shop", 200, "new", 300))      # changed in between, still remembered
print(lookup("shop", 301, "new", 300))`, 'old\nold\nnew'),
    Q('vpn', 'What does a VPN do?',
      'It builds an encrypted tunnel through the internet. Your computer acts as if it were inside the other network.',
      ['Companies use it for people at home and to connect two offices. The packets are packed into other packets, so each one has less room for data.',
       'With a full tunnel, everything goes through the company. With a split tunnel, only the company addresses do. A VPN moves trust: your provider sees less, but the owner of the VPN sees more.'],
      flow([['Laptop', 'packs and locks'], ['Internet', 'sees only the outside'], ['VPN server', 'unpacks'], ['Office network', '']]),
      ['With a split tunnel to the office, how do your video streams travel?', 'Directly to the internet', 'Through the office', 'Not at all', 'Only the addresses of the office go into the tunnel.']),
  ],
  hard: [
    Q('window-bdp', 'A line has 1 Gbit/s, but one download to another continent reaches only 3 Mbit/s. Why?',
      'The sender must wait for confirmations. The speed is at most: window size divided by the time there and back.',
      ['TCP sends only a certain amount without a confirmation. This amount is called the window. With 64 KB and 200 ms there and back, 64 KB can travel five times per second. That is 2.6 Mbit/s, however thick the line is. To fill 1 Gbit/s at 200 ms, 25 MB must be on the way at once. This number is called the bandwidth-delay product.',
       'Modern systems let the window grow, but an old setting, a small buffer in the program, or a device in the middle can prevent it. The second brake is loss. Many TCP versions take each lost packet as a sign of a full line and slow down, and at 200 ms the way back up takes long. Remedies: larger windows, several connections at once, a newer method such as BBR, or simply shorter ways, for example a copy of the file near the users.'],
      bars([['64 KB window', 2.6], ['1 MB window', 42], ['8 MB window', 336]], ' Mbit/s', 'At 200 ms there and back.'),
      ['Window 64 KB. The time there and back falls from 200 to 100 ms. What happens to the top speed?', 'It doubles', 'It halves', 'Nothing changes', 'The window can travel twice as often.'],
      `def top_speed(window_bytes, rtt_ms):
    return window_bytes * 8 / (rtt_ms / 1000) / 1e6      # Mbit/s

for kb in (64, 1024, 8192):
    print(f"{kb:5} KB: {top_speed(kb * 1024, 200):6.1f} Mbit/s")
print("needed for 1 Gbit/s:", 1e9 * 0.2 / 8 / 1e6, "MB on the way")`, '   64 KB:    2.6 Mbit/s\n 1024 KB:   41.9 Mbit/s\n 8192 KB:  335.5 Mbit/s\nneeded for 1 Gbit/s: 25.0 MB on the way'),
    Q('mtu', 'Through the VPN, small pages open, but large ones hang for ever. What is wrong?',
      'Probably the packet size. The tunnel needs some room itself, so full packets no longer fit, and somebody throws away the message about it.',
      ['A normal packet has up to 1,500 bytes, the MTU. A tunnel adds its own header, for example 60 to 80 bytes. So only about 1,420 remain. A packet that is too large gets lost if it must not be cut. The router then sends an ICMP message: "too large, at most 1420". If a firewall blocks all ICMP, the sender never hears this and sends the same large packet again and again.',
       'This is why the beginning works: handshake and small answers fit. It is typical that `ping` works and logging in works, but a long list hangs. To find it, send ping packets that may not be cut, and make them larger step by step. Repair: set a smaller MTU in the tunnel, let the router lower the size that both sides agree on (MSS clamping), and allow the ICMP messages of the type "too large". "Block all ICMP for safety" is bad advice.'],
      layers([['Outer header', 'VPN: 80 bytes'], ['IP and TCP header', '40 bytes'], ['Data', 'only 1,380 remain']], 'Together 1,500 bytes.'),
      ['Which sign points to a packet size problem?', 'Small things work, large ones hang', 'Nothing works at all', 'Names are not found', 'Only full packets are too large.'],
      `mtu, tunnel, headers = 1500, 80, 40
print("largest data per packet:", mtu - tunnel - headers)

for size in (300, 1380, 1460):
    print(size, "fits" if size + headers + tunnel <= mtu else "too large")`, 'largest data per packet: 1380\n300 fits\n1380 fits\n1460 too large'),
    Q('routing-protocols', 'How do routers find the way by themselves, and what happens if a line breaks?',
      'They tell each other what they can reach. Inside a company often with OSPF, and between companies with BGP.',
      ['With OSPF, each router tells all others about its own lines and their cost. So everybody has the same map and calculates the cheapest ways. It uses the algorithm of Dijkstra. If a line breaks, the news spreads, and after a short time all calculate again. In the example, A to D costs 3 by way of B. If B to D breaks, the way through C with 6 is taken.',
       'Between companies, the shortest way is not the only thing that counts, because money and contracts matter too. BGP announces: "I can reach this network, and the way goes through these companies." Each one decides by its own rules, and then by the shorter list. BGP believes what it is told. Sometimes a company announces foreign addresses by mistake, and half a country cannot reach a service. Signed announcements (RPKI) help against this. In a cloud, you meet both ideas again: routing tables inside, BGP on the line to your own office.'],
      table(['Way from A to D', 'Cost'], [['A → B → D', '1 + 2 = 3'], ['A → C → D', '4 + 2 = 6']], [0]),
      ['What does OSPF do after a line has broken?', 'It calculates the ways again', 'It waits for a person', 'It switches to IPv6', 'All routers get the news and use the new map.'],
      `import heapq

def cheapest(lines, start, end):
    heap = [(0, start, [start])]; seen = set()
    while heap:
        cost, at, way = heapq.heappop(heap)
        if at == end: return cost, " ".join(way)
        if at in seen: continue
        seen.add(at)
        for (a, b), c in lines.items():
            if at in (a, b): heapq.heappush(heap, (cost + c, b if at == a else a, way + [b if at == a else a]))

lines = {("A", "B"): 1, ("B", "D"): 2, ("A", "C"): 4, ("C", "D"): 2}
print(cheapest(lines, "A", "D"))
del lines[("B", "D")]
print(cheapest(lines, "A", "D"))`, '(3, \'A B D\')\n(6, \'A C D\')'),
    Q('ports-run-out', 'Under load, a server suddenly cannot open new connections to the database service: "cannot assign requested address". Why?',
      'It has used up its own port numbers. Each closed connection keeps its port for a while longer.',
      ['A connection is known by four things: own address, own port, other address, other port. If the server always calls the same target, only its own port can differ. On Linux, there are about 28,000 by default. After closing, the side that closed first keeps the port for 60 seconds. This state is called TIME_WAIT. It makes sure that late packets do not end up in a new conversation.',
       'So 28,232 ports divided by 60 seconds give about 470 new connections per second. That is little under load. The repair is not a trick in the settings, but to open fewer connections: keep a pool and use them again. HTTP keep-alive does the same. If this is not enough, use more own addresses or a wider port range. The same limit exists at a NAT gateway in the cloud, where many servers share one address. There it is even harder to see, because each single server looks healthy.'],
      loop([['Open', 'takes a port'], ['Use', '5 ms'], ['Close', ''], ['TIME_WAIT', '60 s blocked']]),
      ['What is the best repair?', 'Use open connections again', 'Restart the server each hour', 'Buy a faster processor', 'Then hardly any new ports are needed.'],
      `ports = 60999 - 32768 + 1       # the usual range on Linux
wait = 60                       # seconds in TIME_WAIT
print(ports, "ports,", ports // wait, "new connections per second at most")

requests, each_ms = 2000, 5
print("with a pool:", requests * each_ms // 1000, "connections are enough")`, '28232 ports, 470 new connections per second at most\nwith a pool: 10 connections are enough'),
    Q('tail-latency', 'A page asks 50 services at the same time. Each is slow in only 1% of the cases. Why is the page slow so often?',
      'The page waits for the slowest one. The chance that all 50 are quick is only 0.99 to the power of 50, about 61%.',
      ['So four of ten page views meet at least one slow answer. What is rare for a single service becomes normal for the whole. This is why large companies look at the slowest 1% or 0.1% and not at the average. In networks, the slow cases come from lost packets that are sent again (often after 200 ms or more), full queues in a switch when many answers arrive at the same moment, and new connections with their handshakes.',
       'What helps: ask fewer services, or combine questions. Set a time limit for each, and show the page without this part if it is not important. Send the same question to a second copy if the first has not answered after, say, the usual p95 time, and take the quicker answer. That costs about 5% more requests and removes most of the slow cases. But only do this for questions that change nothing, or a payment happens twice. And spread the answers a little in time, so that they do not all arrive in the same millisecond.'],
      plot('services asked', 'page views with a slow part %', [['1% slow each', [1, 10, 18, 26, 33, 39]]], 'From 1 to 50 services.'),
      ['Which request must not simply be sent twice?', 'Pay 500', 'Read the price', 'Load a picture', 'Reading twice changes nothing, paying twice does.'],
      `for n in (1, 10, 50, 100):
    print(f"{n:3} services: {1 - 0.99 ** n:.0%} of the pages have a slow part")

print(f"with a second try: {1 - (1 - 0.01 * 0.01) ** 50:.1%}")`, '  1 services: 1% of the pages have a slow part\n 10 services: 10% of the pages have a slow part\n 50 services: 39% of the pages have a slow part\n100 services: 63% of the pages have a slow part\nwith a second try: 0.5%'),
  ],
};
