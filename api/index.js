// Pintu masuk di Vercel. Semua alamat /api/... diarahkan ke sini oleh vercel.json.
import { bacaJson, jawab } from '../server/api.js'

async function layani(request, bacaIsi) {
  const cari = new URL(request.url).searchParams
  const { status, isi, simpan } = await jawab(cari.get('alamat'), cari, bacaIsi)
  // Vercel menyimpan hasilnya dan memperbaruinya di belakang layar, jadi pengunjung berikutnya langsung dapat.
  return Response.json(isi, { status, headers: { 'Cache-Control': simpan ? `public, max-age=0, s-maxage=${simpan}, stale-while-revalidate=86400` : 'no-store' } })
}

export const GET = (request) => layani(request)
export const POST = (request) => layani(request, async () => bacaJson(await request.text()))
