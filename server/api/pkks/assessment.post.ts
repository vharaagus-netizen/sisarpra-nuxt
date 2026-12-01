import { prisma } from '~/server/utils/prisma'
import { requirePkksAssessor } from '~/server/utils/auth'
import { findSectionAndIndicator, resolveSectionsForPeriod } from '~/server/utils/pkks-service'

function parseScoreOrNull(val: any, min: number, max: number, label: string): number | null {
  if (val === null || val === undefined || val === '') return null
  const num = Number(val)
  if (!Number.isInteger(num) || num < min || num > max) {
    throw createError({
      statusCode: 422,
      statusMessage: `${label} harus berupa bilangan bulat antara ${min} sampai ${max}.`
    })
  }
  return num
}

export default defineEventHandler(async (event) => {
  // HANYA role 'pengawas' yang boleh menilai PKKS
  const assessor = await requirePkksAssessor(event)
  const body = await readBody(event)
  const periodId = body?.period_id ? BigInt(body.period_id) : null

  if (!periodId) {
    throw createError({ statusCode: 422, statusMessage: 'period_id wajib disertakan.' })
  }

  const period = await prisma.pkksPeriod.findUnique({ where: { id: periodId } })
  if (!period) {
    throw createError({ statusCode: 404, statusMessage: 'Periode PKKS tidak ditemukan.' })
  }

  const sections = resolveSectionsForPeriod(period)
  const entries = Array.isArray(body?.items) ? body.items : [body]

  if (entries.length === 0) {
    throw createError({ statusCode: 422, statusMessage: 'Tidak ada butir penilaian untuk disimpan.' })
  }

  const results = []
  for (const item of entries) {
    const sectionCode = String(item?.section_code || '')
    const indicatorCode = String(item?.indicator_code || '')
    const { section } = findSectionAndIndicator(sections, sectionCode, indicatorCode)

    const skor = parseScoreOrNull(
      item?.skor,
      section.minScore,
      section.maxScore,
      section.scoringType === 'dual' ? 'Skor Perwujudan' : 'Skor'
    )

    const skorDampak =
      section.scoringType === 'dual'
        ? parseScoreOrNull(item?.skor_dampak, section.minScore, section.maxScore, 'Skor Dampak')
        : null

    const perwujudanNote =
      item?.perwujudan_note !== undefined
        ? item.perwujudan_note
          ? String(item.perwujudan_note).trim()
          : null
        : undefined

    const updateData: any = {
      skor,
      skor_dampak: section.scoringType === 'dual' ? skorDampak : null,
      assessed_by: BigInt(assessor.id),
      assessed_at: new Date()
    }
    if (perwujudanNote !== undefined) {
      updateData.perwujudan_note = perwujudanNote
    }

    const saved = await prisma.pkksAssessment.upsert({
      where: {
        period_id_section_code_indicator_code: {
          period_id: periodId,
          section_code: sectionCode,
          indicator_code: indicatorCode
        }
      },
      update: updateData,
      create: {
        period_id: periodId,
        section_code: sectionCode,
        indicator_code: indicatorCode,
        skor,
        skor_dampak: section.scoringType === 'dual' ? skorDampak : null,
        perwujudan_note: perwujudanNote ?? null,
        status_kesiapan: 'belum_ada',
        assessed_by: BigInt(assessor.id),
        assessed_at: new Date()
      }
    })
    results.push(saved)
  }

  return {
    success: true,
    message: results.length > 1 ? `${results.length} nilai indikator berhasil disimpan.` : 'Nilai penilaian berhasil disimpan.',
    assessments: results
  }
})
