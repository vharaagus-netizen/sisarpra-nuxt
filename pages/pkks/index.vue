<script setup>
import PkksEvidenceModal from '~/components/pkks/PkksEvidenceModal.vue'
import PkksSarpraDrawer from '~/components/pkks/PkksSarpraDrawer.vue'
import PkksPrintSheet from '~/components/pkks/PkksPrintSheet.vue'

const { user, isStaff, isKepalaSekolah, isPengawas, isGuru } = useAuth()

const selectedTahun = ref(null)
const activeMainTab = ref('instrumen') // 'instrumen' | 'rekap' | 'identitas' | 'cetak'
const activeSectionCode = ref('tugas_satpen')
const statusFilter = ref('all') // 'all' | 'empty' | 'proses' | 'siap' | 'sarpra'
const searchQuery = ref('')
const toastMessage = ref('')
const toastType = ref('success')

const showToast = (msg, type = 'success') => {
  toastMessage.value = msg
  toastType.value = type
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = ''
  }, 3500)
}

// Permission helpers
const canManagePeriod = computed(() => isStaff.value || isKepalaSekolah.value)
const canAddEvidence = computed(() => isStaff.value || isKepalaSekolah.value || isGuru.value)
const canScorePkks = computed(() => isPengawas.value)

const canEditEvidence = (ev) => {
  if (isStaff.value || isKepalaSekolah.value) return true
  if (isGuru.value && Number(ev?.uploaded_by) === Number(user.value?.id)) return true
  return false
}

// Fetch PKKS payload
const {
  data: pkksData,
  refresh: refreshPkks,
  pending: loadingPkks
} = await useFetch('/api/pkks', {
  query: computed(() => (selectedTahun.value ? { tahun: selectedTahun.value } : {}))
})

// Fetch Sarpra read-only summary
const {
  data: sarpraSummary,
  pending: loadingSarpra,
  refresh: refreshSarpra
} = await useFetch('/api/pkks/sarpra-summary')

const period = computed(() => pkksData.value?.period || {})
const periods = computed(() => pkksData.value?.periods || [])
const sections = computed(() => pkksData.value?.sections || [])
const praktikOptions = computed(() => pkksData.value?.praktikOptions || [])
const recommendationAspects = computed(() => pkksData.value?.recommendationAspects || [])
const summary = computed(
  () =>
    pkksData.value?.summary || {
      sectionSummaries: {},
      rekap: { predikat: { sebutan: 'Belum Dinilai', deskripsi: '' } },
      readiness: {}
    }
)

watch(
  () => period.value?.tahun,
  (val) => {
    if (val && !selectedTahun.value) {
      selectedTahun.value = Number(val)
    }
  },
  { immediate: true }
)

const assessmentsMap = computed(() => {
  const map = {}
  for (const row of pkksData.value?.assessments || []) {
    map[`${row.section_code}::${row.indicator_code}`] = row
  }
  return map
})

const evidencesMap = computed(() => {
  const map = {}
  for (const ev of pkksData.value?.evidences || []) {
    const k = `${ev.section_code}::${ev.indicator_code}`
    if (!map[k]) map[k] = []
    map[k].push(ev)
  }
  return map
})

const recommendationsMap = computed(() => {
  const map = {}
  for (const rec of pkksData.value?.recommendations || []) {
    map[rec.aspect_code] = rec
  }
  return map
})

const currentSection = computed(() => {
  return sections.value.find((s) => s.code === activeSectionCode.value) || sections.value[0] || null
})

const filteredIndicators = computed(() => {
  const sec = currentSection.value
  if (!sec) return []
  const q = searchQuery.value.trim().toLowerCase()

  return (sec.indicators || []).filter((ind) => {
    const k = `${sec.code}::${ind.code}`
    const evList = evidencesMap.value[k] || []
    const readiness = assessmentsMap.value[k]?.status_kesiapan || 'belum_ada'

    if (statusFilter.value === 'empty' && evList.length > 0) return false
    if (statusFilter.value === 'proses' && readiness !== 'proses') return false
    if (statusFilter.value === 'siap' && readiness !== 'siap') return false
    if (statusFilter.value === 'sarpra' && !ind.sarpraTag) return false

    if (q) {
      const matchText = ind.text.toLowerCase().includes(q)
      const matchCode = ind.code.toLowerCase().includes(q)
      const matchTip = (ind.saranBukti || '').toLowerCase().includes(q)
      const matchSub = (ind.subGroup || '').toLowerCase().includes(q)
      if (!matchText && !matchCode && !matchTip && !matchSub) return false
    }
    return true
  })
})

const groupedFilteredIndicators = computed(() => {
  const groups = []
  let lastGroupName = '__NONE__'
  for (const ind of filteredIndicators.value) {
    const gName = ind.subGroup || ''
    if (gName !== lastGroupName) {
      groups.push({ title: gName, items: [ind] })
      lastGroupName = gName
    } else {
      groups[groups.length - 1].items.push(ind)
    }
  }
  return groups
})

// Actions: Readiness status (school managers)
const updatingReadinessKey = ref('')
const updateReadiness = async (sectionCode, indicatorCode, status_kesiapan) => {
  if (!canManagePeriod.value || !period.value?.id) return
  const key = `${sectionCode}::${indicatorCode}`
  updatingReadinessKey.value = key
  try {
    await $fetch('/api/pkks/readiness', {
      method: 'POST',
      body: {
        period_id: period.value.id,
        section_code: sectionCode,
        indicator_code: indicatorCode,
        status_kesiapan
      }
    })
    await refreshPkks()
    showToast('Status kesiapan berkas diperbarui.')
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal memperbarui status.', 'error')
  } finally {
    updatingReadinessKey.value = ''
  }
}

// Actions: Scoring (EXCLUSIVELY Pengawas)
const savingScoreKey = ref('')
const indicatorNotesDraft = reactive({})

watch(
  () => pkksData.value?.assessments,
  (list) => {
    for (const a of list || []) {
      indicatorNotesDraft[`${a.section_code}::${a.indicator_code}`] = a.perwujudan_note || ''
    }
  },
  { immediate: true }
)

const saveScore = async (section, ind, patch) => {
  if (!canScorePkks.value || !period.value?.id) return
  const key = `${section.code}::${ind.code}`
  const existing = assessmentsMap.value[key]
  savingScoreKey.value = key

  const payload = {
    period_id: period.value.id,
    section_code: section.code,
    indicator_code: ind.code,
    skor: patch.skor !== undefined ? patch.skor : existing?.skor ?? null,
    skor_dampak:
      section.scoringType === 'dual'
        ? patch.skor_dampak !== undefined
          ? patch.skor_dampak
          : existing?.skor_dampak ?? null
        : null,
    perwujudan_note:
      patch.perwujudan_note !== undefined ? patch.perwujudan_note : indicatorNotesDraft[key] || null
  }

  try {
    await $fetch('/api/pkks/assessment', {
      method: 'POST',
      body: payload
    })
    await refreshPkks()
    showToast(`Nilai butir ${ind.code} tersimpan.`)
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal menyimpan nilai.', 'error')
  } finally {
    savingScoreKey.value = ''
  }
}

