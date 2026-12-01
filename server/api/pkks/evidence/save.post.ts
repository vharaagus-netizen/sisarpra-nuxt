import { prisma } from '~/server/utils/prisma'
import { requirePkksEvidenceContributor } from '~/server/utils/auth'
import { normalizeSafeUrl } from '~/server/utils/gdrive'
import { findSectionAndIndicator, resolveSectionsForPeriod } from '~/server/utils/pkks-service'

const VALID_EVIDENCE_TYPES = ['gdrive_file', 'external_link', 'sisarpra_ref'] as const

export default defineEventHandler(async (event) => {
  const user = await requirePkksEvidenceContributor(event)
  const body = await readBody(event)

  const {
    id,
    period_id,
    section_code,
    indicator_code,
    judul_bukti,
    tipe_bukti = 'external_link',
    url,
    file_mime,
    sarpra_module,
    catatan
  } = body || {}

  if (!period_id || !section_code || !indicator_code || !judul_bukti) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Periode, kode butir, dan judul bukti dukung wajib diisi.'
    })
  }

  if (!VALID_EVIDENCE_TYPES.includes(tipe_bukti)) {
    throw createError({ statusCode: 422, statusMessage: 'Tipe bukti dukung tidak valid.' })
  }

  const safeUrl = normalizeSafeUrl(url)
  if (!safeUrl) {
    throw createError({
      statusCode: 422,
      statusMessage: 'URL atau file bukti dukung Google Drive wajib disertakan.'
    })
  }

  const periodId = BigInt(period_id)
  const period = await prisma.pkksPeriod.findUnique({ where: { id: periodId } })
  if (!period) {
    throw createError({ statusCode: 404, statusMessage: 'Periode PKKS tidak ditemukan.' })
  }

  const sections = resolveSectionsForPeriod(period)
  findSectionAndIndicator(sections, String(section_code), String(indicator_code))

  const cleanTitle = String(judul_bukti).trim().slice(0, 255)
  const cleanNote = catatan ? String(catatan).trim() : null
  const cleanMime = file_mime ? String(file_mime).trim().slice(0, 100) : null
  const cleanModule = sarpra_module ? String(sarpra_module).trim().slice(0, 50) : null

  if (id) {
    const existing = await prisma.pkksEvidence.findUnique({ where: { id: BigInt(id) } })
    if (!existing) {
      throw createError({ statusCode: 404, statusMessage: 'Bukti dukung tidak ditemukan.' })
    }

    // Ownership guard: Guru hanya boleh mengedit bukti yang diunggahnya sendiri
    if (user.role === 'guru' && Number(existing.uploaded_by) !== user.id) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Akses ditolak: Anda hanya dapat mengubah bukti dukung yang Anda unggah sendiri.'
      })
    }

    const updated = await prisma.pkksEvidence.update({
      where: { id: BigInt(id) },
      data: {
        judul_bukti: cleanTitle,
        tipe_bukti,
        url: safeUrl,
        file_mime: cleanMime,
        sarpra_module: cleanModule,
        catatan: cleanNote
      },
      include: {
        uploader: { select: { id: true, name: true, role: true } }
      }
    })

    return {
      success: true,
      message: 'Bukti dukung berhasil diperbarui.',
      evidence: updated
    }
  }

  const created = await prisma.pkksEvidence.create({
    data: {
      period_id: periodId,
      section_code: String(section_code),
      indicator_code: String(indicator_code),
      judul_bukti: cleanTitle,
      tipe_bukti,
      url: safeUrl,
      file_mime: cleanMime,
      sarpra_module: cleanModule,
      catatan: cleanNote,
      uploaded_by: BigInt(user.id)
    },
    include: {
      uploader: { select: { id: true, name: true, role: true } }
    }
  })

  // Otomatis naikkan status dari belum_ada -> proses ketika bukti pertama diunggah
  await prisma.pkksAssessment.upsert({
    where: {
      period_id_section_code_indicator_code: {
        period_id: periodId,
        section_code: String(section_code),
        indicator_code: String(indicator_code)
      }
    },
    update: {},
    create: {
      period_id: periodId,
      section_code: String(section_code),
      indicator_code: String(indicator_code),
      status_kesiapan: 'proses',
      readiness_by: BigInt(user.id)
    }
  })

  await prisma.pkksAssessment.updateMany({
    where: {
      period_id: periodId,
      section_code: String(section_code),
      indicator_code: String(indicator_code),
      status_kesiapan: 'belum_ada'
    },
    data: {
      status_kesiapan: 'proses'
    }
  })

  return {
    success: true,
    message: 'Bukti dukung berhasil ditambahkan ke instrumen PKKS.',
    evidence: created
  }
})
