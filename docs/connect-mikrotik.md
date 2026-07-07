# Connecting a real MikroTik router

Rabta uses RouterOS v7's REST API to check which clients are online, and to
suspend/reconnect a client's internet by disabling/enabling their PPPoE
login — the same thing you'd do by hand in Winbox, just automatic. Until you
connect a router here, Rabta just checks whether it responds on the network
(no client-level detail, no suspend/reconnect).

## 1. Turn on the API service (www-ssl)

RouterOS's REST API rides on its HTTPS web service.

1. Open Winbox (or the router's web interface) → **IP → Services**.
2. Find **www-ssl** and double-click it.
3. Set **Enabled**, and note the **Port** (default `443` — you can change it
   if something else on your network already uses 443).
4. Leave **www** (the plain-HTTP one) disabled — Rabta always uses HTTPS so
   your router password is never sent unencrypted.

Your router ships with a self-signed certificate on this service, which is
completely normal — Rabta has a "self-signed certificate" checkbox in the
router form for exactly this (checked by default). You don't need to buy or
install a real certificate unless you want to.

## 2. Create a limited API user — not your admin login

Never give Rabta your main admin username/password. Create a dedicated user
with only the permissions it actually needs:

1. **System → Users → Groups → Add**. Name it something like `rabta-api`.
   Under **Policy**, tick only: `read`, `write`, `api`, `rest-api`. Leave
   everything else (especially `ftp`, `reboot`, `sensitive`, `password`)
   unticked.
2. **System → Users → Add**. Name it (e.g. `rabta-api`), set a strong
   password, and assign it to the `rabta-api` group you just made.
3. This way, even if something went wrong, this login can't reboot your
   router, change other users' passwords, or touch anything outside PPPoE
   management.

## 3. Make the router reachable from the internet

Rabta's servers need to reach your router over the internet to call this
API — your router is normally only reachable from inside your own network,
so you need one of:

### Option A: Port forward (simplest, most common)

If your MikroTik is itself your internet-facing router (has a public IP on
one interface):

1. **IP → Firewall → NAT → Add**.
2. Chain: `dstnat`. Protocol: `tcp`. Dst. Port: pick a port on the **public**
   side (can be the same 443, or a different one like `8443` if you'd rather
   not expose 443 directly).
3. Action: `dst-nat`. To Addresses: your router's own management IP (often
   `127.0.0.1` if forwarding to itself, or its LAN IP). To Ports: the
   www-ssl port from step 1.
4. In Rabta's router form, use your **public IP or DDNS hostname** as the
   host, and the **public-side port** you chose here.

If your MikroTik sits behind a separate modem/router, forward the port on
that device to the MikroTik's LAN IP instead, then follow the same idea.

### Option B: Dynamic DNS (if your public IP changes)

Most home/business internet connections don't have a fixed IP. RouterOS has
built-in DDNS support:

1. **IP → Cloud**, enable **DDNS Enabled**. RouterOS gives you a free
   `something.sn.mynetname.net` hostname that always points at your current
   public IP.
2. Use that hostname (instead of a raw IP) as the host in Rabta's router
   form.

### Option C: VPN (more secure, more setup)

If you're comfortable with it, put the router on a VPN (WireGuard is built
into RouterOS v7) and use its VPN IP as the host instead of exposing
anything to the public internet directly. This is more secure but requires
a VPN endpoint on the other side — a reasonable next step once you're past
initial setup, not required to get started.

## 4. Add the router in Rabta

1. Go to **Network → Add router** in Rabta.
2. Fill in the name/model/area as usual, plus:
   - **Host**: the public IP or DDNS hostname from step 3.
   - **API port**: the public-side port you forwarded (step 3), not the
     internal www-ssl port if they differ.
   - **API username / password**: the `rabta-api` login from step 2.
   - **Self-signed certificate**: leave checked unless you installed a real
     certificate on www-ssl.
3. Save, then click **Sync now** on the router card — it should show
   "online" within a few seconds if everything's connected correctly.

## Troubleshooting

- **Router shows "offline" right after saving** — double check the port
  forward: from a phone on mobile data (not your own WiFi), try visiting
  `https://<your-host>:<your-port>` in a browser. You should get a
  certificate warning (expected, since it's self-signed) but the connection
  should succeed. If it times out, the port forward isn't working yet.
- **"No PPPoE secret named X found"** — the client's username in Rabta
  doesn't exactly match a PPP secret on the router. Check **PPP → Secrets**
  in Winbox for the exact name (case-sensitive).
- **Suspend/reconnect says "queued, will retry"** — this means the router
  was unreachable at that exact moment. It retries automatically every 15
  minutes; you can also just click **Sync now** on the router once it's
  back up to retry immediately.
- **Works from your own network but not from Rabta** — almost always the
  port forward, not Rabta. Test from a connection outside your own network
  (mobile data), not a device on the same WiFi as the router.
