import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { storageService } from '../services/storageService'

export const useGalleryStore = defineStore('gallery', () => {
  const images = ref([])
  const albums = ref([])
  const selectedAlbum = ref('all')
  const searchQuery = ref('')
  const selectedTag = ref('')
  const isLoaded = ref(false)

  function normalizeImage(img) {
    return {
      id: img.id ?? Date.now() + Math.random(),
      name: img.name || 'imagen.png',
      src: img.src,
      albumId: img.albumId ?? null,
      title: img.title ?? img.name?.replace(/\.[^/.]+$/, '') ?? 'Sin título',
      description: img.description ?? '',
      tags: Array.isArray(img.tags) ? img.tags : []
    }
  }

  async function initStorage() {
    const [savedImages, savedAlbums] = await Promise.all([
      storageService.getAll('images'),
      storageService.getAll('albums')
    ])
    images.value = savedImages.map(normalizeImage)
    albums.value = savedAlbums
    isLoaded.value = true
  }

  function addImage(rawImage) {
    images.value.push(normalizeImage(rawImage))
  }

  function removeImage(id) {
    images.value = images.value.filter((img) => img.id !== id)
  }

  function updateImageMetadata(id, { title, description, tags }) {
    const target = images.value.find((img) => img.id === id)
    if (!target) return
    target.title = title.trim() || target.name
    target.description = description.trim()
    target.tags = [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))]
  }

  function updateImageSrc(id, newSrc) {
    const target = images.value.find((img) => img.id === id)
    if (!target) return
    target.src = newSrc
  }

  watch(
    images,
    (newImages) => {
      if (isLoaded.value) storageService.saveAll('images', newImages)
    },
    { deep: true }
  )

  watch(
    albums,
    (newAlbums) => {
      if (isLoaded.value) storageService.saveAll('albums', newAlbums)
    },
    { deep: true }
  )

  return {
    images,
    albums,
    selectedAlbum,
    searchQuery,
    selectedTag,
    isLoaded,
    initStorage,
    addImage,
    removeImage,
    updateImageMetadata,
    updateImageSrc
  }
})