<script setup>
defineProps({ error: { type: String, default: '' }, message: { type: String, default: '' },
  busy: { type: Boolean, default: false } });
</script>

<template>
  <div class="feedback">
    <p v-if="error" role="alert" class="error">{{ error }}</p>
    <p v-else-if="busy" role="status">Working…</p>
    <p v-else-if="message" role="status" class="success">{{ message }}</p>
  </div>
</template>
