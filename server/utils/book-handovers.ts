import type { Prisma, PrismaClient } from '@prisma/client'

type PrismaTx = Prisma.TransactionClient | PrismaClient

export interface NormalizedHandoverItem {
  id?: number | string | null
  book_id?: number | string | null
  judul_buku: string
  kelas: string
  penerbit: string
  tahun: number
  jumlah: number
}

export function normalizeHandoverItems(rawItems: any[], defaultYear: number): NormalizedHandoverItem[] {
  if (!Array.isArray(rawItems)) return []

  return rawItems
    .map((itm) => ({
      id: itm?.id ?? null,
      book_id: itm?.book_id ?? null,
      judul_buku: String(itm?.judul_buku || '').trim(),
      kelas: String(itm?.kelas || 'X').trim().toUpperCase(),
      penerbit: String(itm?.penerbit || 'Erlangga').trim() || 'Erlangga',
      tahun: Number(itm?.tahun) || defaultYear,
      jumlah: Math.max(1, Number(itm?.jumlah) || 1)
    }))
    .filter((itm) => itm.judul_buku.length > 0)
}

export async function createOrFindBookId(
  tx: PrismaTx,
  item: NormalizedHandoverItem,
  year: number,
  nomorSurat: string,
  initialStock: number
): Promise<{ bookId: bigint; created: boolean }> {
  const existingBook = await tx.book.findFirst({
    where: {
      judul: item.judul_buku,
      kelas: item.kelas,
      penerbit: item.penerbit
    }
  })

  if (existingBook) {
    return { bookId: existingBook.id, created: false }
  }

  const abbr = item.judul_buku.replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase() || 'BK'
  const totalCount = await tx.book.count()
  let kodeBuku = `BK-${abbr}-${item.kelas}-${year}-${String(totalCount + 1).padStart(3, '0')}`

  const kodeExists = await tx.book.findUnique({ where: { kode_buku: kodeBuku } })
  if (kodeExists) {
    kodeBuku = `${kodeBuku}-${Math.floor(Math.random() * 899 + 100)}`
  }

  const newBook = await tx.book.create({
    data: {
      kode_buku: kodeBuku,
      judul: item.judul_buku,
      kelas: item.kelas,
      kurikulum: 'Kurikulum Merdeka',
      penerbit: item.penerbit,
      tahun_terbit: item.tahun,
      tahun_anggaran: year,
      sumber_dana: 'BOS',
      total_stok: initialStock,
      stok_tersedia: initialStock,
      stok_dipinjam: 0,
      lokasi_rak: 'Perpustakaan SMA',
      kondisi: 'baik',
      keterangan: `Inventarisasi dari ${nomorSurat}`
    }
  })

  return { bookId: newBook.id, created: true }
}

export function addBookDelta(deltas: Map<string, number>, bookId: bigint, amount: number) {
  const key = String(bookId)
  deltas.set(key, (deltas.get(key) || 0) + amount)
}

export async function applyBookStockDeltas(tx: PrismaTx, deltas: Map<string, number>) {
  for (const [bookIdStr, delta] of deltas.entries()) {
    if (!delta) continue
    const book = await tx.book.findUnique({ where: { id: BigInt(bookIdStr) } })
    if (!book) continue

    const nextTotal = Math.max(book.stok_dipinjam, book.total_stok + delta)
    const nextTersedia = Math.max(
      0,
      Math.min(nextTotal - book.stok_dipinjam, book.stok_tersedia + delta)
    )

    await tx.book.update({
      where: { id: book.id },
      data: {
        total_stok: nextTotal,
        stok_tersedia: nextTersedia
      }
    })
  }
}
