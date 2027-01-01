<!-- Generated daily by scripts/readme.mjs. Edit that file or scripts/projects.json, not this one. -->
<p><img src="assets/monitor.svg" width="100%" align="top" alt="arumes31 as a terminal system monitor on 31 Dec 2026. 21,958 contributions in the last year, current streak 93 days, longest 135 days. 52 projects with 15,213 commits and 201 stars, 3,348 of 6,095 pull requests merged. Main languages: Rust 46.0%, Go 21.3%, JavaScript 21.2%."><a href="https://github.com/arumes31/ruptime"><img src="assets/card-1.svg" width="50%" align="top" alt="ruptime: Self-hosted uptime monitoring in Rust (PostgreSQL, Leptos UI) 50 stars, Rust, 108 commits."></a><a href="https://github.com/arumes31/rauth"><img src="assets/card-2.svg" width="50%" align="top" alt="rauth: One login in front of all your self-hosted apps: forward auth for nginx, Caddy and Traefik with password + TOTP or passkey sign-in, session management and an admin console. Go, Redis. 34 stars, Go, 1,103 commits."></a><a href="https://github.com/arumes31/noxa"><img src="assets/card-3.svg" width="50%" align="top" alt="noxa: Self-hosted voice, video, screen sharing, and chat. Go server, Windows desktop client, and mobile/web PWA. 15 stars, Rust, 1,478 commits."></a><a href="https://github.com/arumes31/redrx"><img src="assets/card-4.svg" width="50%" align="top" alt="redrx: Self-hosted URL shortener: one static Go binary on PostgreSQL or SQLite with optional Redis, QR codes, link rotation, GeoIP analytics and phishing checks on every redirect. 15 stars, Go, 407 commits."></a><a href="https://github.com/arumes31?tab=repositories"><img src="assets/projects.svg" width="100%" align="top" alt="All 52 projects sorted by commits, archived ones last, with language, pull requests and age. The tree below links to each of them."></a></p>
<p>Hi, I'm Daniel, a systems engineer in Austria. I build self-hosted software, and every process above is a repository you can open and read. Click a card, or pick any project from the tree:</p>
<pre>~ $ pstree <a href="https://github.com/arumes31">arumes31</a>
arumes31
├─ <b>security &#38; access</b>
│  ├─ <a href="https://github.com/arumes31/rauth">rauth</a>                       One login in front of all your apps
│  ├─ <a href="https://github.com/arumes31/blocklist">blocklist</a>                   IP blocklist manager for firewalls
│  ├─ <a href="https://github.com/arumes31/vulfixx">vulfixx</a>                     CVE tracker matched to your assets
│  ├─ <a href="https://github.com/arumes31/gcrypt">gcrypt</a>                      Encrypted Google Drive sync client (archived)
│  ├─ <a href="https://github.com/arumes31/openvasconf">openvasconf</a>                 Schedules weekly Greenbone/OpenVAS scans
│  └─ <a href="https://github.com/arumes31/mon-captcha">mon-captcha</a>                 3D voxel monster CAPTCHA
├─ <b>network &#38; firewalls</b>
│  ├─ <a href="https://github.com/arumes31/wiredraft">wiredraft</a>                   Rack, cabling and VLAN planning
│  ├─ <a href="https://github.com/arumes31/whois">whois</a>                       Network diagnostics dashboard
│  ├─ <a href="https://github.com/arumes31/fortigate-scp-backup">fortigate-scp-backup</a>        FortiGate backup and security suite
│  ├─ <a href="https://github.com/arumes31/resolix">resolix</a>                     DNS resolver for Tailscale networks
│  ├─ <a href="https://github.com/arumes31/ye3ipsec-wan">ye3ipsec-wan</a>                IPsec gateway on strongSwan and Alpine
│  ├─ <a href="https://github.com/arumes31/fgt-webhook-shaper">fgt-webhook-shaper</a>          FortiGate traffic shaping for Plex
│  ├─ <a href="https://github.com/arumes31/fortigate-config-generator">fortigate-config-generator</a>  FortiGate configs from templates (archived)
│  ├─ <a href="https://github.com/arumes31/fortiplug">fortiplug</a>                   Firefox policy tools for FortiGate
│  ├─ <a href="https://github.com/arumes31/docker-openvpn-client">docker-openvpn-client</a>       OpenVPN client with killswitch
│  └─ <a href="https://github.com/arumes31/ip-monitor">ip-monitor</a>                  Ping monitor with alerts and charts (archived)
├─ <b>operations &#38; patching</b>
│  ├─ <a href="https://github.com/arumes31/ruptime">ruptime</a>                     Uptime monitoring in Rust
│  ├─ <a href="https://github.com/arumes31/rdockr">rdockr</a>                      Web UI for Docker, Swarm and Kubernetes
│  ├─ <a href="https://github.com/arumes31/hookwise">hookwise</a>                    Turns alerts into ConnectWise tickets
│  ├─ <a href="https://github.com/arumes31/rdt">rdt</a>                         Build and monitor Windows deployments
│  ├─ <a href="https://github.com/arumes31/rpatch">rpatch</a>                      Patch manager for Linux servers
│  ├─ <a href="https://github.com/arumes31/servworx">servworx</a>                    Restarts containers that keep failing
│  ├─ <a href="https://github.com/arumes31/kumawise">kumawise</a>                    Uptime Kuma alerts to ConnectWise (archived)
│  ├─ <a href="https://github.com/arumes31/rhyper">rhyper</a>                      Hyper-V replacement for Windows 11
│  ├─ <a href="https://github.com/arumes31/cw-winget">cw-winget</a>                   WinGet through ConnectWise Automate
│  └─ <a href="https://github.com/arumes31/macos-intune">macos-intune</a>                Keeps third-party macOS apps patched
├─ <b>files &#38; backup</b>
│  ├─ <a href="https://github.com/arumes31/uplarr">uplarr</a>                      Moves local files to SFTP servers
│  ├─ <a href="https://github.com/arumes31/schnorarr">schnorarr</a>                   Syncs media libraries across servers
│  ├─ <a href="https://github.com/arumes31/rbackup">rbackup</a>                     Deduplicating encrypted backup server
│  ├─ <a href="https://github.com/arumes31/gitduppy">gitduppy</a>                    Scheduled Git mirroring
│  ├─ <a href="https://github.com/arumes31/image-resizer">image-resizer</a>               Batch image resizer in the browser
│  ├─ <a href="https://github.com/arumes31/nextcloud-maintenance">nextcloud-maintenance</a>       Nextcloud occ maintenance on a schedule
│  └─ <a href="https://github.com/arumes31/nextcloud-smb">nextcloud-smb</a>               Nextcloud image with SMB storage
├─ <b>mail, chat &#38; news</b>
│  ├─ <a href="https://github.com/arumes31/noxa">noxa</a>                        Voice, video, screen sharing and chat
│  ├─ <a href="https://github.com/arumes31/ts3news">ts3news</a>                     TeamSpeak bot for free PC games (archived)
│  ├─ <a href="https://github.com/arumes31/rmail">rmail</a>                       Mail server in one Rust process
│  ├─ <a href="https://github.com/arumes31/mail-delivery-tester">mail-delivery-tester</a>        SMTP/IMAP delivery monitor
│  ├─ <a href="https://github.com/arumes31/taunewlety">taunewlety</a>                  Personal newsletters for Plex users
│  └─ <a href="https://github.com/arumes31/discord-autodelete">discord-autodelete</a>          Deletes Discord messages after 7 days
├─ <b>games &#38; hobby</b>
│  ├─ <a href="https://github.com/arumes31/rcard">rcard</a>                       Vault for trading card collectors
│  ├─ <a href="https://github.com/arumes31/palworld-starter">palworld-starter</a>            Web controller for Palworld servers
│  ├─ <a href="https://github.com/arumes31/dgsmgt">dgsmgt</a>                      Game server panel for Docker
│  ├─ <a href="https://github.com/arumes31/soulmask-control">soulmask-control</a>            Web control for Soulmask servers (archived)
│  └─ <a href="https://github.com/arumes31/rtwitchminer">rtwitchminer</a>                Twitch channel points miner
├─ <b>web &#38; business</b>
│  ├─ <a href="https://github.com/arumes31/redrx">redrx</a>                       URL shortener in one static binary
│  ├─ <a href="https://github.com/arumes31/rdash">rdash</a>                       Heimdall dashboard rebuilt in Rust
│  ├─ <a href="https://github.com/arumes31/seliworks">seliworks</a>                   Farm time tracking and billing
│  ├─ <a href="https://github.com/arumes31/hackwerk">hackwerk</a>                    Scheduling for wood-chipping jobs
│  ├─ <a href="https://github.com/arumes31/gitindex">gitindex</a>                    Lists public repos and mirrors READMEs
│  └─ <a href="https://github.com/arumes31/heimdall-design">heimdall-design</a>             Theme gallery for Heimdall dashboards
└─ <b>new</b>
   ├─ <a href="https://github.com/arumes31/rbrowser">rbrowser</a>                    Native Windows desktop browser in Rust…
   └─ <a href="https://github.com/arumes31/rcam">rcam</a>                        Self-hosted Rust NVR and IP-camera…</pre>
