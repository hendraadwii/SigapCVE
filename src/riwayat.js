// Teknologi yang seluruh riwayat celahnya ada di OSV.dev: [ekosistem, nama di sana, nama produk yang sama di NVD].
const B = 'Bitnami'
export const RIWAYAT = {
  nginx: [B, 'nginx', 'F5 NGINX Open Source', 'NGINX Open Source'], php: [B, 'php', 'PHP Group PHP'], python: [B, 'python', 'CPython'], 'node.js': [B, 'node', 'node', 'nodejs node'],
  golang: [B, 'golang', 'Go standard library'], openjdk: [B, 'java'], ruby: [B, 'ruby'], '.net': [B, 'dotnet'], postgresql: [B, 'postgresql'], mariadb: [B, 'mariadb', 'MariaDB Server'], mongodb: [B, 'mongodb', 'MongoDB Server'],
  redis: [B, 'redis'], elasticsearch: [B, 'elasticsearch', 'Elastic Elasticsearch'], wordpress: [B, 'wordpress', 'WordPress Foundation WordPress'], 'apache http server': [B, 'apache', 'Apache HTTP Server', 'Apache Software Foundation Apache HTTP Server'],
  moodle: [B, 'moodle'], 'apache tomcat': [B, 'tomcat', 'Apache Tomcat', 'Apache Software Foundation Apache Tomcat'], joomla: [B, 'joomla', 'Joomla! CMS'], drupal: [B, 'drupal', 'Drupal core'], magento: [B, 'magento'], opencart: [B, 'opencart'],
  phpmyadmin: [B, 'phpmyadmin'], jenkins: [B, 'jenkins', 'Jenkins Project Jenkins'], gitlab: [B, 'gitlab'], gitea: [B, 'gitea', 'go-gitea/gitea'], grafana: [B, 'grafana', 'Grafana OSS'], prometheus: [B, 'prometheus', 'prometheus/prometheus'],
  rabbitmq: [B, 'rabbitmq', 'rabbitmq-server'], 'apache kafka': [B, 'kafka', 'Apache Kafka', 'Apache Software Foundation Apache Kafka'], keycloak: [B, 'keycloak'], haproxy: [B, 'haproxy'], odoo: [B, 'odoo', 'Odoo Community'],
  codeigniter: [B, 'codeigniter', 'codeigniter4/CodeIgniter4'], nextcloud: [B, 'nextcloud', 'Nextcloud Server'], traefik: ['Go', 'github.com/traefik/traefik/v2', 'traefik/traefik'], caddy: ['Go', 'github.com/caddyserver/caddy/v2', 'caddyserver/caddy'],
  kubernetes: ['Go', 'k8s.io/kubernetes'], ansible: ['PyPI', 'ansible'], ollama: ['Go', 'github.com/ollama/ollama', 'ollama/ollama'], laravel: ['Packagist', 'laravel/framework', 'laravel/framework'], vue: ['npm', 'vue', 'vuejs/core'],
  'next.js': ['npm', 'next', 'vercel/next.js', 'Vercel Next.js'], django: ['PyPI', 'django', 'djangoproject Django'], angular: ['npm', '@angular/core', 'angular/angular'], nuxt: ['npm', 'nuxt', 'nuxt/nuxt'], svelte: ['npm', 'svelte', 'sveltejs/svelte'],
  flask: ['PyPI', 'flask', 'pallets/flask'], fastapi: ['PyPI', 'fastapi', 'fastapi/fastapi'], symfony: ['Packagist', 'symfony/symfony', 'symfony/symfony'], yii: ['Packagist', 'yiisoft/yii2', 'yiisoft/yii2'],
  'express.js': ['npm', 'express', 'expressjs/express'], livewire: ['Packagist', 'livewire/livewire', 'livewire/livewire'], electron: ['npm', 'electron', 'electron/electron'], n8n: ['npm', 'n8n', 'n8n-io/n8n']
}
export const riwayat = (term) => Object.hasOwn(RIWAYAT, term) ? RIWAYAT[term] : null

const polos = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
// Nama produk di NVD yang sebenarnya teknologi itu sendiri, bukan plugin atau produk lain.
export function produkSama(term, label) {
  const nama = new Set([label, ...(riwayat(term)?.slice(2) ?? [])].map(polos))
  return (n) => nama.has(polos(n))
}

// Versi yang ditulis pendek bisa berarti banyak versi: "8.1" menjadi 8.1.0 dan 8.1.99999, "8" menjadi 8.0.0 dan 8.99999.99999.
export function batasVersi(teks) {
  const v = String(teks ?? '').trim().replace(/^v(?=\d)/i, '').replace(/(\.[x*])+$/i, '')
  if (!/^\d[\w.+-]{0,29}$/.test(v)) return null
  if (!/^\d+(\.\d+)?$/.test(v)) return [v]
  return v.includes('.') ? [`${v}.0`, `${v}.99999`] : [`${v}.0.0`, `${v}.99999.99999`]
}

// Gabungan riwayat lengkap dengan CVE terbaru dari NVD yang mungkin belum masuk ke sana.
export function gabungRiwayat(lengkap, terbaru) {
  const ada = new Set(lengkap.items.map((c) => c.id)), dinilai = new Set(lengkap.diketahui)
  return [...lengkap.items, ...terbaru.filter((c) => !ada.has(c.id) && c.hasil !== 'aman' && !(c.hasil === 'cek' && dinilai.has(c.id)))]
}
