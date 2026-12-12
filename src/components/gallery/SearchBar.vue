<script setup>
defineProps({
  modelValue: { type: String, default: '' },
  selectedTag: { type: String, default: '' },
  availableTags: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:modelValue', 'update:selectedTag'])
</script>

<template>
  <div class="search-bar">
    <div class="search-input-wrap">
      <input
        type="text"
        :value="modelValue"
        placeholder="Buscar por título, descripción o etiqueta..."
        class="input-field"
        @input="emit('update:modelValue', $event.target.value)"
      />
      <button
        v-if="modelValue"
        type="button"
        class="btn-clear"
        @click="emit('update:modelValue', '')"
      >
        ✕
      </button>
    </div>

    <div v-if="availableTags.length" class="tag-filters">
      <button
        type="button"
        class="tag-chip"
        :class="{ active: !selectedTag }"
        @click="emit('update:selectedTag', '')"
      >
        Todas
      </button>
      <button
        v-for="tag in availableTags"
        :key="tag"
        type="button"
        class="tag-chip"
        :class="{ active: selectedTag === tag }"
        @click="emit('update:selectedTag', selectedTag === tag ? '' : tag)"
      >
        #{{ tag }}
      </button>
    </div>
  </div>
</template>