import { prisma } from '~/server/utils/prisma'
import { requireStaff } from '~/server/utils/auth'
import { normalizeSafeUrl } from '~/server/utils/gdrive'
import { toUtcDate } from '~/server/utils/date'
import {
  addBookDelta,
  applyBookStockDeltas,
  createOrFindBookId,
  normalizeHandoverItems
} from '~/server/utils/book-handovers'

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event)
  const body = await readBody(event)

  const {
    judul_acara = 'SERAH TERIMA BUKU AJAR BOS TAHUN ANGGARAN 2026',
    tahun_anggaran = 2026,
    tanggal_serah_terima,
    pihak_pertama_nama = 'Gloria Putri Ixora, S.Pd.',
    pihak_pertama_jabatan = 'Tim Pengadaan Buku Ajar BOS',
    pihak_kedua_nama = 'Emanuel Suryajaya, S.Kom.',
    pihak_kedua_jabatan = 'Koordinator Sarpra SMA Nusaputera',
    mengetahui_nama = 'Nining Tri Palupi, S.Pd., M.Pd.',
    mengetahui_jabatan = 'Kepala SMA Nusaputera',
    catatan,
    file_bast_signed,
    items = [],
    auto_sync_inventory = true
  } = body || {}

  if (!tanggal_serah_terima) {
    throw createError({ statusCode: 422, statusMessage: 'Tanggal serah terima wajib diisi.' })
  }

  const year = Number(tahun_anggaran) || 2026
  const normalizedItems = normalizeHandoverItems(items, year)
  if (normalizedItems.length === 0) {
    throw createError({ statusCode: 422, statusMessage: 'Minimal harus ada 1 item buku yang diserahterimakan.' })
  }

  // Generate nomor surat berurutan: BAST/BUKU-BOS/2026/0001 (cegah duplikat jika ada yang dihapus)
  let seq = (await prisma.bookHandover.count({ where: { tahun_anggaran: year } })) + 1
  let nomor_surat = `BAST/BUKU-BOS/${year}/${String(seq).padStart(4, '0')}`
  while (await prisma.bookHandover.findUnique({ where: { nomor_surat } })) {
    seq += 1
    nomor_surat = `BAST/BUKU-BOS/${year}/${String(seq).padStart(4, '0')}`
  }

  const result = await prisma.$transaction(
    async (tx) => {
      const handover = await tx.bookHandover.create({
        data: {
          nomor_surat,
          judul_acara: String(judul_acara).trim(),
          tahun_anggaran: year,
          tanggal_serah_terima: toUtcDate(tanggal_serah_terima),
          pihak_pertama_nama: String(pihak_pertama_nama).trim(),
          pihak_pertama_jabatan: String(pihak_pertama_jabatan).trim(),
          pihak_kedua_nama: String(pihak_kedua_nama).trim(),
          pihak_kedua_jabatan: String(pihak_kedua_jabatan).trim(),
          mengetahui_nama: String(mengetahui_nama).trim(),
          mengetahui_jabatan: String(mengetahui_jabatan).trim(),
          catatan: catatan ? String(catatan).trim() : null,
          file_bast_signed: normalizeSafeUrl(file_bast_signed),
          created_by: BigInt(staff.id)
        }
      })

      const stockDeltas = new Map<string, number>()

      for (const itm of normalizedItems) {
        let targetBookId: bigint | null = null

        if (auto_sync_inventory) {
          const { bookId, created } = await createOrFindBookId(tx, itm, year, nomor_surat, itm.jumlah)
          targetBookId = bookId
          if (!created) {
            addBookDelta(stockDeltas, bookId, itm.jumlah)
          }
        }

        await tx.bookHandoverItem.create({
          data: {
            handover_id: handover.id,
            book_id: targetBookId,
            judul_buku: itm.judul_buku,
            kelas: itm.kelas,
            penerbit: itm.penerbit,
            tahun: itm.tahun,
            jumlah: itm.jumlah
          }
        })
      }

      if (auto_sync_inventory) {
        await applyBookStockDeltas(tx, stockDeltas)
      }

      return tx.bookHandover.findUnique({
        where: { id: handover.id },
        include: {
          creator: { select: { id: true, name: true, role: true } },
          items: {
            include: {
              book: { select: { id: true, kode_buku: true, total_stok: true, stok_tersedia: true } }
            }
          }
        }
      })
    },
    { timeout: 20000 }
  )

  const totalEksemplar = normalizedItems.reduce((sum, itm) => sum + itm.jumlah, 0)

  return {
    success: true,
    message: `Berita Acara nomor ${nomor_surat} berhasil dibuat! ${totalEksemplar} eksemplar buku otomatis tercatat ke Inventarisasi SMA Nusaputera.`,
    handover: result
  }
})
