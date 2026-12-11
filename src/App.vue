<script setup>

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

function openLightbox(image) {
  selectedImage.value = image
  resetEditor()
}

function closeLightbox() {
  selectedImage.value = null
}

function navigateImage(direction) {
  const list = filteredImages()
  const index = list.findIndex(
    image => image.id === selectedImage.value.id
  )

  const nextIndex = (index + direction + list.length) % list.length

  selectedImage.value = list[nextIndex]
  resetEditor()
}

function handleKeyboard(event) {
  if (!selectedImage.value) return

  if (event.key === 'Escape') closeLightbox()
  if (event.key === 'ArrowRight') navigateImage(1)
  if (event.key === 'ArrowLeft') navigateImage(-1)
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyboard)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyboard)
})

import { ref, onMounted, onUnmounted } from 'vue'

const images = ref([])
const albums = ref([])
const fileInput = ref(null)
const selectedAlbum = ref('all')

function openFileSelector() {
  fileInput.value.click()
}

function handleFiles(files) {
  Array.from(files).forEach(file => {
    if (!file.type.startsWith('image/')) return

    const reader = new FileReader()

    reader.onload = (event) => {
      images.value.push({
        id: Date.now() + Math.random(),
        name: file.name,
        src: event.target.result,
        albumId: null
      })
    }

    reader.readAsDataURL(file)
  })
}

async function createEditedImage() {
  if (!selectedImage.value) return null

  const original = selectedImage.value

  return new Promise((resolve, reject) => {
    const img = new Image()

    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')

      const angle = editSettings.value.rotation * Math.PI / 180

      const width = Math.abs(img.width * Math.cos(angle)) +
                    Math.abs(img.height * Math.sin(angle))

      const height = Math.abs(img.width * Math.sin(angle)) +
                     Math.abs(img.height * Math.cos(angle))

      canvas.width = Math.ceil(width)
      canvas.height = Math.ceil(height)

      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate(angle)

      ctx.filter = `
        brightness(${editSettings.value.brightness}%)
        contrast(${editSettings.value.contrast}%)
        saturate(${editSettings.value.saturation}%)
        grayscale(${editSettings.value.grayscale}%)
      `

      ctx.drawImage(img, -img.width / 2, -img.height / 2)

      resolve(canvas.toDataURL('image/png'))
    }

    img.onerror = () => reject(new Error('No se pudo editar la imagen'))

    img.src = original.src
  })
}

async function saveEditedImage() {
  try {
    const original = selectedImage.value
    const editedSrc = await createEditedImage()

    if (!editedSrc) return

    
images.value.push({
  id: Date.now() + Math.random(),
  name: 'editada-' + original.name + '.png',
  src: editedSrc,
  albumId: original.albumId ?? null
})

alert('¡Imagen editada guardada en la galería!')
} catch (error) {
  alert('No se pudo guardar la imagen.')
}
}

   
function handleDrop(event) {

async function saveEditedImage() {
  try {
    const original = selectedImage.value
    const editedSrc = await createEditedImage()

    if (!editedSrc) return

    images.value.push({
      id: Date.now() + Math.random(),
      name: 'editada-' + original.name + '.png',
      src: editedSrc,
      albumId: original.albumId ?? null
    })

    alert('¡Imagen editada guardada en la galería!')
  } catch (error) {
    alert('No se pudo guardar la imagen.')
  }
}

async function downloadEditedImage() {
  try {
    const editedSrc = await createEditedImage()

    if (!editedSrc) return

    const link = document.createElement('a')
    link.href = editedSrc
    link.download = 'imagen-editada.png'
    link.click()
  } catch (error) {
    alert('No se pudo descargar la imagen.')
  }
}

  handleFiles(event.dataTransfer.files)
}

function createAlbum() {
  const name = prompt('Nombre del nuevo álbum:')

  if (!name || !name.trim()) return

  albums.value.push({
    id: Date.now(),
    name: name.trim()
  })
}

function renameAlbum(album) {
  const name = prompt('Nuevo nombre:', album.name)

  if (name && name.trim()) {
    album.name = name.trim()
  }
}

function deleteAlbum(id) {
  if (!confirm('¿Eliminar este álbum?')) return

  albums.value = albums.value.filter(a => a.id !== id)

  images.value.forEach(image => {
    if (image.albumId === id) {
      image.albumId = null
    }
  })

  if (selectedAlbum.value === id) {
    selectedAlbum.value = 'all'
  }
}

