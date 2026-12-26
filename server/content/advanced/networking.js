import { Q, flow, table, layers, steps, bars, tree } from '../kit.js';

export default [
  Q('type-url', 'The classic interview question: what happens when you type https://example.com and press Enter?',
    'Name to address (DNS), connection (TCP), encryption (TLS), request and answer (HTTP), and then the browser builds the page.',
    ['Begin with the overview in one sentence, then go through the steps. First the browser looks into its own memory. If nothing is there, it asks DNS for the address. Then it opens a TCP connection to port 443, which costs one round trip. TLS 1.3 needs one more: the server shows its certificate, and both agree on a key. Only now does the browser send `GET /`.',
      'On the way, your laptop finds the MAC address of the router with ARP, the router replaces your private address (NAT), and other routers pass each packet on. On the other side there is often not the server itself, but a CDN or a load balancer that passes the request on to one of many servers. The answer has a status, headers and the HTML. The browser reads it and finds more files: styles, scripts, pictures. They use the same connection.',
      'Good candidates offer depth instead of rushing through: "Shall I go deeper into DNS, the connection, or the drawing of the page?" Add numbers. With 40 ms there and back: DNS 40, TCP 40, TLS 40, HTTP 40, so 160 ms before the first byte, plus the work of the server. The second visit skips nearly all of it. HTTP/3 puts TCP and TLS steps together and saves one round trip.'],
    steps([['DNS', 'name → 192.0.2.10', '40 ms'], ['TCP', 'SYN, SYN-ACK, ACK', '80 ms'], ['TLS 1.3', 'certificate and key', '120 ms'], ['HTTP', 'GET / → 200', '160 ms + server'], ['Browser', 'styles, scripts, pictures', '']]),
    ['The connection is still open. Which steps does the second request need?', 'Only HTTP', 'DNS, TCP, TLS and HTTP', 'TCP and HTTP', 'Name, connection and key are already there.'],
    `rtt, server = 40, 60             # milliseconds

first = {"DNS": rtt, "TCP": rtt, "TLS": rtt, "HTTP": rtt + server}
total = 0
for step, ms in first.items():
    total += ms
    print(f"{step:5}{total:5} ms")
print("second request:", first["HTTP"], "ms")`, 'DNS     40 ms\nTCP     80 ms\nTLS    120 ms\nHTTP   220 ms\nsecond request: 100 ms'),
  Q('office-plan', 'Plan the addresses for a company with three offices, guests, and a cloud.',
    'Give each place one large block, split it by purpose in the same way everywhere, and leave room. Never let two blocks overlap.',
    ['Ask first: how many people, how many devices for each, how many offices in five years? Count two to three devices for each person. For 200 people, plan 600 addresses, so a /22 with 1,022 devices.',
      'Then take a pattern that people can read: 10.(place).(purpose).x. Office 1 is 10.1.0.0/16, office 2 is 10.2.0.0/16, and the cloud is 10.100.0.0/16. In each, the same numbers mean the same: 0 to 3 staff, 10 guests, 20 phones, 30 servers. Each purpose is its own VLAN with firewall rules in between. Guests only reach the internet. A single route per office is enough, because everything in it begins with the same numbers.',
      'The mistake that costs most later is overlapping. If the cloud and an office both use 10.0.0.0/16, they cannot be connected without tricks. The same is true for a company that you buy or a partner. So keep one list of all blocks, avoid 192.168.0.0/24 and 192.168.1.0/24, because homes use them and VPN users would have a conflict, and leave free blocks between the used ones. Check the list with a program.'],
    tree(['10.0.0.0/8', [['Office 1: 10.1.0.0/16', ['staff 10.1.0.0/22', 'guests 10.1.10.0/24', 'servers 10.1.30.0/24']], ['Office 2: 10.2.0.0/16', ['same pattern']], ['Cloud: 10.100.0.0/16', ['zone A', 'zone B']]]]),
    ['The cloud and the office both use 10.0.0.0/16. What is the problem?', 'They cannot be connected simply', 'The internet becomes slow', 'The addresses cost twice', 'A router would not know which one is meant.'],
    `import ipaddress as ip
from itertools import combinations

plan = {"office 1": "10.1.0.0/16", "office 2": "10.2.0.0/16",
        "cloud": "10.100.0.0/16", "partner": "10.2.128.0/20"}
for (a, x), (b, y) in combinations(plan.items(), 2):
    if ip.ip_network(x).overlaps(ip.ip_network(y)):
        print("conflict:", a, "and", b)

need = 600
prefix = next(p for p in range(30, 0, -1) if 2 ** (32 - p) - 2 >= need)
print(f"{need} devices need a /{prefix}")`, 'conflict: office 2 and partner\n600 devices need a /22'),
  Q('some-users', 'Users of one provider cannot open your site. Everybody else can. How do you search?',
    'Find what these users have in common, then test layer by layer from their side: name, way, port, certificate, page.',
    ['First collect facts and do not touch anything. Which provider, which city, IPv4 or IPv6, since when? Was anything changed at this time, on your side or theirs? One user with a screenshot of `nslookup`, `tracert` and `curl -v` helps more than twenty messages "does not work".',
      'Then go through the layers. Name: does their resolver give the right address? An old answer or a wrong DNSSEC signature hits only some resolvers. Way: does the trace stop at a certain company? Then compare with the way from another provider. Port: does TCP 443 open? Perhaps your own firewall blocks a range, because one address behind their NAT was abusive, and thousands of users share it. IPv6: if you have an AAAA record but the IPv6 way is broken, only people with IPv6 suffer. Size: small answers work and large ones hang, so think of the MTU.',
      'While you search, help the users: take away the AAAA record, or lead them over a CDN. If the fault is with the provider, write to their network team with the exact addresses, times and traces from both directions, because the way back can be different from the way there. Afterwards, set up checks from several providers and over IPv4 and IPv6. Then you will know it before the users write.'],
    steps([['Who?', 'one provider, only IPv6', ''], ['Name', 'right address', 'ok'], ['Way (IPv6)', 'stops at hop 5', 'here'], ['Now', 'remove the AAAA record', 'users are back'], ['Then', 'write to the provider', '']]),
    ['Only users with IPv6 have the problem. What brings them back quickly?', 'Taking away the AAAA record', 'Restarting the database', 'A new design for the page', 'Then their devices use IPv4.'],
    `reports = [
    {"provider": "A", "ip": 6, "ok": False}, {"provider": "A", "ip": 4, "ok": True},
    {"provider": "B", "ip": 6, "ok": False}, {"provider": "B", "ip": 4, "ok": True},
    {"provider": "A", "ip": 6, "ok": False}, {"provider": "C", "ip": 4, "ok": True},
]
for key in ("provider", "ip"):
    for value in sorted({r[key] for r in reports}):
        group = [r["ok"] for r in reports if r[key] == value]
        print(key, value, f"{group.count(False)} of {len(group)} fail")`, 'provider A 2 of 3 fail\nprovider B 1 of 2 fail\nprovider C 0 of 1 fail\nip 4 0 of 3 fail\nip 6 3 of 3 fail'),
  Q('far-users', 'Your server is in Mumbai. For users in Brazil, the page takes three seconds. What do you do?',
    'Count the round trips. Then make them fewer, and make them shorter with a CDN. A faster server hardly helps.',
    ['Light in a glass fibre travels about 200,000 km per second. Mumbai to São Paulo is about 14,000 km, so at least 140 ms there and back, and in reality about 300, because cables do not run straight. Nobody can program this away. If the page needs ten round trips one after the other, three seconds are gone, even if the server answers at once.',
      'Fewer round trips: keep connections open, use HTTP/2 or HTTP/3 and TLS 1.3, and avoid redirects, since each one costs a full trip. Avoid chains: HTML loads a script, which loads another one, which asks for data. Send the data with the page, or tell the browser early what it will need. Shorter ways: a CDN keeps pictures, scripts and pages that are equal for everybody close to the users. It also ends TCP and TLS nearby, so that only one trip goes to Mumbai, over a connection that is already open.',
      'What remains is personal data. Options, from cheap to expensive: load it after the page, keep a read-only copy of the database in the region, or run the whole system in several regions. The last one makes writing hard, because two copies can disagree, so do it only if the business needs it. Measure before and after with real users from the region, at p75 and not on your computer next to the server.'],
    bars([['ten round trips to Mumbai', 3000], ['four round trips', 1200], ['CDN nearby, one trip to Mumbai', 420]], ' ms', 'An example with 300 ms to Mumbai and 30 ms to the CDN.'),
    ['The server answers in 20 ms, but the page needs ten round trips of 300 ms. What helps most?', 'Fewer round trips', 'A server with 10 ms', 'More memory', 'The server only makes up a tiny part of the time.'],
    `far, near, server = 300, 30, 20       # ms

print("before:       ", 10 * far + server)
print("fast server:  ", 10 * far + server // 2)
print("fewer trips:  ", 4 * far + server)
print("with a CDN:   ", 4 * near + far + server)
print("limit by light:", round(2 * 14000 / 200000 * 1000), "ms")`, 'before:        3020\nfast server:   3010\nfewer trips:   1220\nwith a CDN:    440\nlimit by light: 140 ms'),
  Q('move-site', 'Move a website to a new provider without any interruption. What is your plan?',
    'Build the new one next to the old one, test it before the switch, lower the TTL early, switch, watch, and keep the way back open.',
    ['One week before: write down all DNS records, also the forgotten ones for mail and proofs. Most moves break the mail and not the website. Lower the TTL of the records that will change to 300 seconds, and wait at least as long as the old TTL.',
      'Build the new side completely, with a certificate. You can test it before anybody else sees it: `curl --resolve example.com:443:198.51.100.7 https://example.com/` sends the request to the new address, without any change in DNS. Data is the hard part. Two systems must not both accept orders without knowing of each other. Either both use the same database during the move, or the old one passes everything on to the new one, or you announce a short time in which the shop is read-only.',
      'Then switch the record. For a while, both sides get visitors, because not everybody keeps to the TTL. So the old side stays on for some days, best as a relay that passes everything on. Watch errors and orders on both sides. Agree beforehand on when you go back, for example "more than 1% errors for five minutes", and make sure that going back does not lose new orders. Only at the end, raise the TTL and cancel the old contract.'],
    steps([['7 days before', 'list all records, TTL to 300', ''], ['3 days before', 'test the new side with --resolve', ''], ['Day 0', 'change the A record', 'both sides answer'], ['Day 0 to 3', 'the old side passes on', ''], ['Day 7', 'TTL up, switch off', '']]),
    ['How do you test the new server before the DNS change?', 'Send requests directly to its address', 'Ask some users to try', 'Change DNS for a minute', '`curl --resolve` does this without touching DNS.'],
    `old = {"www A": "192.0.2.10", "@ MX": "mx1.example.com", "@ TXT": "v=spf1 -all", "shop CNAME": "shops.example.net"}
new = {"www A": "198.51.100.7", "@ MX": "mx1.example.com", "shop CNAME": "shops.example.net"}
planned = {"www A"}

for name in sorted(old.keys() | new.keys()):
    if name not in new:
        print("MISSING:", name)
    elif old.get(name) != new[name]:
        print("planned:" if name in planned else "UNEXPECTED:", name)`, 'MISSING: @ TXT\nplanned: www A'),
];
