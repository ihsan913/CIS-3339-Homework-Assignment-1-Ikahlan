<script setup>
import { computed, reactive } from 'vue';
import { useManagement } from '../stores/management.js';
import { useTask } from '../composables/useTask.js';
import FormField from '../components/FormField.vue';
import FeedbackMessage from '../components/FeedbackMessage.vue';
const store = useManagement();
const { busy, message, error, run } = useTask();
const form = reactive({ id: '', name: '' });
const disabled = computed(() => busy.value || store.loading || !store.ready);
async function add() {
  await run(async () => { await store.addCourse({ ...form }); Object.assign(form, { id: '', name: '' }); }, 'Course added successfully.');
}
async function remove(course) {
  if (!window.confirm(`Delete ${course.name} (${course.id}) and its enrollments?`)) return;
  await run(() => store.deleteCourse(course._id), 'Course and related enrollments deleted.');
}
</script>

<template>
  <h1>Courses</h1><p class="intro">Create courses and manage the course catalog.</p>
  <FeedbackMessage :busy="busy" :message="message" :error="error" />
  <section class="panel form-panel" aria-labelledby="course-add-heading">
    <h2 id="course-add-heading">Add a Course</h2>
    <form @submit.prevent="add"><fieldset :disabled="disabled"><legend class="sr-only">New course details</legend>
      <FormField id="course-id" v-model="form.id" label="Class ID" :maxlength="40" />
      <FormField id="course-name" v-model="form.name" label="Class Name" :maxlength="160" />
      <button>Add Course</button>
    </fieldset></form>
  </section>
  <section class="panel" aria-labelledby="course-list-heading">
    <div class="section-top"><h2 id="course-list-heading">Courses List</h2>
      <button type="button" class="secondary" :disabled="busy || store.loading" @click="store.refresh()">List Courses</button></div>
    <div class="table-scroll"><table><caption class="sr-only">Available courses</caption>
      <thead><tr><th scope="col">Class ID</th><th scope="col">Class Name</th><th scope="col">Action</th></tr></thead>
      <tbody><tr v-for="course in store.courses" :key="course._id">
        <td>{{ course.id }}</td><td>{{ course.name }}</td><td><button type="button" class="danger"
          :disabled="disabled" :aria-label="`Delete course ${course.id}`" @click="remove(course)">Delete</button></td></tr>
        <tr v-if="!store.courses.length"><td colspan="3" class="empty">{{ store.loading ? 'Loading courses…' : 'No courses yet. Add a course to get started.' }}</td></tr>
      </tbody></table></div>
  </section>
</template>
