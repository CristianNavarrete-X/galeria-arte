<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  image: { type: Object, required: true }
})

const emit = defineEmits(['save'])

const title = ref('')
const description = ref('')
const tags = ref([])
const newTag = ref('')
const savedFeedback = ref(false)

watch(
  () => props.image,
  (img) => {
    if (!img) return
    title.value = img.title || img.name || ''
    description.value = img.description || ''
    tags.value = [...(img.tags || [])]
    newTag.value = ''
  },
  { immediate: true }
)

function addTag() {
  const clean = newTag.value.trim().toLowerCase().replace(/^#/, '')
  if (clean && !tags.value.includes(clean)) {
    tags.value.push(clean)
  }
  newTag.value = ''
}

function removeTag(tagToRemove) {
  tags.value = tags.value.filter((t) => t !== tagToRemove)
}

function handleSave() {
  emit('save', {
    id: props.image.id,
    title: title.value,
    description: description.value,
    tags: tags.value
  })
  savedFeedback.value = true
  setTimeout(() => (savedFeedback.value = false), 1800)
}
</script>

<template>
  <form class="metadata-editor" @submit.prevent="handleSave">
    <h4>Detalles de la obra</h4>

    <label class="form-group">
      <span>Título</span>
      <input v-model="title" type="text" class="input-field" placeholder="Título de la imagen" />
    </label>

    <label class="form-group">
      <span>Descripción</span>
      <textarea
        v-model="description"
        rows="2"
        class="input-field"
        placeholder="Añade una descripción..."
      />
    </label>

    <div class="form-group">
      <span>Etiquetas</span>
      <div class="tag-input-row">
        <input
          v-model="newTag"
          type="text"
          class="input-field"
          placeholder="Ej. retrato, óleo..."
          @keydown.enter.prevent="addTag"
        />
        <button type="button" class="btn-secondary" @click="addTag">Añadir</button>
      </div>

      <div v-if="tags.length" class="tag-list">
        <span v-for="tag in tags" :key="tag" class="tag-chip active">
          #{{ tag }}
          <button type="button" class="tag-remove" @click="removeTag(tag)">×</button>
        </span>
      </div>
    </div>

    <button type="submit" class="btn-primary">
      {{ savedFeedback ? '✓ Cambios guardados' : 'Guardar metadatos' }}
    </button>
  </form>
</template>