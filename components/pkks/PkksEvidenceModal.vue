<script setup>
const props = defineProps({
  show: { type: Boolean, default: false },
  periodId: { type: [Number, String], required: true },
  sectionCode: { type: String, default: '' },
  sectionTitle: { type: String, default: '' },
  indicatorCode: { type: String, default: '' },
  indicatorText: { type: String, default: '' },
  editingEvidence: { type: Object, default: null },
  sarpraTag: { type: String, default: null },
  rapbsUrl: { type: String, default: '' }
})

const emit = defineEmits(['close', 'saved'])

const saving = ref(false)
const errorMsg = ref('')

const form = reactive({
  id: null,
  judul_bukti: '',
  tipe_bukti: 'gdrive_file', // 'gdrive_file' | 'external_link' | 'sisarpra_ref'
  url: '',
  file_mime: '',
  sarpra_module: '',
  catatan: ''
})

watch(
  () => [props.show, props.editingEvidence, props.indicatorCode],
  () => {
    errorMsg.value = ''
    if (!props.show) return
    if (props.editingEvidence) {
      form.id = props.editingEvidence.id
      form.judul_bukti = props.editingEvidence.judul_bukti || ''
      form.tipe_bukti = props.editingEvidence.tipe_bukti || 'external_link'
      form.url = props.editingEvidence.url || ''
      form.file_mime = props.editingEvidence.file_mime || ''
      form.sarpra_module = props.editingEvidence.sarpra_module || ''
      form.catatan = props.editingEvidence.catatan || ''
    } else {
      form.id = null
      form.judul_bukti = ''
      form.tipe_bukti = 'gdrive_file'
      form.url = ''
      form.file_mime = ''
      form.sarpra_module = props.sarpraTag || ''
      form.catatan = ''
    }
  },
  { immediate: true }
)

const isDriveManualWarningVisible = computed(() => {
  if (form.tipe_bukti === 'external_link') return true
  if (form.url && isGoogleDriveUrl(form.url) && form.tipe_bukti !== 'gdrive_file') return true
  return false
})

const onFileUploaded = (res) => {
  if (res?.mimeType) {
    form.file_mime = res.mimeType
  }
  if (!form.judul_bukti && res?.filename) {
    form.judul_bukti = res.filename.replace(/_\d{14}_\d{3}(\.[a-z0-9]+)$/i, '$1')
  }
  form.tipe_bukti = 'gdrive_file'
}

const applyRapbsTemplate = () => {
  if (!props.rapbsUrl) return
  form.tipe_bukti = 'sisarpra_ref'
  form.sarpra_module = 'rapbs'
  form.judul_bukti = form.judul_bukti || 'Dokumen RAPBS / RKAS Sekolah (Google Sheets)'
  form.url = props.rapbsUrl
}

