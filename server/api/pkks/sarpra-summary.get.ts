import { prisma } from '~/server/utils/prisma'
import { requirePkksViewer } from '~/server/utils/auth'

const RAPBS_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/18VysNnbHJQ6o-nKyYGsmra1AeJmgDnGT/edit?usp=sharing&ouid=103757464260684352007&rtpof=true&sd=true'

export default defineEventHandler(async (event) => {
  await requirePkksViewer(event)

  const [
    totalRooms,
    availableRooms,
    totalItems,
    itemsAgg,
    goodItemsCount,
    totalLabItems,
    labUsageCount,
    labMaintenanceCount,
    damagesTotal,
    damagesResolved,
    recentDamages,
    procurementsTotal,
    procurementsApproved,
    recentProcurements,
    booksTotal,
    booksAgg,
    handoversCount,
    recentHandovers,
    disposalsCount,
    disposalsCompleted,
    recentDisposals
  ] = await Promise.all([
    prisma.room.count(),
    prisma.room.count({ where: { status: 'tersedia' } }),
    prisma.item.count(),
    prisma.item.aggregate({ _sum: { total_stok: true, stok_tersedia: true } }),
    prisma.item.count({ where: { kondisi: 'baik' } }),
    prisma.labItem.count(),
    prisma.labUsageLog.count(),
    prisma.labMaintenanceLog.count(),
    prisma.damageReport.count(),
    prisma.damageReport.count({ where: { status: 'selesai' } }),
    prisma.damageReport.findMany({
      take: 10,
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        nomor_laporan: true,
        judul_kerusakan: true,
        kategori: true,
        status: true,
        tanggal_lapor: true,
        tanggal_selesai: true,
        foto_sebelum: true,
        foto_sesudah: true
      }
    }),
    prisma.procurementRequest.count(),
    prisma.procurementRequest.count({
      where: { status: { in: ['disetujui', 'dianggarkan', 'terealisasi'] } }
    }),
    prisma.procurementRequest.findMany({
      take: 10,
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        nomor_pengajuan: true,
        nama_barang: true,
        jenis_pengadaan: true,
        jumlah: true,
        satuan: true,
        estimasi_biaya: true,
        status: true,
        link_dokumentasi: true
      }
    }),
    prisma.book.count(),
    prisma.book.aggregate({ _sum: { total_stok: true } }),
    prisma.bookHandover.count(),
    prisma.bookHandover.findMany({
      take: 10,
      orderBy: { tanggal_serah_terima: 'desc' },
      select: {
        id: true,
        nomor_surat: true,
        judul_acara: true,
        tahun_anggaran: true,
        tanggal_serah_terima: true,
        file_bast_signed: true,
        _count: { select: { items: true } }
      }
    }),
    prisma.disposalRecord.count(),
    prisma.disposalRecord.count({ where: { status: 'selesai' } }),
    prisma.disposalRecord.findMany({
      take: 10,
      orderBy: { tanggal_pemusnahan: 'desc' },
      select: {
        id: true,
        nomor_surat: true,
        judul_acara: true,
        status: true,
        tanggal_pemusnahan: true,
        foto_sebelum: true,
        foto_pemusnahan: true,
        file_bast_signed: true,
        _count: { select: { items: true } }
      }
    })
  ])

  return {
    success: true,
    rapbsUrl: RAPBS_SHEET_URL,
    overview: {
      rooms: { total: totalRooms, available: availableRooms },
      items: {
        totalJenis: totalItems,
        totalUnit: itemsAgg._sum.total_stok || 0,
        tersediaUnit: itemsAgg._sum.stok_tersedia || 0,
        kondisiBaikJenis: goodItemsCount
      },
      lab: {
        totalAlatBahan: totalLabItems,
        usageLogs: labUsageCount,
        maintenanceLogs: labMaintenanceCount
      },
      damages: {
        total: damagesTotal,
        selesai: damagesResolved
      },
      procurements: {
        total: procurementsTotal,
        approvedOrDone: procurementsApproved
      },
      books: {
        totalJudul: booksTotal,
        totalEksemplar: booksAgg._sum.total_stok || 0,
        totalBast: handoversCount
      },
      disposals: {
        total: disposalsCount,
        selesai: disposalsCompleted
      }
    },
    samples: {
      damages: recentDamages,
      procurements: recentProcurements,
      bookHandovers: recentHandovers,
      disposals: recentDisposals
    }
  }
})