// Evidence Modal State
const evidenceModal = reactive({
  show: false,
  sectionCode: '',
  sectionTitle: '',
  indicatorCode: '',
  indicatorText: '',
  sarpraTag: null,
  editingEvidence: null
})

const openAddEvidence = (sec, ind) => {
  evidenceModal.sectionCode = sec.code
  evidenceModal.sectionTitle = sec.title
  evidenceModal.indicatorCode = ind.code
  evidenceModal.indicatorText = ind.text
  evidenceModal.sarpraTag = ind.sarpraTag || null
  evidenceModal.editingEvidence = null
  evidenceModal.show = true
}

const openEditEvidence = (sec, ind, ev) => {
  evidenceModal.sectionCode = sec.code
  evidenceModal.sectionTitle = sec.title
  evidenceModal.indicatorCode = ind.code
  evidenceModal.indicatorText = ind.text
  evidenceModal.sarpraTag = ind.sarpraTag || null
  evidenceModal.editingEvidence = ev
  evidenceModal.show = true
}

const deleteEvidence = async (ev) => {
  if (!confirm(`Hapus bukti "${ev.judul_bukti}"?`)) return
  try {
    await $fetch('/api/pkks/evidence/delete', {
      method: 'POST',
      body: { id: ev.id }
    })
    await refreshPkks()
    showToast('Bukti dukung dihapus.')
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal menghapus bukti dukung.', 'error')
  }
}

// Sarpra Drawer State
const sarpraDrawer = reactive({
  show: false,
  initialFocus: 'sarpra_all'
})

const openSarpraProof = async (tag) => {
  sarpraDrawer.initialFocus = tag || 'sarpra_all'
  sarpraDrawer.show = true
  if (!sarpraSummary.value) {
    await refreshSarpra()
  }
}

// Praktik Kinerja choice (1..8)
const savingPraktikChoice = ref(false)
const updatePraktikChoice = async (kode) => {
  if (!canManagePeriod.value || !period.value?.id) return
  savingPraktikChoice.value = true
  try {
    await $fetch('/api/pkks/period', {
      method: 'POST',
      body: {
        period_id: period.value.id,
        praktik_pilihan_kode: Number(kode)
      }
    })
    await refreshPkks()
    showToast(`Fokus Praktik Kinerja #${kode} dipilih.`)
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal mengubah fokus Praktik Kinerja.', 'error')
  } finally {
    savingPraktikChoice.value = false
  }
}

// Create New Year Period Modal
const showNewPeriodModal = ref(false)
const newPeriodYear = ref(new Date().getFullYear() + 1)
const creatingPeriod = ref(false)
const createNewPeriod = async () => {
  creatingPeriod.value = true
  try {
    const res = await $fetch('/api/pkks/period', {
      method: 'POST',
      body: {
        action: 'create_year',
        tahun: Number(newPeriodYear.value)
      }
    })
    showNewPeriodModal.value = false
    selectedTahun.value = Number(res.period?.tahun || newPeriodYear.value)
    await refreshPkks()
    showToast(`Periode PKKS ${selectedTahun.value} berhasil dibuat.`)
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal membuat periode baru.', 'error')
  } finally {
    creatingPeriod.value = false
  }
}

// Tab 3: Identitas, Visitasi & Rekomendasi/RTL forms
const identityForm = reactive({
  judul: '',
  tanggal_mulai: '',
  tanggal_selesai: '',
  ks_nama: '',
  ks_nip: '',
  ks_identitas_json: {
    nuptk: '',
    ttl: '',
    pangkat_gol_tmt: '',
    jabatan: 'Kepala Sekolah',
    masa_kerja: '',
    jenis_kelamin: '',
    pend_terakhir: '',
    tmt_ks: ''
  },
  sekolah_nama: '',
  sekolah_identitas_json: {
    telepon: '',
    alamat: '',
    kecamatan: '',
    kabupaten: 'Kota Semarang',
    provinsi: 'Jawa Tengah'
  },
  penilai1_nama: '',
  penilai1_nip: '',
  penilai1_jabatan: '',
  penilai1_unit_kerja: '',
  penilai1_tanggal: '',
  penilai2_json: {
    nama: '',
    nip: '',
    jabatan: '',
    unit_kerja: ''
  },
  visitasi_json: {
    hari: '',
    tempat: 'SMA Nusaputera Semarang',
    daftar_hadir: []
  }
})

const toDateInput = (val) => (val ? String(val).split('T')[0] : '')

watch(
  period,
  (p) => {
    if (!p?.id) return
    identityForm.judul = p.judul || 'PENILAIAN KINERJA KEPALA SEKOLAH (PKKS)'
    identityForm.tanggal_mulai = toDateInput(p.tanggal_mulai)
    identityForm.tanggal_selesai = toDateInput(p.tanggal_selesai)
    identityForm.ks_nama = p.ks_nama || ''
    identityForm.ks_nip = p.ks_nip || ''
    identityForm.ks_identitas_json = {
      nuptk: '',
      ttl: '',
      pangkat_gol_tmt: '',
      jabatan: 'Kepala Sekolah',
      masa_kerja: '',
      jenis_kelamin: '',
      pend_terakhir: '',
      tmt_ks: '',
      ...(p.ks_identitas_json || {})
    }
    identityForm.sekolah_nama = p.sekolah_nama || ''
    identityForm.sekolah_identitas_json = {
      telepon: '',
      alamat: '',
      kecamatan: '',
      kabupaten: 'Kota Semarang',
      provinsi: 'Jawa Tengah',
      ...(p.sekolah_identitas_json || {})
    }
    identityForm.penilai1_nama = p.penilai1_nama || ''
    identityForm.penilai1_nip = p.penilai1_nip || ''
    identityForm.penilai1_jabatan = p.penilai1_jabatan || ''
    identityForm.penilai1_unit_kerja = p.penilai1_unit_kerja || ''
    identityForm.penilai1_tanggal = toDateInput(p.penilai1_tanggal)
    identityForm.penilai2_json = {
      nama: '',
      nip: '',
      jabatan: '',
      unit_kerja: '',
      ...(p.penilai2_json || {})
    }
    const vis = p.visitasi_json || {}
    identityForm.visitasi_json = {
      hari: vis.hari || '',
      tempat: vis.tempat || p.sekolah_nama || 'SMA Nusaputera Semarang',
      daftar_hadir: Array.isArray(vis.daftar_hadir) ? vis.daftar_hadir.map((x) => ({ ...x })) : []
    }
  },
  { immediate: true }
)