const handleSave = async () => {
  errorMsg.value = ''
  if (!form.judul_bukti.trim()) {
    errorMsg.value = 'Judul bukti dukung wajib diisi.'
    return
  }
  if (!form.url.trim()) {
    errorMsg.value = 'File unggahan atau tautan URL Google Drive wajib diisi.'
    return
  }

  saving.value = true
  try {
    await $fetch('/api/pkks/evidence/save', {
      method: 'POST',
      body: {
        id: form.id,
        period_id: props.periodId,
        section_code: props.sectionCode,
        indicator_code: props.indicatorCode,
        judul_bukti: form.judul_bukti.trim(),
        tipe_bukti: form.tipe_bukti,
        url: form.url.trim(),
        file_mime: form.file_mime || null,
        sarpra_module: form.sarpra_module || null,
        catatan: form.catatan.trim() || null
      }
    })
    emit('saved')
    emit('close')
  } catch (err) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'Gagal menyimpan bukti dukung PKKS.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <ClientOnly>
    <Teleport to="body">
      <div
        v-if="show"
        class="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm print:hidden"
        @click.self="emit('close')"
      >
        <div class="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
          <!-- Header -->
          <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-indigo-50/80 to-violet-50/70 dark:from-slate-900 dark:to-slate-900">
            <div class="min-w-0">
              <div class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {{ sectionTitle }} • Butir {{ indicatorCode }}
              </div>
              <h3 class="text-base font-extrabold text-slate-900 dark:text-white truncate">
                {{ form.id ? 'Edit Bukti Dukung PKKS' : 'Tambah Bukti Dukung PKKS' }}
              </h3>
            </div>
            <button
              type="button"
              @click="emit('close')"
              class="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              ✕
            </button>
          </div>

          <form @submit.prevent="handleSave" class="p-6 space-y-4 overflow-y-auto">
            <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {{ indicatorText }}
            </div>

            <!-- Mode Selector -->
            <div>
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Sumber Bukti Dukung
              </label>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  @click="form.tipe_bukti = 'gdrive_file'"
                  :class="[
                    'px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left',
                    form.tipe_bukti === 'gdrive_file'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  ]"
                >
                  📤 Upload PDF / Foto
                </button>
                <button
                  type="button"
                  @click="form.tipe_bukti = 'external_link'"
                  :class="[
                    'px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left',
                    form.tipe_bukti === 'external_link'
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  ]"
                >
                  🔗 Tempel Link Drive
                </button>
                <button
                  v-if="rapbsUrl"
                  type="button"
                  @click="applyRapbsTemplate"
                  :class="[
                    'px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left col-span-2 sm:col-span-1',
                    form.tipe_bukti === 'sisarpra_ref'
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-700 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  ]"
                >
                  📊 Tautkan RAPBS
                </button>
              </div>
            </div>

            <!-- Upload or URL -->
            <div v-if="form.tipe_bukti === 'gdrive_file'">
              <DriveUploadField
                v-model="form.url"
                folder="PKKS"
                :allow-pdf="true"
                label="Unggah File PDF / Foto ke Folder PKKS Sekolah"
                placeholder="https://drive.google.com/file/d/... (terisi otomatis setelah upload)"
                hint="Guru, Kepala Sekolah, Petugas, & Admin diperbolehkan mengunggah dokumen PDF maupun foto (maks. 3 MB)."
                @uploaded="onFileUploaded"
              />
            </div>

            <div v-else class="space-y-2">
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300">
                URL Link Google Drive / Dokumen Online *
              </label>
              <input
                type="url"
                v-model="form.url"
                required
                placeholder="https://drive.google.com/drive/folders/... atau https://docs.google.com/..."
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              <DrivePreviewCard v-if="form.url" :url="form.url" :title="form.judul_bukti || 'Pratinjau Link'" compact />
            </div>

            <!-- Peringatan penting akses sharing Google Drive eksternal -->
            <div
              v-if="isDriveManualWarningVisible"
              class="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2"
            >
              <span class="text-sm leading-none mt-0.5">⚠️</span>
              <div>
                <strong>Penting agar Pengawas bisa membuka link manual:</strong> Pastikan setelan berbagi Google Drive sudah diubah menjadi <em>"Siapa saja yang memiliki link (Pelihat / Viewer)"</em>, jangan dibiarkan <em>Restricted</em>.
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Judul / Nama Dokumen Bukti *
              </label>
              <input
                type="text"
                v-model="form.judul_bukti"
                required
                placeholder="Contoh: SK Tim Pengembang Kurikulum & Notula Rapat KSP 2026"
                class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Keterangan Tambahan (Opsional)
              </label>
              <textarea
                v-model="form.catatan"
                rows="2"
                placeholder="Catatan lokasi berkas fisik di ordner atau keterangan halaman..."
                class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              ></textarea>
            </div>

            <div
              v-if="errorMsg"
              class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              ⚠️ {{ errorMsg }}
            </div>

            <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                @click="emit('close')"
                class="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                :disabled="saving"
                class="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/25 disabled:opacity-60"
              >
                {{ saving ? 'Menyimpan...' : form.id ? 'Simpan Perubahan' : 'Simpan Bukti' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </ClientOnly>
</template>
