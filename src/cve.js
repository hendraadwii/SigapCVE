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

// "1.0 sampai 1.5, 2.0 sampai 2.3, 3.1, dan 3.2" menjadi tiga baris: tiap rentang sendiri, versi satuan digabung.
export function rentang(versi) {
  if (/antara lain/.test(versi)) return [versi] // daftar yang sudah diringkas
  const bagian = versi.split(/, dan |, | dan /)
  const satuan = bagian.filter((b) => !/\s/.test(b))
  return [...bagian.filter((b) => /\s/.test(b)), satuan.join(', ')].filter(Boolean)
}

// Untuk laporan cetak: skor tertinggi dulu. Yang belum punya angka memakai batas bawah tingkatnya.
const angka = (c) => c.score ?? { Kritis: 9, Tinggi: 7, Sedang: 4, Rendah: 0.1 }[c.severity] ?? 0
export const skorTertinggi = (a, b) => angka(b) - angka(a) || Boolean(b.attack) - Boolean(a.attack) || (b.epss ?? 0) - (a.epss ?? 0)

export const grade = (c) => `${c.severity}${c.score === null ? '' : ` ${c.score.toFixed(1).replace('.', ',')}`}`
