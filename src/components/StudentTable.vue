<script setup>
defineProps({ students: { type: Array, required: true }, allowDelete: Boolean, busy: Boolean,
  emptyText: { type: String, default: 'No students found.' },
  caption: { type: String, default: 'Student records' } });
defineEmits(['delete']);
</script>

<template>
  <div class="table-scroll" tabindex="0" role="region" :aria-label="caption">
    <table class="student-table">
      <caption class="sr-only">{{ caption }}</caption>
      <thead><tr><th scope="col">Name</th><th scope="col">ID</th><th scope="col">Phone</th>
        <th scope="col">Zip</th><th v-if="allowDelete" scope="col">Action</th></tr></thead>
      <tbody>
        <tr v-for="student in students" :key="student._id">
          <td>{{ student.name }}</td><td>{{ student.id }}</td><td>{{ student.phone }}</td><td>{{ student.zip }}</td>
          <td v-if="allowDelete"><button type="button" class="danger" :disabled="busy"
            :aria-label="`Delete student ${student.name} (${student.id})`" @click="$emit('delete', student)">Delete</button></td>
        </tr>
        <tr v-if="!students.length"><td :colspan="allowDelete ? 5 : 4" class="empty">{{ emptyText }}</td></tr>
      </tbody>
    </table>
  </div>
</template>