function filteredImages() {
  if (selectedAlbum.value === 'all') {
    return images.value
  }

  if (selectedAlbum.value === 'none') {
    return images.value.filter(i => i.albumId === null)
  }

  return images.value.filter(
    i => i.albumId === selectedAlbum.value
  )
}
</script>

<template>
  <div class="app">

    <header class="header">
      <h1>🎨 Galería de Arte</h1>
      <p>Organiza, visualiza y edita tus imágenes</p>
    </header>

    <main class="container">

      <section class="toolbar">
        <h2>Mis imágenes ({{ images.length }})</h2>

        <button @click="openFileSelector">
          + Subir imagen
        </button>

        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          multiple
          hidden
          @change="handleFileChange"
        />
      </section>

      <section class="albums">
        <div class="album-header">
          <h2>📁 Mis álbumes</h2>
          <button @click="createAlbum">
            + Crear álbum
          </button>
        </div>

        <div class="album-list">
          <button
            :class="{ active: selectedAlbum === 'all' }"
            @click="selectedAlbum = 'all'"
          >
            Todas las imágenes
          </button>

          <button
            :class="{ active: selectedAlbum === 'none' }"
            @click="selectedAlbum = 'none'"
          >
            Sin álbum
          </button>

          <div
            v-for="album in albums"
            :key="album.id"
            class="album-item"
          >
            <button
              :class="{ active: selectedAlbum === album.id }"
              @click="selectedAlbum = album.id"
            >
              📂 {{ album.name }}
            </button>

            <button @click="renameAlbum(album)">✏️</button>
            <button @click="deleteAlbum(album.id)">🗑️</button>
          </div>
        </div>
      </section>

      <section
        class="gallery"
        @dragover.prevent
        @drop.prevent="handleDrop"
      >

        <div v-if="filteredImages().length === 0" class="empty">
          <h3>📁 No hay imágenes</h3>
          <p>Sube imágenes o selecciona otro álbum.</p>
        </div>

        <div v-else class="image-grid">

          <div
            v-for="image in filteredImages()"
            :key="image.id"
            class="image-card"
          >
            <img
           :src="image.src"
           :alt="image.name"
            @click="openLightbox(image)"
            />

            <p>{{ image.name }}</p>

            <select v-model="image.albumId">
              <option :value="null">Sin álbum</option>

              <option
                v-for="album in albums"
                :key="album.id"
                :value="album.id"
              >
                {{ album.name }}
              </option>
            </select>
          </div>

        </div>
      </section>

    </main>
  </div>

<div
  v-if="selectedImage"
  class="lightbox"
  @click.self="closeLightbox"
  @keydown.window="handleKeyboard"
>
  <button class="close" @click="closeLightbox">✕</button>

  <button class="previous" @click="navigateImage(-1)">❮</button>

  <div class="lightbox-content">
    <img
  :src="selectedImage.src"
  :style="{
    filter: `brightness(${editSettings.brightness}%) contrast(${editSettings.contrast}%) saturate(${editSettings.saturation}%) grayscale(${editSettings.grayscale}%)`,
    transform: `rotate(${editSettings.rotation}deg)`
  }"
   />

<p>{{ selectedImage.name }}</p>

   <div class="editor">
  <h3>🎨 Editor de imágenes</h3>

  <label>
    Brillo: {{ editSettings.brightness }}%
    <input type="range" min="0" max="200"
      v-model.number="editSettings.brightness" />
  </label>

  <label>
    Contraste: {{ editSettings.contrast }}%
    <input type="range" min="0" max="200"
      v-model.number="editSettings.contrast" />
  </label>

  <label>
    Saturación: {{ editSettings.saturation }}%
    <input type="range" min="0" max="200"
      v-model.number="editSettings.saturation" />
  </label>

  <label>
    Escala de grises: {{ editSettings.grayscale }}%
    <input type="range" min="0" max="100"
      v-model.number="editSettings.grayscale" />
  </label>

  <label>
    Rotación: {{ editSettings.rotation }}°
    <input type="range" min="0" max="360"
      v-model.number="editSettings.rotation" />
  </label>

  <button @click="resetEditor">
    Restaurar ajustes
  </button>
</div>

<button @click="saveEditedImage">
  💾 Guardar imagen editada
</button>

<button @click="downloadEditedImage">
  ⬇️ Descargar imagen
</button>
</div>

  
  <button class="next" @click="navigateImage(1)">
    ❯
  </button>

</div>

</template>
