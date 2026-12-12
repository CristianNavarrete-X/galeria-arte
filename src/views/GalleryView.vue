<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useGalleryStore } from '../stores/galleryStore'
import { useImageSearch } from '../composables/useImageSearch'
import SearchBar from '../components/gallery/SearchBar.vue'
import MetadataEditor from '../components/gallery/MetadataEditor.vue'

const store = useGalleryStore()
const { images, albums, selectedAlbum, searchQuery, selectedTag } = storeToRefs(store)
const { availableTags, filteredImages } = useImageSearch(
  images,
  selectedAlbum,
  searchQuery,
  selectedTag
)

const fileInput = ref(null)
const selectedImage = ref(null)
const viewMode = ref('grid')

const editSettings = ref({
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  rotation: 0
})

function resetEditor() {
  editSettings.value = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    grayscale: 0,
    rotation: 0
  }
}

function renderEditedDataUrl(imageSrc, settings) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const radians = (settings.rotation * Math.PI) / 180
      const sin = Math.abs(Math.sin(radians))
      const cos = Math.abs(Math.cos(radians))

      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * cos + img.height * sin)
      canvas.height = Math.round(img.width * sin + img.height * cos)

      const ctx = canvas.getContext('2d')
      ctx.filter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%) grayscale(${settings.grayscale}%)`
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate(radians)
      ctx.drawImage(img, -img.width / 2, -img.height / 2)

      resolve(canvas.toDataURL('image/png'))
    }
    img.onerror = reject
    img.src = imageSrc
  })
}

async function applyCanvasEdits() {
  if (!selectedImage.value) return
  const newSrc = await renderEditedDataUrl(selectedImage.value.src, editSettings.value)
  store.updateImageSrc(selectedImage.value.id, newSrc)
  selectedImage.value.src = newSrc
  resetEditor()
}

async function downloadImage() {
  if (!selectedImage.value) return
  const exportSrc = await renderEditedDataUrl(selectedImage.value.src, editSettings.value)
  const link = document.createElement('a')
  const safeName = (selectedImage.value.title || 'obra').replace(/[^a-z0-9_-]/gi, '_')
  link.download = `${safeName}.png`
  link.href = exportSrc
  link.click()
}

function openFileSelector() {
  fileInput.value?.click()
}

function handleFileChange(event) {
  handleFiles(event.target.files)
  event.target.value = ''
}

function handleDrop(event) {
  handleFiles(event.dataTransfer.files)
}

function handleFiles(files) {
  Array.from(files).forEach((file) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => {
      store.addImage({
        id: Date.now() + Math.random(),
        name: file.name,
        src: e.target.result,
        albumId:
          selectedAlbum.value !== 'all' && selectedAlbum.value !== 'none'
            ? selectedAlbum.value
            : null
      })
    }
    reader.readAsDataURL(file)
  })
}

function createAlbum() {
  const name = prompt('Nombre de la nueva colección:')
  if (!name || !name.trim()) return
  albums.value.push({ id: Date.now(), name: name.trim() })
}

function renameAlbum(album) {
  const name = prompt('Nuevo nombre:', album.name)
  if (name && name.trim()) album.name = name.trim()
}

function deleteAlbum(id) {
  if (!confirm('¿Eliminar esta colección?')) return
  albums.value = albums.value.filter((a) => a.id !== id)
  images.value.forEach((img) => {
    if (img.albumId === id) img.albumId = null
  })
  if (selectedAlbum.value === id) selectedAlbum.value = 'all'
}

function deleteImage(id) {
  if (!confirm('¿Eliminar esta obra de la galería?')) return
  store.removeImage(id)
  if (selectedImage.value?.id === id) closeLightbox()
}

function openLightbox(image) {
  selectedImage.value = image
  resetEditor()
}

function closeLightbox() {
  selectedImage.value = null
}

function navigateImage(direction) {
  const list = filteredImages.value
  if (!list.length || !selectedImage.value) return
  const index = list.findIndex((img) => img.id === selectedImage.value.id)
  const nextIndex = (index + direction + list.length) % list.length
  selectedImage.value = list[nextIndex]
  resetEditor()
}

function handleKeyboard(event) {
  if (!selectedImage.value) return
  if (['INPUT', 'TEXTAREA'].includes(event.target.tagName)) return
  if (event.key === 'Escape') closeLightbox()
  if (event.key === 'ArrowRight') navigateImage(1)
  if (event.key === 'ArrowLeft') navigateImage(-1)
}

onMounted(async () => {
  await store.initStorage()
  window.addEventListener('keydown', handleKeyboard)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyboard)
})
</script>

<template>
  <div class="studio-layout">
    <!-- Barra Lateral de Navegación y Colecciones -->
    <aside class="studio-sidebar">
      <div class="brand">
        <span class="brand-badge">ATELIER</span>
        <h1>Galería de Arte</h1>
        <p>Archivo y curaduría visual</p>
      </div>

      <button class="btn-primary btn-upload-full" @click="openFileSelector">
        + Importar obras
      </button>
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        multiple
        hidden
        @change="handleFileChange"
      />

      <nav class="sidebar-section">
        <div class="sidebar-heading">
          <span>EXPLORAR</span>
        </div>

        <button
          class="nav-item"
          :class="{ active: selectedAlbum === 'all' }"
          @click="selectedAlbum = 'all'"
        >
          <span>Todas las obras</span>
          <span class="count-pill">{{ images.length }}</span>
        </button>

        <button
          class="nav-item"
          :class="{ active: selectedAlbum === 'none' }"
          @click="selectedAlbum = 'none'"
        >
          <span>Sin clasificar</span>
          <span class="count-pill">
            {{ images.filter((i) => i.albumId === null).length }}
          </span>
        </button>
      </nav>

      <nav class="sidebar-section">
        <div class="sidebar-heading">
          <span>COLECCIONES</span>
          <button class="btn-icon-small" title="Nueva colección" @click="createAlbum">+</button>
        </div>

        <div v-if="albums.length === 0" class="sidebar-empty">
          Aún no hay colecciones creadas.
        </div>

        <div v-for="album in albums" :key="album.id" class="album-nav-row">
          <button
            class="nav-item"
            :class="{ active: selectedAlbum === album.id }"
            @click="selectedAlbum = album.id"
          >
            <span class="truncate">{{ album.name }}</span>
            <span class="count-pill">
              {{ images.filter((i) => i.albumId === album.id).length }}
            </span>
          </button>
          <div class="album-actions">
            <button class="btn-micro" title="Renombrar" @click="renameAlbum(album)">Editar</button>
            <button class="btn-micro danger" title="Eliminar" @click="deleteAlbum(album.id)">
              ×
            </button>
          </div>
        </div>
      </nav>
    </aside>

    <!-- Lienzo Principal -->
    <main class="studio-main" @dragover.prevent @drop.prevent="handleDrop">
      <header class="topbar">
        <div class="topbar-search">
          <SearchBar
            v-model="searchQuery"
            v-model:selected-tag="selectedTag"
            :available-tags="availableTags"
          />
        </div>

        <div class="view-switcher">
          <button
            class="switch-btn"
            :class="{ active: viewMode === 'grid' }"
            @click="viewMode = 'grid'"
          >
            Exhibición
          </button>
          <button
            class="switch-btn"
            :class="{ active: viewMode === 'compact' }"
            @click="viewMode = 'compact'"
          >
            Mosaico
          </button>
        </div>
      </header>

      <section class="gallery-stage">
        <div v-if="filteredImages.length === 0" class="empty-stage">
          <div class="empty-frame">
            <h3>Tu lienzo está listo</h3>
            <p>Arrastra archivos aquí o utiliza el botón "Importar obras" del panel izquierdo.</p>
            <button class="btn-secondary" @click="openFileSelector">Seleccionar archivos</button>
          </div>
        </div>

        <div v-else class="artwork-grid" :class="{ compact: viewMode === 'compact' }">
          <article v-for="image in filteredImages" :key="image.id" class="artwork-card">
            <div class="artwork-media" @click="openLightbox(image)">
              <img :src="image.src" :alt="image.title" />
              <div class="artwork-overlay">
                <span>Inspeccionar obra</span>
              </div>
            </div>

            <div class="artwork-meta">
              <div class="artwork-title-row">
                <h3>{{ image.title }}</h3>
                <button
                  class="btn-delete-card"
                  title="Eliminar obra"
                  @click.stop="deleteImage(image.id)"
                >
                  Eliminar
                </button>
              </div>

              <p v-if="image.description" class="artwork-desc">{{ image.description }}</p>

              <div v-if="image.tags?.length" class="tag-list">
                <span v-for="tag in image.tags" :key="tag" class="tag-pill">#{{ tag }}</span>
              </div>

              <select v-model="image.albumId" class="album-select">
                <option :value="null">Sin colección</option>
                <option v-for="album in albums" :key="album.id" :value="album.id">
                  {{ album.name }}
                </option>
              </select>
            </div>
          </article>
        </div>
      </section>
    </main>

    <!-- Lightbox de Inspección y Edición -->
    <div v-if="selectedImage" class="lightbox" @click.self="closeLightbox">
      <button class="close" @click="closeLightbox">✕</button>
      <button class="previous" @click="navigateImage(-1)">❮</button>

      <div class="lightbox-content">
        <div class="lightbox-preview">
          <img
            :src="selectedImage.src"
            :alt="selectedImage.title"
            :style="{
              filter: `brightness(${editSettings.brightness}%) contrast(${editSettings.contrast}%) saturate(${editSettings.saturation}%) grayscale(${editSettings.grayscale}%)`,
              transform: `rotate(${editSettings.rotation}deg)`
            }"
          />
        </div>

        <aside class="lightbox-sidebar">
          <MetadataEditor
            :image="selectedImage"
            @save="(payload) => store.updateImageMetadata(payload.id, payload)"
          />

          <div class="editor">
            <h4>Laboratorio de imagen</h4>
            <label>
              <span>Brillo <strong>{{ editSettings.brightness }}%</strong></span>
              <input v-model.number="editSettings.brightness" type="range" min="0" max="200" />
            </label>
            <label>
              <span>Contraste <strong>{{ editSettings.contrast }}%</strong></span>
              <input v-model.number="editSettings.contrast" type="range" min="0" max="200" />
            </label>
            <label>
              <span>Saturación <strong>{{ editSettings.saturation }}%</strong></span>
              <input v-model.number="editSettings.saturation" type="range" min="0" max="200" />
            </label>
            <label>
              <span>Escala de grises <strong>{{ editSettings.grayscale }}%</strong></span>
              <input v-model.number="editSettings.grayscale" type="range" min="0" max="100" />
            </label>
            <label>
              <span>Rotación <strong>{{ editSettings.rotation }}°</strong></span>
              <input v-model.number="editSettings.rotation" type="range" min="0" max="360" />
            </label>

            <button class="btn-primary" @click="applyCanvasEdits">Guardar edición</button>
            <button class="btn-secondary" @click="downloadImage">Descargar PNG</button>
            <button class="btn-secondary" @click="resetEditor">Restaurar valores</button>
          </div>
        </aside>
      </div>

      <button class="next" @click="navigateImage(1)">❯</button>
    </div>
  </div>
</template>