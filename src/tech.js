// Katalog teknologi. Baris: [kata kunci NVD, nama tampil, ikon, alias untuk pencarian, populer]
export const CATEGORIES = {
  jaringan: { name: 'Jaringan', icon: 'router', tip: ['Tutup halaman admin dari internet', 'Izinkan akses hanya dari jaringan kantor atau lewat VPN.'], items: [
    ['mikrotik', 'MikroTik', 'mikrotik', 'routeros winbox', 1], ['cisco', 'Cisco', 'cisco', 'ios asa', 1], ['fortinet', 'Fortinet', 'fortinet', 'fortigate fortios', 1],
    ['ubiquiti', 'Ubiquiti', 'ubiquiti', 'unifi', 1], ['palo alto networks', 'Palo Alto', 'paloaltonetworks', 'pan-os'], ['juniper', 'Juniper', 'junipernetworks', 'junos'],
    ['tp-link', 'TP-Link', 'tplink', 'tplink'], ['d-link', 'D-Link', 'router', 'dlink'], ['netgear', 'NETGEAR', 'netgear', ''], ['huawei', 'Huawei', 'huawei', ''],
    ['zyxel', 'Zyxel', 'router', ''], ['ruijie', 'Ruijie', 'router', 'reyee'], ['sophos', 'Sophos', 'router', ''], ['sonicwall', 'SonicWall', 'sonicwall', ''],
    ['pfsense', 'pfSense', 'pfsense', ''], ['openwrt', 'OpenWrt', 'openwrt', ''], ['openvpn', 'OpenVPN', 'openvpn', 'vpn'], ['wireguard', 'WireGuard', 'wireguard', 'vpn'],
    ['f5 big-ip', 'F5 BIG-IP', 'f5', ''], ['hikvision', 'Hikvision', 'router', 'cctv kamera'], ['dahua', 'Dahua', 'router', 'cctv kamera'], ['synology', 'Synology', 'synology', 'nas'], ['qnap', 'QNAP', 'qnap', 'nas']
  ] },
  server: { name: 'Server dan OS', icon: 'server', tip: ['Nyalakan pembaruan keamanan otomatis', 'Jadwalkan juga waktu restart, karena sebagian patch baru aktif setelahnya.'], items: [
    ['windows server', 'Windows Server', 'windows', 'microsoft', 1], ['linux kernel', 'Linux', 'linux', 'kernel', 1], ['ubuntu', 'Ubuntu', 'ubuntu', '', 1], ['debian', 'Debian', 'debian', ''],
    ['red hat', 'Red Hat', 'redhat', 'rhel'], ['almalinux', 'AlmaLinux', 'almalinux', 'centos'], ['vmware', 'VMware', 'vmware', 'esxi vcenter', 1], ['proxmox', 'Proxmox', 'proxmox', 'pve', 1],
    ['citrix', 'Citrix', 'citrix', 'netscaler'], ['exchange server', 'Exchange Server', 'mail', 'microsoft email'], ['sharepoint', 'SharePoint', 'server', 'microsoft'],
    ['openssh', 'OpenSSH', 'terminal', 'ssh'], ['samba', 'Samba', 'server', 'smb'], ['macos', 'macOS', 'apple', 'apple mac'], ['android', 'Android', 'android', '']
  ] },
  bahasa: { name: 'Bahasa', icon: 'code', tip: ['Pakai versi yang masih didukung', 'Versi yang habis masa dukungannya tidak lagi menerima patch keamanan.'], items: [
    ['php', 'PHP', 'php', '', 1], ['python', 'Python', 'python', '', 1], ['node.js', 'Node.js', 'nodedotjs', 'nodejs javascript js', 1], ['golang', 'Go', 'go', 'go'],
    ['openjdk', 'Java', 'openjdk', 'java jdk'], ['ruby', 'Ruby', 'ruby', ''], ['rust', 'Rust', 'rust', ''], ['.net', '.NET', 'dotnet', 'dotnet csharp c#'], ['perl', 'Perl', 'perl', '']
  ] },
  framework: { name: 'Framework', icon: 'blocks', tip: ['Periksa paket sebelum rilis', 'Jalankan composer audit, npm audit, atau pip-audit sesuai bahasa yang dipakai.'], items: [
    ['laravel', 'Laravel', 'laravel', 'php', 1], ['vue', 'Vue', 'vuedotjs', 'vuejs javascript', 1], ['next.js', 'Next.js', 'nextdotjs', 'nextjs react javascript', 1], ['codeigniter', 'CodeIgniter', 'codeigniter', 'ci php', 1],
    ['django', 'Django', 'django', 'python'], ['angular', 'Angular', 'angular', 'javascript'], ['nuxt', 'Nuxt', 'nuxt', 'vue javascript'], ['svelte', 'Svelte', 'svelte', 'javascript'],
    ['flask', 'Flask', 'flask', 'python'], ['fastapi', 'FastAPI', 'fastapi', 'python'], ['spring framework', 'Spring', 'spring', 'java boot'], ['symfony', 'Symfony', 'symfony', 'php'],
    ['yii', 'Yii', 'blocks', 'php'], ['express.js', 'Express', 'express', 'nodejs javascript'], ['ruby on rails', 'Rails', 'rubyonrails', 'ruby'], ['livewire', 'Livewire', 'livewire', 'laravel php'], ['electron', 'Electron', 'electron', 'desktop']
  ] },
  web: { name: 'Web dan CMS', icon: 'globe', tip: ['Hapus plugin dan modul yang tidak dipakai', 'Plugin yang dinonaktifkan pun kadang masih bisa menjadi pintu masuk.'], items: [
    ['wordpress', 'WordPress', 'wordpress', 'wp cms', 1], ['nginx', 'nginx', 'nginx', 'web server', 1], ['apache http server', 'Apache', 'apache', 'httpd web server', 1], ['moodle', 'Moodle', 'moodle', 'lms sekolah', 1],
    ['apache tomcat', 'Tomcat', 'apachetomcat', 'java'], ['joomla', 'Joomla', 'joomla', 'cms'], ['drupal', 'Drupal', 'drupal', 'cms'], ['woocommerce', 'WooCommerce', 'woocommerce', 'toko wordpress'],
    ['elementor', 'Elementor', 'elementor', 'wordpress'], ['magento', 'Magento', 'globe', 'adobe commerce toko'], ['prestashop', 'PrestaShop', 'prestashop', 'toko'], ['opencart', 'OpenCart', 'globe', 'toko'],
    ['cpanel', 'cPanel', 'cpanel', 'hosting'], ['plesk', 'Plesk', 'plesk', 'hosting'], ['litespeed', 'LiteSpeed', 'globe', 'web server'], ['caddy', 'Caddy', 'caddy', 'web server'], ['haproxy', 'HAProxy', 'globe', 'load balancer'], ['traefik', 'Traefik', 'traefikproxy', 'proxy']
  ] },
  database: { name: 'Database', icon: 'database', tip: ['Jangan buka port database ke internet', 'Cukup izinkan koneksi dari server aplikasinya.'], items: [
    ['mysql', 'MySQL', 'mysql', '', 1], ['postgresql', 'PostgreSQL', 'postgresql', 'postgres', 1], ['mariadb', 'MariaDB', 'mariadb', ''], ['mongodb', 'MongoDB', 'mongodb', 'mongo nosql', 1], ['redis', 'Redis', 'redis', 'cache', 1],
    ['microsoft sql server', 'SQL Server', 'database', 'mssql'], ['oracle database', 'Oracle Database', 'database', ''], ['sqlite', 'SQLite', 'sqlite', ''], ['elasticsearch', 'Elasticsearch', 'elasticsearch', 'elk'], ['phpmyadmin', 'phpMyAdmin', 'phpmyadmin', 'mysql']
  ] },
  aplikasi: { name: 'Aplikasi kantor', icon: 'monitor', tip: ['Perbarui aplikasi di komputer pengguna', 'Browser, pembaca PDF, dan aplikasi remote paling sering jadi sasaran.'], items: [
    ['zimbra', 'Zimbra', 'mail', 'email'], ['odoo', 'Odoo', 'odoo', 'erp', 1], ['sap', 'SAP', 'sap', 'erp'], ['google chrome', 'Chrome', 'googlechrome', 'browser'], ['firefox', 'Firefox', 'firefoxbrowser', 'browser mozilla'],
    ['adobe acrobat', 'Adobe Acrobat', 'monitor', 'pdf reader'], ['microsoft office', 'Microsoft Office', 'monitor', 'word excel outlook'], ['zoom', 'Zoom', 'zoom', 'meeting'], ['teamviewer', 'TeamViewer', 'teamviewer', 'remote'], ['anydesk', 'AnyDesk', 'anydesk', 'remote'],
    ['nextcloud', 'Nextcloud', 'nextcloud', 'file'], ['7-zip', '7-Zip', '7zip', '7zip'], ['winrar', 'WinRAR', 'monitor', 'rar'], ['libreoffice', 'LibreOffice', 'libreoffice', ''], ['whatsapp', 'WhatsApp', 'whatsapp', 'wa'], ['jira', 'Jira', 'jira', 'atlassian']
  ] },
  devops: { name: 'DevOps', icon: 'container', tip: ['Bangun ulang image secara berkala', 'Image lama membawa celah lama, walau aplikasinya tidak berubah.'], items: [
    ['docker', 'Docker', 'docker', 'container', 1], ['kubernetes', 'Kubernetes', 'kubernetes', 'k8s container', 1], ['openssl', 'OpenSSL', 'openssl', 'tls ssl'], ['jenkins', 'Jenkins', 'jenkins', 'ci'], ['gitlab', 'GitLab', 'gitlab', 'git'],
    ['gitea', 'Gitea', 'gitea', 'git'], ['grafana', 'Grafana', 'grafana', 'monitoring'], ['zabbix', 'Zabbix', 'gauge', 'monitoring'], ['prometheus', 'Prometheus', 'prometheus', 'monitoring'], ['ansible', 'Ansible', 'ansible', ''],
    ['terraform', 'Terraform', 'terraform', ''], ['portainer', 'Portainer', 'portainer', 'docker'], ['rabbitmq', 'RabbitMQ', 'rabbitmq', ''], ['apache kafka', 'Kafka', 'apachekafka', ''], ['keycloak', 'Keycloak', 'keycloak', 'login sso'],
    ['minio', 'MinIO', 'minio', 's3'], ['n8n', 'n8n', 'n8n', 'otomasi'], ['ollama', 'Ollama', 'ollama', 'ai llm']
  ] }
}

export const CATALOG = Object.entries(CATEGORIES).flatMap(([category, c]) =>
  c.items.map(([term, label, icon, alias, popular]) => ({ term, label, icon, category, popular: Boolean(popular), find: `${label} ${term} ${alias}`.toLowerCase() })))

const byTerm = new Map(CATALOG.map((t) => [t.term, t]))
export const tech = (term) => byTerm.get(term) ?? { term, label: term, icon: 'layers', category: null }

export function searchCatalog(query) {
  const q = query.trim().toLowerCase()
  const rank = (t) => t.label.toLowerCase().startsWith(q) || t.term.startsWith(q) ? 0 : t.find.split(' ').some((w) => w.startsWith(q)) ? 1 : t.find.includes(q) ? 2 : 3
  return CATALOG.map((t) => [rank(t), t]).filter(([r]) => r < 3).sort((a, b) => a[0] - b[0]).map(([, t]) => t)
}
