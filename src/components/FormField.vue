<script setup>
defineProps({ id: { type: String, required: true }, label: { type: String, required: true },
  maxlength: { type: Number, default: 120 }, type: { type: String, default: 'text' },
  autocomplete: { type: String, default: 'off' } });
const model = defineModel({ type: String, default: '' });
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <input :id="id" v-model.trim="model" :name="id" :type="type" :maxlength="maxlength"
      :autocomplete="autocomplete" required />
  </div>
</template>
