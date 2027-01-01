// Menyalin teks. Clipboard API tidak tersedia di alamat http biasa, jadi ada cara cadangan.
// isi: kotak teks yang sudah ada di halaman. Wajib di dalam <dialog>, karena kotak di luarnya tidak bisa dipilih.
export async function salin(teks, isi) {
  try {
    await navigator.clipboard.writeText(teks)
    return true
  } catch {
    if (isi) {
      isi.focus()
      isi.select()
      return document.execCommand('copy')
    }
    const kotak = Object.assign(document.createElement('textarea'), { value: teks, readOnly: true })
    kotak.style = 'position:fixed;opacity:0'
    document.body.append(kotak)
    kotak.select()
    const berhasil = document.execCommand('copy')
    kotak.remove()
    return berhasil
  }
}