const addAttendanceRow = () => {
  identityForm.visitasi_json.daftar_hadir.push({ nama: '', jabatan: '' })
}
const removeAttendanceRow = (idx) => {
  identityForm.visitasi_json.daftar_hadir.splice(idx, 1)
}

const savingIdentity = ref(false)
const saveIdentity = async () => {
  if (!canManagePeriod.value || !period.value?.id) return
  savingIdentity.value = true
  try {
    await $fetch('/api/pkks/period', {
      method: 'POST',
      body: {
        period_id: period.value.id,
        ...identityForm
      }
    })
    await refreshPkks()
    showToast('Identitas & data visitasi berhasil disimpan.')
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal menyimpan identitas.', 'error')
  } finally {
    savingIdentity.value = false
  }
}

// Recommendation & RTL form state
const recDrafts = reactive({})
watch(
  [recommendationAspects, () => pkksData.value?.recommendations],
  ([aspects, recs]) => {
    const rMap = new Map((recs || []).map((r) => [r.aspect_code, r]))
    for (const asp of aspects || []) {
      const found = rMap.get(asp.code)
      recDrafts[asp.code] = {
        catatan: found?.catatan || '',
        rekomendasi: found?.rekomendasi || '',
        rtl_sekolah: found?.rtl_sekolah || ''
      }
    }
  },
  { immediate: true }
)

const savingRecCode = ref('')
const saveAssessorRecommendation = async (aspectCode) => {
  if (!canScorePkks.value || !period.value?.id) return
  savingRecCode.value = aspectCode
  try {
    await $fetch('/api/pkks/recommendation', {
      method: 'POST',
      body: {
        period_id: period.value.id,
        aspect_code: aspectCode,
        catatan: recDrafts[aspectCode]?.catatan || '',
        rekomendasi: recDrafts[aspectCode]?.rekomendasi || ''
      }
    })
    await refreshPkks()
    showToast('Catatan & rekomendasi Pengawas disimpan.')
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal menyimpan rekomendasi.', 'error')
  } finally {
    savingRecCode.value = ''
  }
}

const savingRtlCode = ref('')
const saveSchoolRtl = async (aspectCode) => {
  if (!canManagePeriod.value || !period.value?.id) return
  savingRtlCode.value = aspectCode
  try {
    await $fetch('/api/pkks/readiness', {
      method: 'POST',
      body: {
        period_id: period.value.id,
        aspect_code: aspectCode,
        rtl_sekolah: recDrafts[aspectCode]?.rtl_sekolah || ''
      }
    })
    await refreshPkks()
    showToast('Rencana Tindak Lanjut (RTL) sekolah disimpan.')
  } catch (err) {
    showToast(err?.data?.statusMessage || 'Gagal menyimpan RTL sekolah.', 'error')
  } finally {
    savingRtlCode.value = ''
  }
}

// Print & Export State
const includePrintSections = reactive({
  cover: true,
  identitas: true,
  rekap: true,
  instrumen: true,
  rekomendasi: true,
  visitasi: true
})

const showPrintPreview = ref(false)
const triggerPrint = () => {
  window.print()
}
const exportExcelUrl = computed(() => {
  return `/api/pkks/export${selectedTahun.value ? `?tahun=${selectedTahun.value}` : ''}`
})

const fmtNum = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '0.00'
  return Number(val).toFixed(2)
}

const readinessBadgeClass = (status) => {
  if (status === 'siap') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
  }
  if (status === 'proses') {
    return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  }
  return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
}
</script>

