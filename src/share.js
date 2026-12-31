// Menyusun pesan WhatsApp: kesimpulan, tiga celah paling mendesak, lalu tautan hasilnya.
import { urgency } from './prompt.js'

// Alamat komputer sendiri tidak bisa dibuka orang lain, jadi tidak ikut dikirim.
const lokal = (host) => /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1)/.test(host)

export function buildShare({ label, versi = '', verdict, items, url }) {
  const top = [...items].sort(urgency).slice(0, 3).map((c) =>
    `- ${c.judul} (${c.severity}${c.score === null ? '' : ` ${c.score.toFixed(1).replace('.', ',')}`}${c.attack ? ', sudah dipakai menyerang' : ''}) ${c.id}`)
  const link = url && !lokal(new URL(url).hostname) ? `Selengkapnya: ${url}` : ''
  return [`*${[label, versi].filter(Boolean).join(' ')}*: ${verdict}`, top.join('\n'), link].filter(Boolean).join('\n\n')
}
export const whatsapp = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`
