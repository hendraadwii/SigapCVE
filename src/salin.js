// Menyalin teks. Clipboard API tidak tersedia di alamat http biasa, jadi ada cara cadangan.
export async function salin(teks) {
  try {
    await navigator.clipboard.writeText(teks)
    return true
  } catch {
    const kotak = Object.assign(document.createElement('textarea'), { value: teks, readOnly: true })
    kotak.style = 'position:fixed;opacity:0'
    document.body.append(kotak)
    kotak.select()
    const berhasil = document.execCommand('copy')
    kotak.remove()
    return berhasil
  }
}
