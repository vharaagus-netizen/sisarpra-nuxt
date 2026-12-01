import { prisma } from '~/server/utils/prisma'
import { requirePkksManager } from '~/server/utils/auth'
import { PKKS_RECOMMENDATION_ASPECTS } from '~/server/utils/pkks-template'
import { findSectionAndIndicator, resolveSectionsForPeriod } from '~/server/utils/pkks-service'

const VALID_READINESS = ['belum_ada', 'proses', 'siap'] as const

export default defineEventHandler(async (event) => {
  const user = await requirePkksManager(event)
  const body = await readBody(event)
  const periodId = body?.period_id ? BigInt(body.period_id) : null

  if (!periodId) {
    throw createError({ statusCode: 422, statusMessage: 'period_id wajib disertakan.' })
  }

  const period = await prisma.pkksPeriod.findUnique({ where: { id: periodId } })
  if (!period) {
    throw createError({ statusCode: 404, statusMessage: 'Periode PKKS tidak ditemukan.' })
  }

  // Mode 1: Simpan Rencana Tindak Lanjut (RTL) sekolah per aspek
  if (body?.aspect_code !== undefined) {
    const aspectCode = String(body.aspect_code)
    const validAspect = PKKS_RECOMMENDATION_ASPECTS.some((a) => a.code === aspectCode)
    if (!validAspect) {
      throw createError({ statusCode: 422, statusMessage: 'Kode aspek RTL tidak valid.' })
    }

    const rtlText = body.rtl_sekolah ? String(body.rtl_sekolah).trim() : null
    const updated = await prisma.pkksRecommendation.upsert({
      where: {
        period_id_aspect_code: {
          period_id: periodId,
          aspect_code: aspectCode
        }
      },
      update: {
        rtl_sekolah: rtlText,
        rtl_updated_by: BigInt(user.id)
      },
      create: {
        period_id: periodId,
        aspect_code: aspectCode,
        rtl_sekolah: rtlText,
        rtl_updated_by: BigInt(user.id)
      }
    })

    return {
      success: true,
      message: 'Rencana Tindak Lanjut (RTL) sekolah berhasil disimpan.',
      recommendation: updated
    }
  }

  // Mode 2: Simpan status kesiapan berkas indikator (TIDAK pernah mengubah skor Pengawas)
  const sectionCode = String(body?.section_code || '')
  const indicatorCode = String(body?.indicator_code || '')
  const statusKesiapan = String(body?.status_kesiapan || '')

  if (!VALID_READINESS.includes(statusKesiapan as any)) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Status kesiapan harus berupa belum_ada, proses, atau siap.'
    })
  }

  const sections = resolveSectionsForPeriod(period)
  findSectionAndIndicator(sections, sectionCode, indicatorCode)

  const updated = await prisma.pkksAssessment.upsert({
    where: {
      period_id_section_code_indicator_code: {
        period_id: periodId,
        section_code: sectionCode,
        indicator_code: indicatorCode
      }
    },
    update: {
      status_kesiapan: statusKesiapan,
      readiness_by: BigInt(user.id)
    },
    create: {
      period_id: periodId,
      section_code: sectionCode,
      indicator_code: indicatorCode,
      status_kesiapan: statusKesiapan,
      readiness_by: BigInt(user.id)
    }
  })

  return {
    success: true,
    message: 'Status kesiapan berkas berhasil diperbarui.',
    assessment: updated
  }
})
