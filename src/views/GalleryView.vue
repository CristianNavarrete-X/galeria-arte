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
        albumId: selectedAlbum.value !== 'all' && selectedAlbum.value !== 'none'
          ? selectedAlbum.value
          : null
      })
    }
    reader.readAsDataURL(file)
  })
}

function createAlbum() {
  const name = prompt('Nombre del nuevo álbum:')
  if (!name || !name.trim()) return
  albums.value.push({ id: Date.now(), name: name.trim() })
}

function renameAlbum(album) {
  const name = prompt('Nuevo nombre:', album.name)
  if (name && name.trim()) album.name = name.trim()
}

function deleteAlbum(id) {
  if (!confirm('¿Eliminar este álbum?')) return
  albums.value = albums.value.filter((a) => a.id !== id)
  images.value.forEach((img) => {
    if (img.albumId === id) img.albumId = null
  })
  if (selectedAlbum.value === id) selectedAlbum.value = 'all'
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
  <div class="app">
    <header class="header">
      <h1> Galería de Arte</h1>
      <p>Organiza, visualiza y edita tus imágenes</p>
    </header>

    <main class="container">
      <section class="toolbar">
        <h2>Mis imágenes ({{ images.length }})</h2>
        <button class="btn-primary" @click="openFileSelector">+ Subir imagen</button>
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          multiple
          hidden
          @change="handleFileChange"
        />
      </section>

      <SearchBar
        v-model="searchQuery"
        v-model:selected-tag="selectedTag"
        :available-tags="availableTags"
      />

      <section class="albums">
        <div class="album-header">
          <h2> Mis álbumes</h2>
          <button class="btn-secondary" @click="createAlbum">+ Crear álbum</button>
        </div>

        <div class="album-list">
          <button
            class="tag-chip"
            :class="{ active: selectedAlbum === 'all' }"
            @click="selectedAlbum = 'all'"
          >
            Todas las imágenes
          </button>

          <button
            class="tag-chip"
            :class="{ active: selectedAlbum === 'none' }"
            @click="selectedAlbum = 'none'"
          >
            Sin álbum
          </button>

          <div v-for="album in albums" :key="album.id" class="album-item">
            <button
              class="tag-chip"
              :class="{ active: selectedAlbum === album.id }"
              @click="selectedAlbum = album.id"
            >
               {{ album.name }}
            </button>
            <button class="btn-secondary" @click="renameAlbum(album)">✏️</button>
            <button class="btn-secondary" @click="deleteAlbum(album.id)">🗑️</button>
          </div>
        </div>
      </section>

      <section class="gallery" @dragover.prevent @drop.prevent="handleDrop">
        <div v-if="filteredImages.length === 0" class="empty">
          <h3> No hay imágenes</h3>
          <p>Arrastra imágenes aquí, súbelas o cambia los filtros.</p>
        </div>

        <div v-else class="image-grid">
          <article v-for="image in filteredImages" :key="image.id" class="image-card">
            <img :src="image.src" :alt="image.title" @click="openLightbox(image)" />

            <div class="card-body">
              <h3>{{ image.title }}</h3>
              <p v-if="image.description" class="card-desc">{{ image.description }}</p>

              <div v-if="image.tags?.length" class="tag-list">
                <span v-for="tag in image.tags" :key="tag" class="tag-chip">#{{ tag }}</span>
              </div>

              <select v-model="image.albumId" class="input-field">
                <option :value="null">Sin álbum</option>
                <option v-for="album in albums" :key="album.id" :value="album.id">
                  {{ album.name }}
                </option>
              </select>
            </div>
          </article>
        </div>
      </section>
    </main>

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
            <h4> Ajustes rápidos</h4>
            <label>
              Brillo: {{ editSettings.brightness }}%
              <input v-model.number="editSettings.brightness" type="range" min="0" max="200" />
            </label>
            <label>
              Contraste: {{ editSettings.contrast }}%
              <input v-model.number="editSettings.contrast" type="range" min="0" max="200" />
            </label>
            <label>
              Saturación: {{ editSettings.saturation }}%
              <input v-model.number="editSettings.saturation" type="range" min="0" max="200" />
            </label>
            <label>
              Escala de grises: {{ editSettings.grayscale }}%
              <input v-model.number="editSettings.grayscale" type="range" min="0" max="100" />
            </label>
            <label>
              Rotación: {{ editSettings.rotation }}°
              <input v-model.number="editSettings.rotation" type="range" min="0" max="360" />
            </label>
            <button class="btn-secondary" @click="resetEditor">Restaurar ajustes</button>
          </div>
        </aside>
      </div>

      <button class="next" @click="navigateImage(1)">❯</button>
    </div>
  </div>
</template>