<template>
  <div>
    <!-- Toast Notification -->
    <Transition name="fade">
      <div
        v-if="toastMessage"
        :class="[
          'fixed bottom-5 right-5 z-[80] px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 print:hidden',
          toastType === 'error'
            ? 'bg-rose-600 text-white border-rose-500'
            : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-700 dark:border-slate-200'
        ]"
      >
        <span>{{ toastType === 'error' ? '⚠️' : '✅' }}</span>
        <span>{{ toastMessage }}</span>
      </div>
    </Transition>

    <!-- Screen UI (Hidden on Print) -->
    <div class="print:hidden space-y-6">
      <!-- Header & Period Controls -->
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 mb-2">
            <span>🏆</span>
            <span>Cabdin Wilayah II Jateng • Instrumen PKKS SMA {{ period.tahun || 2026 }}</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Portal Penilaian Kinerja Kepala Sekolah (PKKS)
          </h1>
          <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {{ period.sekolah_nama }} • Kepala Sekolah: <strong>{{ period.ks_nama }}</strong> • Penilai 1: <strong>{{ period.penilai1_nama }}</strong>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <select
            v-model="selectedTahun"
            class="px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white"
          >
            <option v-for="p in periods" :key="p.id" :value="p.tahun">
              Periode {{ p.tahun }} {{ p.status_periode === 'aktif' ? '(Aktif)' : '(Arsip)' }}
            </option>
          </select>

          <button
            v-if="canManagePeriod"
            type="button"
            @click="showNewPeriodModal = true"
            class="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"
          >
            + Periode Baru
          </button>

          <button
            type="button"
            @click="openSarpraProof('sarpra_all')"
            class="px-3.5 py-2 rounded-xl text-xs font-bold bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800 hover:bg-orange-100"
          >
            📊 Pratinjau Bukti Sarpra
          </button>
        </div>
      </div>

      <!-- Role Mode Notice -->
      <div
        :class="[
          'p-3.5 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2',
          isPengawas
            ? 'bg-cyan-50/90 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-800 text-cyan-900 dark:text-cyan-200'
            : isGuru
              ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-violet-50/90 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800 text-violet-900 dark:text-violet-200'
        ]"
      >
        <div v-if="isPengawas">
          <strong>Mode Penilai Eksklusif (Pengawas):</strong> Anda dapat memeriksa seluruh bukti dukung dan menjadi satu-satunya peran yang mengisi <strong>Skor Penilaian (1–4 / 0–4)</strong> serta <strong>Catatan &amp; Rekomendasi Penilai</strong>. Berkas unggahan sekolah bersifat baca-saja.
        </div>
        <div v-else-if="isGuru">
          <strong>Mode Keroyokan Guru:</strong> Anda bebas mengunggah bukti (<strong>PDF / Foto / Link Drive</strong>) ke butir mana pun tanpa perlu di-plot terlebih dahulu. Anda hanya dapat mengubah/menghapus bukti yang Anda unggah sendiri, sedangkan penilaian skor diisi oleh Pengawas.
        </div>
        <div v-else>
          <strong>Mode Pengelola Sekolah ({{ user?.role === 'kepala_sekolah' ? 'Kepala Sekolah' : 'Tim PKKS / Sarpra' }}):</strong> Kelola identitas, pilih indikator fokus <em>Praktik Kinerja</em> (1–8), validasi status kesiapan berkas, unggah bukti, serta isi Rencana Tindak Lanjut (RTL). Penilaian skor diisi eksklusif oleh Pengawas.
        </div>
      </div>

      <!-- KPI Overview Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div class="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Kelengkapan Bukti</div>
          <div class="flex items-baseline justify-between mt-1">
            <div class="text-2xl font-black text-slate-900 dark:text-white">
              {{ summary.readiness?.totalWithEvidence || 0 }} / {{ summary.readiness?.totalIndicators || 0 }}
            </div>
            <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">{{ summary.readiness?.evidencePercent || 0 }}%</span>
          </div>
          <div class="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
            <div class="h-full bg-indigo-600 rounded-full transition-all" :style="{ width: `${summary.readiness?.evidencePercent || 0}%` }"></div>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status Kesiapan Berkas</div>
          <div class="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {{ summary.readiness?.totalSiap || 0 }} Siap
          </div>
          <div class="text-[11px] text-slate-500 mt-1">
            {{ summary.readiness?.totalProses || 0 }} proses • {{ summary.readiness?.totalBelum || 0 }} belum ada
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Progres Nilai Pengawas</div>
          <div class="text-2xl font-black text-cyan-600 dark:text-cyan-400 mt-1">
            {{ summary.readiness?.totalAssessed || 0 }} / {{ summary.readiness?.totalIndicators || 0 }}
          </div>
          <div class="text-[11px] text-slate-500 mt-1">Butir telah diberi skor</div>
        </div>

        <div class="p-4 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20">
          <div class="text-[10px] font-bold uppercase tracking-wider text-indigo-100">Nilai Akhir &amp; Predikat</div>
          <div class="flex items-baseline justify-between mt-1">
            <div class="text-2xl font-black">
              {{ summary.rekap?.hasAnyScore ? fmtNum(summary.rekap?.nilaiAkhir) : '-' }}
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/20">
              {{ summary.rekap?.predikat?.sebutan || 'Belum Dinilai' }}
            </span>
          </div>
          <div class="text-[10px] text-indigo-100 mt-1 truncate">
            {{ summary.rekap?.predikat?.deskripsi }}
          </div>
        </div>
      </div>

      <!-- Main Tabs Navigation -->
      <div class="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          v-for="tab in [
            { id: 'instrumen', label: '📋 1. Instrumen & Bukti (7 Bagian)' },
            { id: 'rekap', label: '📊 2. Rekapitulasi Nilai' },
            { id: 'identitas', label: '📝 3. Identitas, Visitasi & Rekomendasi' },
            { id: 'cetak', label: '🖨️ 4. Cetak A4 & Ekspor Excel' }
          ]"
          :key="tab.id"
          type="button"
          @click="activeMainTab = tab.id"
          :class="[
            'px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all',
            activeMainTab === tab.id
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          ]"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="loadingPkks" class="py-16 text-center text-sm text-slate-500">
        Memuat data instrumen PKKS...
      </div>

      <!-- TAB 1: INSTRUMEN & GUDANG BUKTI -->
      <div v-else-if="activeMainTab === 'instrumen'" class="space-y-5">
        <!-- 7 Section Selector Pills -->
        <div class="flex flex-wrap gap-2">
          <button
            v-for="sec in sections"
            :key="sec.code"
            type="button"
            @click="activeSectionCode = sec.code"
            :class="[
              'px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2',
              activeSectionCode === sec.code
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
            ]"
          >
            <span>{{ sec.shortTitle }}</span>
            <span class="text-[10px] opacity-75">
              ({{ summary.sectionSummaries?.[sec.code]?.assessedCount || 0 }}/{{ sec.indicators.length }})
            </span>
          </button>
        </div>

        <!-- Praktik Kinerja 1..8 Focus Selector -->
        <div
          v-if="currentSection?.code === 'praktik_kinerja'"
          class="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Pilihan Indikator Fokus Praktik Kinerja (1 dari 8)
            </div>
            <div class="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
              {{ period.praktik_pilihan_kode }}. {{ praktikOptions.find((o) => o.kode === period.praktik_pilihan_kode)?.judul }}
            </div>
          </div>

          <div v-if="canManagePeriod" class="flex items-center gap-2">
            <select
              :value="period.praktik_pilihan_kode"
              :disabled="savingPraktikChoice"
              @change="updatePraktikChoice($event.target.value)"
              class="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-800 dark:text-white"
            >
              <option v-for="opt in praktikOptions" :key="opt.kode" :value="opt.kode">
                {{ opt.kode }}. {{ opt.judul }}
              </option>
            </select>
          </div>
        </div>

        <!-- Filter & Search Bar -->
        <div class="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari butir indikator atau kata kunci bukti..."
            class="w-full md:w-80 px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          />

          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="f in [
                { id: 'all', label: 'Semua' },
                { id: 'empty', label: 'Belum Ada Bukti' },
                { id: 'proses', label: 'Proses' },
                { id: 'siap', label: 'Siap' },
                { id: 'sarpra', label: 'Terkait Sarpra' }
              ]"
              :key="f.id"
              type="button"
              @click="statusFilter = f.id"
              :class="[
                'px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all',
                statusFilter === f.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              ]"
            >
              {{ f.label }}
            </button>
          </div>
        </div>

        <!-- Current Section Header + Score Summary -->
        <div v-if="currentSection" class="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {{ currentSection.title }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ currentSection.description }}</p>
          </div>
          <div class="flex items-center gap-3 shrink-0">
            <div class="text-right">
              <div class="text-[10px] font-bold uppercase text-slate-400">Skor / Nilai Bagian</div>
              <div class="text-sm font-black text-indigo-600 dark:text-indigo-400">
                {{ summary.sectionSummaries?.[currentSection.code]?.totalSkor || 0 }} / {{ summary.sectionSummaries?.[currentSection.code]?.maxPossibleScore || 0 }}
                • Nilai: {{ fmtNum(summary.sectionSummaries?.[currentSection.code]?.nilai || 0) }}
              </div>
            </div>
          </div>
        </div>

        <!-- Indicator Cards Grouped -->
        <div v-if="groupedFilteredIndicators.length === 0" class="p-10 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-400">
          Tidak ada butir indikator yang sesuai dengan filter pencarian.
        </div>

        <div v-for="grp in groupedFilteredIndicators" :key="grp.title || 'ungrouped'" class="space-y-3">
          <div v-if="grp.title" class="px-3 py-2 rounded-xl bg-slate-200/70 dark:bg-slate-800/90 text-xs font-extrabold text-slate-800 dark:text-slate-100">
            {{ grp.title }}
          </div>

          <div
            v-for="ind in grp.items"
            :key="`${currentSection.code}-${ind.code}`"
            class="p-4 sm:p-5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-4"
          >
            <!-- Top Row: Number, Text & Readiness -->
            <div class="flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div class="flex items-start gap-3">
                <span class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-extrabold shrink-0">
                  {{ ind.code }}
                </span>
                <p class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                  {{ ind.text }}
                </p>
              </div>

              <div class="flex items-center gap-2 shrink-0">
                <select
                  v-if="canManagePeriod"
                  :value="assessmentsMap[`${currentSection.code}::${ind.code}`]?.status_kesiapan || 'belum_ada'"
                  :disabled="updatingReadinessKey === `${currentSection.code}::${ind.code}`"
                  @change="updateReadiness(currentSection.code, ind.code, $event.target.value)"
                  :class="[
                    'px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer',
                    readinessBadgeClass(assessmentsMap[`${currentSection.code}::${ind.code}`]?.status_kesiapan || 'belum_ada')
                  ]"
                >
                  <option value="belum_ada">Belum Ada</option>
                  <option value="proses">Proses</option>
                  <option value="siap">Siap Dinilai</option>
                </select>
                <span
                  v-else
                  :class="[
                    'px-2.5 py-1 rounded-xl text-[11px] font-bold border',
                    readinessBadgeClass(assessmentsMap[`${currentSection.code}::${ind.code}`]?.status_kesiapan || 'belum_ada')
                  ]"
                >
                  {{
                    assessmentsMap[`${currentSection.code}::${ind.code}`]?.status_kesiapan === 'siap'
                      ? '✅ Siap'
                      : assessmentsMap[`${currentSection.code}::${ind.code}`]?.status_kesiapan === 'proses'
                        ? '⏳ Proses'
                        : 'Belum Ada'
                  }}
                </span>
              </div>
            </div>

            <!-- Kunci Skor 4 Tips + Embedded Sarpra Link -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50 text-[11px]">
              <div class="text-amber-900 dark:text-amber-200">
                <strong>💡 Saran Bukti Skor 4:</strong> {{ ind.saranBukti }}
              </div>
              <button
                v-if="ind.sarpraTag"
                type="button"
                @click="openSarpraProof(ind.sarpraTag)"
                class="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-[11px] shrink-0 shadow-sm"
              >
                📊 Buka Bukti Sarpra
              </button>
            </div>

            <!-- Evidences Grid + Add Button -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <div class="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                  📎 Bukti Dukung ({{ (evidencesMap[`${currentSection.code}::${ind.code}`] || []).length }})
                </div>
                <button
                  v-if="canAddEvidence"
                  type="button"
                  @click="openAddEvidence(currentSection, ind)"
                  class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm"
                >
                  + Tambah Bukti
                </button>
              </div>

              <div
                v-if="(evidencesMap[`${currentSection.code}::${ind.code}`] || []).length > 0"
                class="grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                <div
                  v-for="ev in evidencesMap[`${currentSection.code}::${ind.code}`]"
                  :key="ev.id"
                  class="p-3 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 space-y-2"
                >
                  <DrivePreviewCard :url="ev.url" :title="ev.judul_bukti" compact />
                  <div v-if="ev.catatan" class="text-[11px] text-slate-600 dark:text-slate-300 px-1">
                    {{ ev.catatan }}
                  </div>
                  <div class="flex items-center justify-between gap-2 px-1 text-[10px] text-slate-500 dark:text-slate-400">
                    <span class="truncate">
                      Diunggah oleh <strong>{{ ev.uploader?.name || 'Pengguna' }}</strong> ({{ ev.uploader?.role }})
                    </span>
                    <div v-if="canEditEvidence(ev)" class="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        @click="openEditEvidence(currentSection, ind, ev)"
                        class="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 font-bold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        @click="deleteEvidence(ev)"
                        class="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 font-bold"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div v-else class="text-[11px] italic text-slate-400">
                Belum ada bukti yang diunggah untuk butir ini.
              </div>
            </div>

            <!-- Scoring Panel (HANYA Pengawas interaktif; Role Sekolah read-only) -->
            <div class="pt-3 border-t border-slate-200/80 dark:border-slate-800">
              <div v-if="canScorePkks" class="space-y-3">
                <div v-if="currentSection.scoringType === 'dual'" class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div class="p-3 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/70">
                    <div class="text-[11px] font-bold text-cyan-800 dark:text-cyan-300 mb-2">
                      Skor Perwujudan (0–4):
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                      <button
                        v-for="s in [4, 3, 2, 1, 0]"
                        :key="`perw-${s}`"
                        type="button"
                        :disabled="savingScoreKey === `${currentSection.code}::${ind.code}`"
                        @click="saveScore(currentSection, ind, { skor: s })"
                        :class="[
                          'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all',
                          assessmentsMap[`${currentSection.code}::${ind.code}`]?.skor === s
                            ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                        ]"
                      >
                        {{ s }}
                      </button>
                    </div>
                  </div>

                  <div class="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/70">
                    <div class="text-[11px] font-bold text-teal-800 dark:text-teal-300 mb-2">
                      Skor Dampak (0–4):
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                      <button
                        v-for="s in [4, 3, 2, 1, 0]"
                        :key="`damp-${s}`"
                        type="button"
                        :disabled="savingScoreKey === `${currentSection.code}::${ind.code}`"
                        @click="saveScore(currentSection, ind, { skor_dampak: s })"
                        :class="[
                          'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all',
                          assessmentsMap[`${currentSection.code}::${ind.code}`]?.skor_dampak === s
                            ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                        ]"
                      >
                        {{ s }}
                      </button>
                    </div>
                  </div>
                </div>

                <div v-else class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/70">
                  <div class="text-xs font-bold text-cyan-900 dark:text-cyan-200">
                    Penilaian Pengawas (Skor {{ currentSection.minScore }}–{{ currentSection.maxScore }}):
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5">
                    <button
                      v-for="s in [4, 3, 2, 1]"
                      :key="`sc-${s}`"
                      type="button"
                      :disabled="savingScoreKey === `${currentSection.code}::${ind.code}`"
                      @click="saveScore(currentSection, ind, { skor: s })"
                      :class="[
                        'w-9 h-9 rounded-xl text-xs font-black border transition-all',
                        assessmentsMap[`${currentSection.code}::${ind.code}`]?.skor === s
                          ? 'bg-cyan-600 text-white border-cyan-600 shadow-md'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-cyan-500'
                      ]"
                    >
                      {{ s }}
                    </button>
                    <button
                      type="button"
                      @click="saveScore(currentSection, ind, { skor: null })"
                      class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-rose-600"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div class="flex items-center gap-2">
                  <input
                    v-model="indicatorNotesDraft[`${currentSection.code}::${ind.code}`]"
                    type="text"
                    placeholder="Catatan singkat penilai untuk butir ini (opsional)..."
                    class="flex-1 px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="button"
                    @click="saveScore(currentSection, ind, {})"
                    class="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white"
                  >
                    Simpan Catatan
                  </button>
                </div>
              </div>

              <!-- Read-only score display for non-Pengawas -->
              <div v-else class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="text-slate-500 dark:text-slate-400">
                  <strong>Skor Pengawas:</strong>
                  <template v-if="currentSection.scoringType === 'dual'">
                    <span class="ml-1 font-bold text-slate-800 dark:text-slate-200">
                      Perwujudan: {{ assessmentsMap[`${currentSection.code}::${ind.code}`]?.skor ?? '-' }} |
                      Dampak: {{ assessmentsMap[`${currentSection.code}::${ind.code}`]?.skor_dampak ?? '-' }}
                    </span>
                  </template>
                  <template v-else>
                    <span class="ml-1 font-bold text-slate-800 dark:text-slate-200">
                      {{ assessmentsMap[`${currentSection.code}::${ind.code}`]?.skor ?? 'Belum dinilai Pengawas' }}
                    </span>
                  </template>
                </div>
                <div v-if="assessmentsMap[`${currentSection.code}::${ind.code}`]?.perwujudan_note" class="text-[11px] text-cyan-700 dark:text-cyan-300">
                  💬 {{ assessmentsMap[`${currentSection.code}::${ind.code}`].perwujudan_note }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: REKAPITULASI NILAI & PREDIKAT -->
      <div v-else-if="activeMainTab === 'rekap'" class="space-y-5">
        <div class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-extrabold text-slate-900 dark:text-white">
                REKAPITULASI HASIL PKKS TAHUN {{ period.tahun }}
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Nilai akhir dihitung otomatis dari rata-rata 5 kelompok utama sesuai instrumen Cabdin Wilayah II.
              </p>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {{ summary.rekap?.predikat?.sebutan }}
            </span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th class="py-3 px-4 w-14">No</th>
                  <th class="py-3 px-4">Komponen / Aspek Penilaian</th>
                  <th class="py-3 px-4 text-center">Progres Skor</th>
                  <th class="py-3 px-4 text-right w-32">Nilai (0–100)</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td class="py-3 px-4 font-bold">1</td>
                  <td class="py-3 px-4 font-semibold">Pelaksanaan Tugas di Satuan Pendidikan</td>
                  <td class="py-3 px-4 text-center">{{ summary.sectionSummaries?.tugas_satpen?.assessedCount || 0 }} / {{ summary.sectionSummaries?.tugas_satpen?.indicatorCount || 9 }}</td>
                  <td class="py-3 px-4 text-right font-extrabold">{{ fmtNum(summary.rekap?.nilaiTugasSatpen) }}</td>
                </tr>
                <tr>
                  <td class="py-3 px-4 font-bold">2</td>
                  <td class="py-3 px-4 font-semibold">
                    Praktik Kinerja ({{ period.praktik_pilihan_kode }}. {{ praktikOptions.find((o) => o.kode === period.praktik_pilihan_kode)?.judul }})
                  </td>
                  <td class="py-3 px-4 text-center">{{ summary.sectionSummaries?.praktik_kinerja?.assessedCount || 0 }} / {{ summary.sectionSummaries?.praktik_kinerja?.indicatorCount || 3 }}</td>
                  <td class="py-3 px-4 text-right font-extrabold">{{ fmtNum(summary.rekap?.nilaiPraktikKinerja) }}</td>
                </tr>
                <tr>
                  <td class="py-3 px-4 font-bold">3</td>
                  <td class="py-3 px-4">
                    <div class="font-semibold">Perilaku Kerja (BerAKHLAK)</div>
                    <div class="text-[11px] text-slate-500">
                      Perwujudan: {{ fmtNum(summary.sectionSummaries?.perilaku_kerja?.nilaiPerwujudan) }} •
                      Dampak: {{ fmtNum(summary.sectionSummaries?.perilaku_kerja?.nilaiDampak) }}
                    </div>
                  </td>
                  <td class="py-3 px-4 text-center">{{ summary.sectionSummaries?.perilaku_kerja?.assessedCount || 0 }} / 7</td>
                  <td class="py-3 px-4 text-right font-extrabold">{{ fmtNum(summary.rekap?.nilaiPerilakuKerja) }}</td>
                </tr>
                <tr class="bg-slate-50/70 dark:bg-slate-800/30">
                  <td class="py-3 px-4 font-bold">4a</td>
                  <td class="py-3 px-4 pl-8">Kompetensi Kepribadian</td>
                  <td class="py-3 px-4 text-center">{{ summary.sectionSummaries?.kepribadian?.assessedCount || 0 }} / 9</td>
                  <td class="py-3 px-4 text-right font-bold">{{ fmtNum(summary.rekap?.nilaiKepribadian) }}</td>
                </tr>
                <tr class="bg-slate-50/70 dark:bg-slate-800/30">
                  <td class="py-3 px-4 font-bold">4b</td>
                  <td class="py-3 px-4 pl-8">Kompetensi Sosial</td>
                  <td class="py-3 px-4 text-center">{{ summary.sectionSummaries?.sosial?.assessedCount || 0 }} / 7</td>
                  <td class="py-3 px-4 text-right font-bold">{{ fmtNum(summary.rekap?.nilaiSosial) }}</td>
                </tr>
                <tr class="bg-slate-50/70 dark:bg-slate-800/30">
                  <td class="py-3 px-4 font-bold">4c</td>
                  <td class="py-3 px-4 pl-8">Kompetensi Profesional</td>
                  <td class="py-3 px-4 text-center">{{ summary.sectionSummaries?.profesional?.assessedCount || 0 }} / 8</td>
                  <td class="py-3 px-4 text-right font-bold">{{ fmtNum(summary.rekap?.nilaiProfesional) }}</td>
                </tr>
                <tr class="bg-indigo-50/60 dark:bg-indigo-950/30 font-bold">
                  <td class="py-3 px-4">4</td>
                  <td class="py-3 px-4">Rata-rata Model Kompetensi Kepala Sekolah</td>
                  <td class="py-3 px-4 text-center">-</td>
                  <td class="py-3 px-4 text-right font-extrabold text-indigo-700 dark:text-indigo-300">{{ fmtNum(summary.rekap?.nilaiModelKompetensi) }}</td>
                </tr>
                <tr>
                  <td class="py-3 px-4 font-bold">5</td>
                  <td class="py-3 px-4 font-semibold">Kepemimpinan Kepala Sekolah</td>
                  <td class="py-3 px-4 text-center">{{ summary.sectionSummaries?.kepemimpinan?.assessedCount || 0 }} / 5</td>
                  <td class="py-3 px-4 text-right font-extrabold">{{ fmtNum(summary.rekap?.nilaiKepemimpinan) }}</td>
                </tr>
                <tr class="bg-indigo-600 text-white font-black text-sm">
                  <td class="py-3.5 px-4" colspan="3">NILAI AKHIR PENILAIAN KINERJA KEPALA SEKOLAH</td>
                  <td class="py-3.5 px-4 text-right">{{ fmtNum(summary.rekap?.nilaiAkhir) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 text-xs">
          <div class="font-bold text-slate-900 dark:text-white mb-2">Rentang Nilai &amp; Sebutan Predikat Resmi:</div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900"><strong>Kurang:</strong> &lt; 56</div>
            <div class="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900"><strong>Cukup:</strong> 56 – 75</div>
            <div class="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900"><strong>Baik:</strong> 76 – 90</div>
            <div class="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900"><strong>Sangat Baik:</strong> 91 – 100</div>
          </div>
        </div>
      </div>

      <!-- TAB 3: IDENTITAS, VISITASI & REKOMENDASI -->
      <div v-else-if="activeMainTab === 'identitas'" class="space-y-6">
        <!-- Identitas & Visitasi Card -->
        <div class="p-5 sm:p-6 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 class="text-base font-extrabold text-slate-900 dark:text-white">Identitas Penilaian &amp; Administrasi Visitasi</h2>
              <p class="text-xs text-slate-500">Digunakan untuk sampul, halaman identitas, berita acara, dan daftar hadir PKKS.</p>
            </div>
            <button
              v-if="canManagePeriod"
              type="button"
              :disabled="savingIdentity"
              @click="saveIdentity"
              class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              {{ savingIdentity ? 'Menyimpan...' : '💾 Simpan Identitas & Visitasi' }}
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div class="space-y-3 p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80">
              <div class="font-bold text-indigo-700 dark:text-indigo-400">a. Data Kepala Sekolah</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-semibold mb-1">Nama KS</label>
                  <input v-model="identityForm.ks_nama" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">NIP</label>
                  <input v-model="identityForm.ks_nip" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">NUPTK</label>
                  <input v-model="identityForm.ks_identitas_json.nuptk" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Tempat / Tgl Lahir</label>
                  <input v-model="identityForm.ks_identitas_json.ttl" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Pangkat / Gol. / TMT</label>
                  <input v-model="identityForm.ks_identitas_json.pangkat_gol_tmt" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Pendidikan Terakhir</label>
                  <input v-model="identityForm.ks_identitas_json.pend_terakhir" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">TMT KS</label>
                  <input v-model="identityForm.ks_identitas_json.tmt_ks" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
              </div>
            </div>

            <div class="space-y-3 p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80">
              <div class="font-bold text-indigo-700 dark:text-indigo-400">b. Data Sekolah &amp; Penilai (Pengawas)</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Nama Sekolah</label>
                  <input v-model="identityForm.sekolah_nama" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Telepon Sekolah</label>
                  <input v-model="identityForm.sekolah_identitas_json.telepon" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-semibold mb-1">Alamat Sekolah</label>
                  <input v-model="identityForm.sekolah_identitas_json.alamat" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Nama Penilai 1</label>
                  <input v-model="identityForm.penilai1_nama" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">NIP Penilai 1</label>
                  <input v-model="identityForm.penilai1_nip" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Tanggal Visitasi PKKS</label>
                  <input type="date" v-model="identityForm.penilai1_tanggal" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Hari Pelaksanaan (Berita Acara)</label>
                  <input v-model="identityForm.visitasi_json.hari" :disabled="!canManagePeriod" placeholder="Contoh: Kamis" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">Nama Penilai 2 (Opsional)</label>
                  <input v-model="identityForm.penilai2_json.nama" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold mb-1">NIP Penilai 2</label>
                  <input v-model="identityForm.penilai2_json.nip" :disabled="!canManagePeriod" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                </div>
              </div>
            </div>
          </div>

          <!-- Daftar Hadir Visitasi Editor -->
          <div class="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-3 text-xs">
            <div class="flex items-center justify-between">
              <div class="font-bold text-slate-800 dark:text-slate-200">
                Daftar Hadir Visitasi PKKS Hari-H (Tambahan Cetak)
              </div>
              <button
                v-if="canManagePeriod"
                type="button"
                @click="addAttendanceRow"
                class="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px]"
              >
                + Tambah Nama Hadir
              </button>
            </div>
            <div v-if="identityForm.visitasi_json.daftar_hadir.length" class="space-y-2">
              <div
                v-for="(att, idx) in identityForm.visitasi_json.daftar_hadir"
                :key="`form-att-${idx}`"
                class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <input v-model="att.nama" :disabled="!canManagePeriod" placeholder="Nama lengkap" class="sm:col-span-5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                <input v-model="att.jabatan" :disabled="!canManagePeriod" placeholder="Jabatan / Unsur (Pengawas / KS / Waka / Guru)" class="sm:col-span-6 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700" />
                <button
                  v-if="canManagePeriod"
                  type="button"
                  @click="removeAttendanceRow(idx)"
                  class="sm:col-span-1 px-2 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 font-bold"
                >
                  ✕
                </button>
              </div>
            </div>
            <div v-else class="text-[11px] text-slate-400">
              Kosongkan jika ingin dicetak dengan baris kosong bertanda tangan manual di kertas A4.
            </div>
          </div>
        </div>

        <!-- Lembar Rekomendasi Pengawas & RTL Sekolah -->
        <div class="p-5 sm:p-6 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <h2 class="text-base font-extrabold text-slate-900 dark:text-white">
              Rekomendasi Pengawas &amp; Rencana Tindak Lanjut (RTL) Sekolah
            </h2>
            <p class="text-xs text-slate-500">
              Catatan &amp; Rekomendasi diisi khusus oleh <strong>Pengawas</strong>; RTL Sekolah diisi oleh <strong>Kepala Sekolah / Tim Sekolah</strong>.
            </p>
          </div>

          <div
            v-for="asp in recommendationAspects"
            :key="`rec-card-${asp.code}`"
            class="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3 text-xs"
          >
            <div class="font-extrabold text-slate-900 dark:text-white">
              {{ asp.no }}. {{ asp.title }}
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div class="space-y-2 p-3 rounded-xl bg-cyan-50/50 dark:bg-cyan-950/20 border border-cyan-200/80 dark:border-cyan-900/60">
                <div class="text-[11px] font-bold text-cyan-800 dark:text-cyan-300">Catatan &amp; Rekomendasi Pengawas</div>
                <textarea
                  v-model="recDrafts[asp.code].catatan"
                  :disabled="!canScorePkks"
                  rows="2"
                  placeholder="Catatan temuan Pengawas..."
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-75"
                ></textarea>
                <textarea
                  v-model="recDrafts[asp.code].rekomendasi"
                  :disabled="!canScorePkks"
                  rows="2"
                  placeholder="Rekomendasi perbaikan dari Pengawas..."
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-75"
                ></textarea>
                <button
                  v-if="canScorePkks"
                  type="button"
                  :disabled="savingRecCode === asp.code"
                  @click="saveAssessorRecommendation(asp.code)"
                  class="px-3.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold"
                >
                  {{ savingRecCode === asp.code ? 'Menyimpan...' : 'Simpan Rekomendasi Pengawas' }}
                </button>
              </div>

              <div class="space-y-2 p-3 rounded-xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200/80 dark:border-violet-900/60">
                <div class="text-[11px] font-bold text-violet-800 dark:text-violet-300">Rencana Tindak Lanjut (RTL) Sekolah</div>
                <textarea
                  v-model="recDrafts[asp.code].rtl_sekolah"
                  :disabled="!canManagePeriod"
                  rows="4"
                  placeholder="Langkah tindak lanjut sekolah terhadap rekomendasi Pengawas..."
                  class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-75"
                ></textarea>
                <button
                  v-if="canManagePeriod"
                  type="button"
                  :disabled="savingRtlCode === asp.code"
                  @click="saveSchoolRtl(asp.code)"
                  class="px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold"
                >
                  {{ savingRtlCode === asp.code ? 'Menyimpan...' : 'Simpan RTL Sekolah' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 4: CETAK A4 & EKSPOR EXCEL -->
      <div v-else-if="activeMainTab === 'cetak'" class="space-y-5">
        <div class="p-6 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Cetak Berkas PKKS Resmi (A4) &amp; Ekspor Excel
              </h2>
              <p class="text-xs text-slate-500 mt-1">
                Pilih lembar yang akan dicetak atau simpan sebagai PDF (tautan bukti dukung Google Drive tetap aktif dapat diklik di PDF).
              </p>
            </div>
            <div class="flex flex-wrap gap-2.5">
              <button
                type="button"
                @click="triggerPrint"
                class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/25"
              >
                🖨️ Cetak / Simpan PDF (A4)
              </button>
              <a
                :href="exportExcelUrl"
                target="_blank"
                class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/25 inline-flex items-center"
              >
                📊 Unduh Excel (.xlsx)
              </a>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs pt-2">
            <label
              v-for="opt in [
                { key: 'cover', label: '1. Sampul / Cover' },
                { key: 'identitas', label: '2. Identitas Penilai' },
                { key: 'rekap', label: '3. Rekapitulasi Nilai' },
                { key: 'instrumen', label: '4. 7 Tabel + Link Bukti' },
                { key: 'rekomendasi', label: '5. Rekomendasi & RTL' },
                { key: 'visitasi', label: '6. BA & Daftar Hadir' }
              ]"
              :key="opt.key"
              class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer font-semibold"
            >
              <input type="checkbox" v-model="includePrintSections[opt.key]" class="rounded text-indigo-600" />
              <span>{{ opt.label }}</span>
            </label>
          </div>

          <div class="pt-2">
            <button
              type="button"
              @click="showPrintPreview = !showPrintPreview"
              class="text-xs font-bold text-indigo-600 dark:text-indigo-400 underline"
            >
              {{ showPrintPreview ? 'Sembunyikan Pratinjau Cetak di Layar' : '👁️ Lihat Pratinjau Dokumen Cetak di Layar' }}
            </button>
          </div>
        </div>

        <div v-if="showPrintPreview" class="rounded-2xl border border-slate-300 dark:border-slate-700 overflow-x-auto bg-slate-200 p-4">
          <div class="max-w-[210mm] mx-auto shadow-2xl">
            <PkksPrintSheet
              :period="period"
              :sections="sections"
              :assessments-map="assessmentsMap"
              :evidences-map="evidencesMap"
              :recommendations-map="recommendationsMap"
              :recommendation-aspects="recommendationAspects"
              :praktik-options="praktikOptions"
              :summary="summary"
              :include-sections="includePrintSections"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Printable Document Area (Always ready for window.print) -->
    <div v-if="!loadingPkks && period.id" class="hidden print:block">
      <PkksPrintSheet
        :period="period"
        :sections="sections"
        :assessments-map="assessmentsMap"
        :evidences-map="evidencesMap"
        :recommendations-map="recommendationsMap"
        :recommendation-aspects="recommendationAspects"
        :praktik-options="praktikOptions"
        :summary="summary"
        :include-sections="includePrintSections"
      />
    </div>

    <!-- Modals & Drawers -->
    <PkksEvidenceModal
      :show="evidenceModal.show"
      :period-id="period.id || ''"
      :section-code="evidenceModal.sectionCode"
      :section-title="evidenceModal.sectionTitle"
      :indicator-code="evidenceModal.indicatorCode"
      :indicator-text="evidenceModal.indicatorText"
      :sarpra-tag="evidenceModal.sarpraTag"
      :editing-evidence="evidenceModal.editingEvidence"
      :rapbs-url="sarpraSummary?.rapbsUrl || ''"
      @close="evidenceModal.show = false"
      @saved="refreshPkks()"
    />

    <PkksSarpraDrawer
      :show="sarpraDrawer.show"
      :summary-data="sarpraSummary"
      :loading="loadingSarpra"
      :initial-focus="sarpraDrawer.initialFocus"
      @close="sarpraDrawer.show = false"
    />

    <!-- Modal Create New Period -->
    <ClientOnly>
      <Teleport to="body">
        <div
          v-if="showNewPeriodModal"
          class="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm print:hidden"
          @click.self="showNewPeriodModal = false"
        >
          <div class="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <h3 class="text-base font-extrabold text-slate-900 dark:text-white">Buat Periode PKKS Baru</h3>
            <p class="text-xs text-slate-500">
              Periode tahun sebelumnya tetap tersimpan sebagai arsip beserta rekomendasi dan daftar buktinya.
            </p>
            <div>
              <label class="block text-xs font-bold mb-1">Tahun Penilaian</label>
              <input
                v-model.number="newPeriodYear"
                type="number"
                min="2020"
                max="2099"
                class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" @click="showNewPeriodModal = false" class="px-4 py-2 rounded-xl text-xs font-bold text-slate-500">
                Batal
              </button>
              <button
                type="button"
                :disabled="creatingPeriod"
                @click="createNewPeriod"
                class="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                {{ creatingPeriod ? 'Membuat...' : 'Buat & Aktifkan' }}
              </button>
            </div>
          </div>
        </div>
      </Teleport>
    </ClientOnly>
  </div>
</template>
