# Experimental CMS prototypes — not deployed

This directory contains **local-only experiments**, not a production CMS or a copy of the live website. It is not connected to audit, WordPress, the therapist API, or GitHub. No real website snapshots, user data, production credentials, certificates, databases, or dependency directories are included.

The prototypes contain a structured bilingual SQLite content store with draft/review/publish workflow; local authentication and account management; an HTTPS editor restricted to loopback; and a separate Next.js article preview that reads published content, and an isolated media-validation prototype. The editor and preview can be exercised together using a newly created fictional test database. Medical content requires independent approval of an exact revision. Failed auth or storage does not expose drafts. Unverified reviewer text is not displayed.

## Local tests

Requirements: Node.js 24, npm, OpenSSL, a POSIX system, and permission to bind loopback ports. `node:sqlite` may emit an experimental warning. Install the exact dependency versions declared in `package.json` from your approved package registry; no lockfile has been verified for this copy.

```sh
npm install
npm test
npm run test:render
npm run test:media
npm run test:media-http
npm run build:preview
npm run test:local-http
```

The media test generates fictional raster data in memory and uses sharp 0.35.6 (tested with libvips 8.18.8). The final command binds loopback addresses temporarily, generates self-signed certificates for pinned test connections, uses fictional accounts and fresh temporary databases, and shuts down the servers. It makes no requests to either Nafsi site and never installs a system trust certificate. Ports in the tests must be free. The Next.js preview uses dynamic SSR, not ISR.

## Optional local editor

The editor is a test-only program; never expose it on a network. It requires a private directory under Node's `os.tmpdir()` with a test certificate, an explicit bootstrap account and a separate SQLite file. The certificate is self-signed; no trusted system certificate is installed. Use fictional credentials, never real staff or patient data. From the repository root:

```sh
cms_tmp_root=$(node -p "require('node:os').tmpdir()")
cms_demo_dir=$(mktemp -d "${cms_tmp_root%/}/cms-demo.XXXXXXXX")
openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 1 -subj '/CN=127.0.0.1' -addext 'subjectAltName=IP:127.0.0.1' -keyout "$cms_demo_dir/key.pem" -out "$cms_demo_dir/cert.pem"
chmod 600 "$cms_demo_dir/key.pem"
CMS_DEMO_DIR="$cms_demo_dir" python3 - <<'PY'
import getpass, json, os
username = input('Fictional administrator name: ')
password = getpass.getpass('Fictional administrator password (12+ characters): ')
fd = os.open(os.path.join(os.environ['CMS_DEMO_DIR'], 'bootstrap.json'), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
with os.fdopen(fd, 'w') as file:
    json.dump({'username': username, 'password': password}, file)
PY
CMS_EDITOR_KEY="$cms_demo_dir/key.pem" CMS_EDITOR_CERT="$cms_demo_dir/cert.pem" CMS_EDITOR_BOOTSTRAP="$cms_demo_dir/bootstrap.json" CMS_EDITOR_DB="$cms_demo_dir/content.sqlite" CMS_EDITOR_PORT=43197 node prototypes/cms-editor/server.mjs
```

The address is `https://127.0.0.1:43197/editor/login`. A browser will warn about the self-signed test certificate; never bypass certificate warnings on real websites. Stop with Ctrl-C and remove the temporary directory and its bootstrap file after use. The initial account is explicitly chosen; there is no default password. After initial creation, the bootstrap file is unnecessary for the same test database.

## Important gaps

The experimental media module validates PNG, JPEG, WebP and AVIF by decoding and re-encoding to WebP, and checks editor authorization and content integrity; it includes a separate loopback-only HTTP upload handler but is not wired to the editor; it has no public serving, lifecycle management, media backups, decoder process isolation or independent security review. A process crash may leave an unreferenced file. Never serve the private media directory directly. HTTP tests use pinned local TLS and synthetic data. Restorable backups require a write barrier and a consistent snapshot of both database and media files with digest checks. Decoder isolation is required before any public use.

There is no verified real-site migration or design parity, CMS hosting, SSO or MFA, trusted team provisioning, production recovery process, secure out-of-band password delivery, forced password rotation, upload/media management, production backups, schema migration process, ISR, cache invalidation, live-data integration, or independent security review. The login guard uses per-process memory and the socket address only; it is unsuitable behind a proxy or across multiple instances. Auth and content share one SQLite database for atomic authorization, but the local data store and audit trail are not production-hardened. Existing CMS user/session identities, HTML snapshots, and content remain outside this copy. Do not use it for clinical data or expose it publicly.
