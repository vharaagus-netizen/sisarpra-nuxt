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
  await requireStaff(event)
  const body = await readBody(event)

  const {
    id,
    nomor_surat,
    judul_acara,
    tahun_anggaran = 2026,
    tanggal_serah_terima,
    pihak_pertama_nama,
    pihak_pertama_jabatan = 'Tim Pengadaan Buku Ajar BOS',
    pihak_kedua_nama,
    pihak_kedua_jabatan = 'Koordinator Sarpra SMA Nusaputera',
    mengetahui_nama,
    mengetahui_jabatan = 'Kepala SMA Nusaputera',
    catatan,
    file_bast_signed,
    items = [],
    auto_sync_inventory = true
  } = body || {}

  if (!id || !/^\d+$/.test(String(id))) {
    throw createError({ statusCode: 422, statusMessage: 'ID Berita Acara tidak valid.' })
  }

  const handoverId = BigInt(id)
  const cleanNomorSurat = String(nomor_surat || '').trim()
  if (!cleanNomorSurat) {
    throw createError({ statusCode: 422, statusMessage: 'Nomor surat Berita Acara wajib diisi.' })
  }

  if (!tanggal_serah_terima) {
    throw createError({ statusCode: 422, statusMessage: 'Tanggal serah terima wajib diisi.' })
  }

  if (!pihak_pertama_nama || !pihak_kedua_nama || !mengetahui_nama) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Nama Pihak Pertama, Pihak Kedua, dan Kepala Sekolah wajib diisi.'
    })
  }

  const year = Number(tahun_anggaran) || 2026
  const normalizedItems = normalizeHandoverItems(items, year)
  if (normalizedItems.length === 0) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Minimal harus ada 1 item buku dengan judul terisi.'
    })
  }

  const existing = await prisma.bookHandover.findUnique({
    where: { id: handoverId },
    include: { items: true }
  })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Dokumen Berita Acara tidak ditemukan.' })
  }

  const duplicateNomor = await prisma.bookHandover.findFirst({
    where: {
      nomor_surat: cleanNomorSurat,
      NOT: { id: handoverId }
    }
  })
  if (duplicateNomor) {
    throw createError({
      statusCode: 422,
      statusMessage: `Nomor surat "${cleanNomorSurat}" sudah digunakan pada dokumen BAST lain.`
    })
  }

  const cleanFileUrl = normalizeSafeUrl(file_bast_signed)
  const cleanJudulAcara =
    String(judul_acara || '').trim() || `SERAH TERIMA BUKU AJAR BOS TAHUN ANGGARAN ${year}`

  const updated = await prisma.$transaction(
    async (tx) => {
      const oldItemsById = new Map(existing.items.map((it) => [Number(it.id), it]))
      const stockDeltas = new Map<string, number>()

      if (auto_sync_inventory) {
        for (const oldItem of existing.items) {
          if (oldItem.book_id) {
            addBookDelta(stockDeltas, oldItem.book_id, -oldItem.jumlah)
          }
        }
      }

      const resolvedRows: Array<{
        book_id: bigint | null
        judul_buku: string
        kelas: string
        penerbit: string
        tahun: number
        jumlah: number
      }> = []

      for (const itm of normalizedItems) {
        const matchedOld = itm.id ? oldItemsById.get(Number(itm.id)) : undefined
        const sameCatalogIdentity =
          matchedOld &&
          matchedOld.book_id &&
          matchedOld.judul_buku === itm.judul_buku &&
          matchedOld.kelas === itm.kelas &&
          matchedOld.penerbit === itm.penerbit

        let targetBookId: bigint | null = matchedOld?.book_id ?? null

        if (auto_sync_inventory) {
          if (sameCatalogIdentity && matchedOld?.book_id) {
            targetBookId = matchedOld.book_id
            addBookDelta(stockDeltas, matchedOld.book_id, itm.jumlah)
          } else {
            const { bookId, created } = await createOrFindBookId(
              tx,
              itm,
              year,
              cleanNomorSurat,
              itm.jumlah
            )
            targetBookId = bookId
            if (!created) {
              addBookDelta(stockDeltas, bookId, itm.jumlah)
            }
          }
        } else if (!sameCatalogIdentity) {
          // Saat tidak sinkron stok, pertahankan book_id hanya jika identitas buku tidak berubah
          targetBookId = null
        }

        resolvedRows.push({
          book_id: targetBookId,
          judul_buku: itm.judul_buku,
          kelas: itm.kelas,
          penerbit: itm.penerbit,
          tahun: itm.tahun,
          jumlah: itm.jumlah
        })
      }

      if (auto_sync_inventory) {
        await applyBookStockDeltas(tx, stockDeltas)
      }

      await tx.bookHandover.update({
        where: { id: handoverId },
        data: {
          nomor_surat: cleanNomorSurat,
          judul_acara: cleanJudulAcara,
          tahun_anggaran: year,
          tanggal_serah_terima: toUtcDate(tanggal_serah_terima),
          pihak_pertama_nama: String(pihak_pertama_nama).trim(),
          pihak_pertama_jabatan: String(pihak_pertama_jabatan).trim(),
          pihak_kedua_nama: String(pihak_kedua_nama).trim(),
          pihak_kedua_jabatan: String(pihak_kedua_jabatan).trim(),
          mengetahui_nama: String(mengetahui_nama).trim(),
          mengetahui_jabatan: String(mengetahui_jabatan).trim(),
          catatan: catatan ? String(catatan).trim() : null,
          file_bast_signed: cleanFileUrl
        }
      })

      await tx.bookHandoverItem.deleteMany({
        where: { handover_id: handoverId }
      })

      await tx.bookHandoverItem.createMany({
        data: resolvedRows.map((row) => ({
          handover_id: handoverId,
          ...row
        }))
      })

      return tx.bookHandover.findUnique({
        where: { id: handoverId },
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

  return {
    success: true,
    message: `Berita Acara ${cleanNomorSurat} berhasil diperbarui${auto_sync_inventory ? ' dan stok buku telah disinkronkan' : ''}.`,
    handover: updated
  }
})
