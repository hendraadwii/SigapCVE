const DAY = 86_400_000

// NVD mengirim waktu UTC tanpa penanda zona.
export const time = (iso) => Date.parse(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`)

export const shortDate = (ms) =>
  new Date(ms).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: Date.now() - ms > 300 * DAY ? 'numeric' : undefined
  })

// "Hari ini", "Kemarin", "3 hari lalu", lalu tanggal biasa.
export function ago(ms, now = Date.now()) {
  const midnight = (t) => new Date(t).setHours(0, 0, 0, 0)
  const days = Math.round((midnight(now) - midnight(ms)) / DAY)
  if (days <= 0) return 'Hari ini'
  if (days === 1) return 'Kemarin'
  return days < 7 ? `${days} hari lalu` : shortDate(ms)
}

// Saran pembaruan satu kalimat untuk produk pertama yang terdampak.
export function fix(c) {
  const { versi, perbaikan: versions = [] } = c.produk?.[0] ?? {}
  if (!versions.length) return `${versi ? `Terdampak: ${versi}. ` : ''}Pasang versi yang lebih baru.`
  if (versions.length === 1) return `Perbarui ke versi ${versions[0]} atau lebih baru.`
  return `Perbarui ke versi ${versions.slice(0, 4).join(' atau ')}, sesuai seri yang Anda pakai.`
}

export const grade = (c) => `${c.severity}${c.score === null ? '' : ` ${c.score.toFixed(1).replace('.', ',')}`}`
