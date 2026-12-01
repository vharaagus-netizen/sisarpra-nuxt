import { prisma } from '~/server/utils/prisma'
import { requirePkksAssessor } from '~/server/utils/auth'
import { PKKS_RECOMMENDATION_ASPECTS } from '~/server/utils/pkks-template'

export default defineEventHandler(async (event) => {
  // HANYA role 'pengawas' yang boleh mengisi catatan & rekomendasi penilai
  const assessor = await requirePkksAssessor(event)
  const body = await readBody(event)
  const periodId = body?.period_id ? BigInt(body.period_id) : null
  const aspectCode = String(body?.aspect_code || '')

  if (!periodId || !aspectCode) {
    throw createError({ statusCode: 422, statusMessage: 'period_id dan aspect_code wajib disertakan.' })
  }

  const validAspect = PKKS_RECOMMENDATION_ASPECTS.some((a) => a.code === aspectCode)
  if (!validAspect) {
    throw createError({ statusCode: 422, statusMessage: 'Kode aspek rekomendasi tidak valid.' })
  }

  const period = await prisma.pkksPeriod.findUnique({ where: { id: periodId } })
  if (!period) {
    throw createError({ statusCode: 404, statusMessage: 'Periode PKKS tidak ditemukan.' })
  }

  const updateData: any = {
    assessed_by: BigInt(assessor.id)
  }
  if (body.catatan !== undefined) {
    updateData.catatan = body.catatan ? String(body.catatan).trim() : null
  }
  if (body.rekomendasi !== undefined) {
    updateData.rekomendasi = body.rekomendasi ? String(body.rekomendasi).trim() : null
  }

  const saved = await prisma.pkksRecommendation.upsert({
    where: {
      period_id_aspect_code: {
        period_id: periodId,
        aspect_code: aspectCode
      }
    },
    update: updateData,
    create: {
      period_id: periodId,
      aspect_code: aspectCode,
      catatan: updateData.catatan ?? null,
      rekomendasi: updateData.rekomendasi ?? null,
      assessed_by: BigInt(assessor.id)
    }
  })

  return {
    success: true,
    message: 'Catatan & rekomendasi Pengawas berhasil disimpan.',
    recommendation: saved
  }
})
