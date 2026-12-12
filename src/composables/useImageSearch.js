import { computed } from 'vue'

export function useImageSearch(images, selectedAlbum, searchQuery, selectedTag) {
  const availableTags = computed(() => {
    const tagSet = new Set()
    images.value.forEach((img) => {
      ;(img.tags || []).forEach((tag) => tagSet.add(tag))
    })
    return Array.from(tagSet).sort()
  })

  const filteredImages = computed(() => {
    const query = searchQuery.value.trim().toLowerCase()
    const tag = selectedTag.value.trim().toLowerCase()

    return images.value.filter((img) => {
      const matchesAlbum =
        selectedAlbum.value === 'all'
          ? true
          : selectedAlbum.value === 'none'
            ? img.albumId === null
            : img.albumId === selectedAlbum.value

      if (!matchesAlbum) return false

      if (tag && !(img.tags || []).includes(tag)) {
        return false
      }

      if (!query) return true

      const inTitle = (img.title || img.name || '').toLowerCase().includes(query)
      const inDesc = (img.description || '').toLowerCase().includes(query)
      const inTags = (img.tags || []).some((t) => t.includes(query))

      return inTitle || inDesc || inTags
    })
  })

  return {
    availableTags,
    filteredImages
  }
}