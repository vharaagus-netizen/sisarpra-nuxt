<script setup>
const props = defineProps({
  show: { type: Boolean, default: false },
  summaryData: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  initialFocus: { type: String, default: 'sarpra_all' }
})

const emit = defineEmits(['close'])

const activeSubTab = ref('overview')

watch(
  () => [props.show, props.initialFocus],
  () => {
    if (!props.show) return
    if (props.initialFocus === 'damages') activeSubTab.value = 'damages'
    else if (props.initialFocus === 'books') activeSubTab.value = 'books'
    else if (props.initialFocus === 'rapbs' || props.initialFocus === 'procurements') activeSubTab.value = 'procurements'
    else activeSubTab.value = 'overview'
  }
)

const ov = computed(() => props.summaryData?.overview || {})
const samples = computed(() => props.summaryData?.samples || {})
</script>

<template>
  <ClientOnly>
    <Teleport to="body">
      <div
        v-if="show"
        class="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm print:hidden"
        @click.self="emit('close')"
      >
        <div class="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
          <!-- Header -->
          <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-orange-50/90 to-amber-50/70 dark:from-slate-900 dark:to-slate-900">
            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                Pratinjau Bukti Terintegrasi • Read-Only
              </div>
              <h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Rekap Bukti Sarana & Prasarana (SISARPRA)
              </h3>
            </div>
            <button
              type="button"
              @click="emit('close')"
              class="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-base"
            >
              ✕
            </button>
          </div>

          <!-- Sub Navigation -->
          <div class="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 bg-slate-50/70 dark:bg-slate-950/40">
            <button
              v-for="tab in [
                { id: 'overview', label: '📊 Ringkasan & Lab' },
                { id: 'procurements', label: '📋 Pengadaan & RAPBS' },
                { id: 'damages', label: '🛠️ Perbaikan Kerusakan' },
                { id: 'books', label: '📚 Buku BOS & BAST' },
                { id: 'disposals', label: '🔥 Pemusnahan Aset' }
              ]"
              :key="tab.id"
              type="button"
              @click="activeSubTab = tab.id"
              :class="[
                'px-3 py-1.5 rounded-xl text-xs font-bold transition-all',
                activeSubTab === tab.id
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              ]"
            >
              {{ tab.label }}
            </button>
          </div>

          <!-- Content -->
          <div class="p-6 overflow-y-auto space-y-5 text-xs">
            <div v-if="loading" class="py-12 text-center text-slate-500">
              Memuat data ringkasan SISARPRA...
            </div>

            <template v-else>
              <!-- Overview & Lab -->
              <div v-if="activeSubTab === 'overview'" class="space-y-4">
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div class="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900">
                    <div class="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">Ruangan Sekolah</div>
                    <div class="text-2xl font-black text-slate-900 dark:text-white mt-1">{{ ov.rooms?.total || 0 }}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">{{ ov.rooms?.available || 0 }} ruangan siap pakai</div>
                  </div>
                  <div class="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900">
                    <div class="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Barang & Aset</div>
                    <div class="text-2xl font-black text-slate-900 dark:text-white mt-1">{{ ov.items?.totalUnit || 0 }} unit</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">{{ ov.items?.totalJenis || 0 }} jenis ({{ ov.items?.kondisiBaikJenis || 0 }} kondisi baik)</div>
                  </div>
                  <div class="p-4 rounded-2xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-900">
                    <div class="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">Inventaris 4 Lab</div>
                    <div class="text-2xl font-black text-slate-900 dark:text-white mt-1">{{ ov.lab?.totalAlatBahan || 0 }}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">{{ ov.lab?.usageLogs || 0 }} praktik • {{ ov.lab?.maintenanceLogs || 0 }} perawatan</div>
                  </div>
                  <div class="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900">
                    <div class="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">Buku & BAST BOS</div>
                    <div class="text-2xl font-black text-slate-900 dark:text-white mt-1">{{ ov.books?.totalEksemplar || 0 }} eks</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">{{ ov.books?.totalJudul || 0 }} judul • {{ ov.books?.totalBast || 0 }} BAST</div>
                  </div>
                </div>

                <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div class="font-bold text-slate-900 dark:text-white">Transparansi Anggaran Sekolah (RAPBS)</div>
                    <div class="text-slate-500 dark:text-slate-400 mt-0.5">
                      Tautan langsung ke spreadsheet RAPBS SMA Nusaputera untuk verifikasi perencanaan & akuntabilitas.
                    </div>
                  </div>
                  <a
                    v-if="summaryData?.rapbsUrl"
                    :href="summaryData.rapbsUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs whitespace-nowrap text-center"
                  >
                    📊 Buka Google Sheets RAPBS ↗
                  </a>
                </div>
              </div>

              <!-- Procurements & RAPBS -->
              <div v-else-if="activeSubTab === 'procurements'" class="space-y-4">
                <div class="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div class="font-bold text-emerald-800 dark:text-emerald-300">
                      Usulan Pengadaan: {{ ov.procurements?.approvedOrDone || 0 }} disetujui/terealisasi dari {{ ov.procurements?.total || 0 }} usulan
                    </div>
                  </div>
                  <a
                    v-if="summaryData?.rapbsUrl"
                    :href="summaryData.rapbsUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                  >
                    📊 Buka RAPBS Sekolah ↗
                  </a>
                </div>

                <div class="space-y-2.5">
                  <div
                    v-for="p in samples.procurements || []"
                    :key="p.id"
                    class="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
                  >
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span class="font-mono text-[10px] text-slate-400 mr-2">{{ p.nomor_pengajuan || '-' }}</span>
                        <span class="font-bold text-slate-900 dark:text-white">{{ p.nama_barang }}</span>
                        <span class="text-slate-500 ml-1">({{ p.jumlah }} {{ p.satuan }})</span>
                      </div>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {{ p.status }}
                      </span>
                    </div>
                    <DrivePreviewCard v-if="p.link_dokumentasi" :url="p.link_dokumentasi" :title="`Nota / Bukti ${p.nama_barang}`" compact />
                  </div>
                  <div v-if="!samples.procurements?.length" class="text-center py-8 text-slate-400">Belum ada data usulan pengadaan.</div>
                </div>
              </div>

              <!-- Damages -->
              <div v-else-if="activeSubTab === 'damages'" class="space-y-3">
                <div class="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 font-bold text-rose-800 dark:text-rose-300">
                  Total Laporan Kerusakan: {{ ov.damages?.total || 0 }} • Selesai Diperbaiki: {{ ov.damages?.selesai || 0 }}
                </div>
                <div
                  v-for="d in samples.damages || []"
                  :key="d.id"
                  class="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span class="font-mono text-[10px] text-slate-400 mr-2">{{ d.nomor_laporan }}</span>
                      <span class="font-bold text-slate-900 dark:text-white">{{ d.judul_kerusakan }}</span>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {{ d.status }}
                    </span>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <DrivePreviewCard v-if="d.foto_sebelum" :url="d.foto_sebelum" title="Foto Sebelum Perbaikan" compact />
                    <DrivePreviewCard v-if="d.foto_sesudah" :url="d.foto_sesudah" title="Foto Sesudah Perbaikan" compact />
                  </div>
                </div>
                <div v-if="!samples.damages?.length" class="text-center py-8 text-slate-400">Belum ada laporan kerusakan.</div>
              </div>

              <!-- Books & BAST -->
              <div v-else-if="activeSubTab === 'books'" class="space-y-3">
                <div class="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 font-bold text-orange-800 dark:text-orange-300">
                  Total Judul Buku: {{ ov.books?.totalJudul || 0 }} ({{ ov.books?.totalEksemplar || 0 }} eksemplar) • Arsip BAST: {{ ov.books?.totalBast || 0 }} dokumen
                </div>
                <div
                  v-for="b in samples.bookHandovers || []"
                  :key="b.id"
                  class="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span class="font-mono text-[10px] text-slate-400 mr-2">{{ b.nomor_surat }}</span>
                      <span class="font-bold text-slate-900 dark:text-white">{{ b.judul_acara }}</span>
                    </div>
                    <span class="text-[11px] text-slate-500">{{ b._count?.items || 0 }} item buku</span>
                  </div>
                  <DrivePreviewCard v-if="b.file_bast_signed" :url="b.file_bast_signed" :title="`Scan BAST ${b.nomor_surat}`" compact />
                </div>
                <div v-if="!samples.bookHandovers?.length" class="text-center py-8 text-slate-400">Belum ada arsip BAST serah terima buku.</div>
              </div>

              <!-- Disposals -->
              <div v-else-if="activeSubTab === 'disposals'" class="space-y-3">
                <div class="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200">
                  Total Pengajuan Pemusnahan: {{ ov.disposals?.total || 0 }} • Selesai Dimusnahkan: {{ ov.disposals?.selesai || 0 }}
                </div>
                <div
                  v-for="dp in samples.disposals || []"
                  :key="dp.id"
                  class="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span class="font-mono text-[10px] text-slate-400 mr-2">{{ dp.nomor_surat }}</span>
                      <span class="font-bold text-slate-900 dark:text-white">{{ dp.judul_acara }}</span>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {{ dp.status }} ({{ dp._count?.items || 0 }} item)
                    </span>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <DrivePreviewCard v-if="dp.foto_sebelum" :url="dp.foto_sebelum" title="Foto Sebelum" compact />
                    <DrivePreviewCard v-if="dp.foto_pemusnahan" :url="dp.foto_pemusnahan" title="Foto Pemusnahan" compact />
                    <DrivePreviewCard v-if="dp.file_bast_signed" :url="dp.file_bast_signed" title="Scan BA Bertanda Tangan" compact />
                  </div>
                </div>
                <div v-if="!samples.disposals?.length" class="text-center py-8 text-slate-400">Belum ada data pemusnahan barang.</div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </ClientOnly>
</template>
