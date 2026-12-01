import { prisma } from '~/server/utils/prisma'
import { requirePkksManager } from '~/server/utils/auth'
import { toUtcDate } from '~/server/utils/date'
import { PRAKTIK_KINERJA_OPTIONS } from '~/server/utils/pkks-template'

export default defineEventHandler(async (event) => {
  const user = await requirePkksManager(event)
  const body = await readBody(event)
  const action = String(body?.action || 'update')

  if (action === 'create_year') {
    const tahun = Number(body?.tahun)
    if (!Number.isInteger(tahun) || tahun < 2020 || tahun > 2099) {
      throw createError({ statusCode: 422, statusMessage: 'Tahun periode harus berupa angka valid (2020–2099).' })
    }

    const existing = await prisma.pkksPeriod.findUnique({ where: { tahun } })
    if (existing) {
      throw createError({ statusCode: 422, statusMessage: `Periode PKKS tahun ${tahun} sudah ada.` })
    }

    await prisma.pkksPeriod.updateMany({
      data: { status_periode: 'arsip' }
    })

    const created = await prisma.pkksPeriod.create({
      data: {
        tahun,
        judul: String(body?.judul || 'PENILAIAN KINERJA KEPALA SEKOLAH (PKKS)').trim(),
        tanggal_mulai: toUtcDate(`${tahun}-01-01`),
        tanggal_selesai: toUtcDate(`${tahun}-12-31`),
        status_periode: 'aktif',
        ks_nama: String(body?.ks_nama || 'Nining Tri Palupi, S.Pd., M.Pd.').trim(),
        sekolah_nama: String(body?.sekolah_nama || 'SMA Nusaputera Semarang').trim(),
        sekolah_identitas_json: {
          alamat: 'Jl. Ki Mangunsarkoro No. 59',
          kabupaten: 'Kota Semarang',
          provinsi: 'Jawa Tengah'
        },
        penilai1_nama: String(body?.penilai1_nama || 'LARASATI HURI SAPUTRI, S.Pd, M.Pd.').trim(),
        penilai1_nip: String(body?.penilai1_nip || '19710803 200604 2 005').trim(),
        penilai1_jabatan: String(body?.penilai1_jabatan || 'Pengawas Ahli Madia').trim(),
        penilai1_unit_kerja: String(body?.penilai1_unit_kerja || 'Cabdisdik Wilayah II').trim(),
        praktik_pilihan_kode: 7,
        created_by: BigInt(user.id)
      }
    })

    return { success: true, message: `Periode PKKS Tahun ${tahun} berhasil dibuat dan diaktifkan.`, period: created }
  }

  if (action === 'activate') {
    const periodId = body?.period_id ? BigInt(body.period_id) : null
    if (!periodId) {
      throw createError({ statusCode: 422, statusMessage: 'period_id wajib disertakan.' })
    }
    const target = await prisma.pkksPeriod.findUnique({ where: { id: periodId } })
    if (!target) {
      throw createError({ statusCode: 404, statusMessage: 'Periode PKKS tidak ditemukan.' })
    }

    await prisma.$transaction([
      prisma.pkksPeriod.updateMany({ data: { status_periode: 'arsip' } }),
      prisma.pkksPeriod.update({ where: { id: periodId }, data: { status_periode: 'aktif' } })
    ])

    return { success: true, message: `Periode PKKS Tahun ${target.tahun} kini aktif.` }
  }

  // Update metadata / identitas / pilihan Praktik Kinerja / visitasi
  const periodId = body?.period_id ? BigInt(body.period_id) : null
  if (!periodId) {
    throw createError({ statusCode: 422, statusMessage: 'ID periode wajib disertakan.' })
  }

  const existing = await prisma.pkksPeriod.findUnique({ where: { id: periodId } })
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Periode PKKS tidak ditemukan.' })
  }

  const updateData: any = {}

  if (body.judul !== undefined) updateData.judul = String(body.judul).trim() || existing.judul
  if (body.tanggal_mulai) updateData.tanggal_mulai = toUtcDate(body.tanggal_mulai)
  if (body.tanggal_selesai) updateData.tanggal_selesai = toUtcDate(body.tanggal_selesai)
  if (body.ks_nama !== undefined) updateData.ks_nama = String(body.ks_nama).trim()
  if (body.ks_nip !== undefined) updateData.ks_nip = body.ks_nip ? String(body.ks_nip).trim() : null
  if (body.ks_identitas_json !== undefined) updateData.ks_identitas_json = body.ks_identitas_json
  if (body.sekolah_nama !== undefined) updateData.sekolah_nama = String(body.sekolah_nama).trim()
  if (body.sekolah_identitas_json !== undefined) updateData.sekolah_identitas_json = body.sekolah_identitas_json
  if (body.penilai1_nama !== undefined) updateData.penilai1_nama = String(body.penilai1_nama).trim()
  if (body.penilai1_nip !== undefined) updateData.penilai1_nip = body.penilai1_nip ? String(body.penilai1_nip).trim() : null
  if (body.penilai1_jabatan !== undefined) updateData.penilai1_jabatan = body.penilai1_jabatan ? String(body.penilai1_jabatan).trim() : null
  if (body.penilai1_unit_kerja !== undefined) updateData.penilai1_unit_kerja = body.penilai1_unit_kerja ? String(body.penilai1_unit_kerja).trim() : null
  if (body.penilai1_tanggal !== undefined) updateData.penilai1_tanggal = body.penilai1_tanggal ? toUtcDate(body.penilai1_tanggal) : null
  if (body.penilai2_json !== undefined) updateData.penilai2_json = body.penilai2_json
  if (body.visitasi_json !== undefined) updateData.visitasi_json = body.visitasi_json

  if (body.praktik_pilihan_kode !== undefined) {
    const kode = Number(body.praktik_pilihan_kode)
    const valid = PRAKTIK_KINERJA_OPTIONS.some((opt) => opt.kode === kode)
    if (!valid) {
      throw createError({ statusCode: 422, statusMessage: 'Pilihan indikator Praktik Kinerja harus antara 1 sampai 8.' })
    }
    updateData.praktik_pilihan_kode = kode
    if (body.praktik_custom_items_json === undefined && kode !== existing.praktik_pilihan_kode) {
      // Reset custom sub-indikator saat ganti pilihan utama agar template default pilihan baru aktif
      updateData.praktik_custom_items_json = null
    }
  }

  if (body.praktik_custom_items_json !== undefined) {
    updateData.praktik_custom_items_json = body.praktik_custom_items_json
  }

  const updated = await prisma.pkksPeriod.update({
    where: { id: periodId },
    data: updateData
  })

  return {
    success: true,
    message: 'Identitas & pengaturan periode PKKS berhasil disimpan.',
    period: updated
  }
})
