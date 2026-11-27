<script setup>
import { computed, reactive, ref } from 'vue';
import { useManagement } from '../stores/management.js';
import { useTask } from '../composables/useTask.js';
import { api } from '../api.js';
import FormField from '../components/FormField.vue';
import FeedbackMessage from '../components/FeedbackMessage.vue';
import StudentTable from '../components/StudentTable.vue';
const store = useManagement();
const { busy, message, error, run } = useTask();
const query = ref('');
const results = ref(null);
const searchedName = ref('');
const form = reactive({ name: '', id: '', phone: '', zip: '' });
const disabled = computed(() => busy.value || store.loading || !store.ready);
// Derive visible search records from shared state so deleted records cannot linger.
const displayed = computed(() => results.value === null ? store.students
  : store.students.filter((student) => results.value.includes(student._id)));
async function search() {
  if (!query.value.trim()) { error.value = 'Enter a student name to search.'; return; }
  await run(async () => {
    const found = await api(`/students?name=${encodeURIComponent(query.value.trim())}`);
    results.value = found.map((student) => student._id);
    for (const student of found) {
      const index = store.students.findIndex((item) => item._id === student._id);
      if (index < 0) store.students.push(student); else store.students[index] = student;
    }
    searchedName.value = query.value.trim();
  });
}
async function add() {
  await run(async () => {
    await store.addStudent({ ...form });
    Object.assign(form, { name: '', id: '', phone: '', zip: '' });
    results.value = null;
  }, 'Student added successfully.');
}
async function remove(student) {
  if (!window.confirm(`Delete ${student.name} (${student.id}) and their enrollments?`)) return;
  await run(() => store.deleteStudent(student._id), 'Student and related enrollments deleted.');
}
function showAll() { results.value = null; query.value = ''; message.value = ''; error.value = ''; }
</script>

<template>
  <h1>Students</h1>
  <p class="intro">Search student records or add a new student.</p>
  <FeedbackMessage :busy="busy" :error="error" :message="message" />
  <div class="two-columns">
    <section class="panel" aria-labelledby="search-heading">
      <h2 id="search-heading">Search for a Student</h2>
      <form @submit.prevent="search">
        <FormField id="student-search" v-model="query" label="Student Name" />
        <div class="actions"><button :disabled="disabled">Search</button>
          <button type="button" class="secondary" :disabled="disabled" @click="showAll">Show all students</button></div>
      </form>
      <p class="hint">Search by all or part of a name. Matching ignores capitalization.</p>
    </section>
    <section class="panel" aria-labelledby="add-heading">
      <h2 id="add-heading">Add a Student</h2>
      <form @submit.prevent="add">
        <fieldset :disabled="disabled"><legend class="sr-only">New student details</legend>
          <FormField id="student-name" v-model="form.name" label="Name" autocomplete="name" />
          <FormField id="student-id" v-model="form.id" label="ID" :maxlength="40" />
          <FormField id="student-phone" v-model="form.phone" label="Phone" type="tel" :maxlength="40" autocomplete="tel" />
          <FormField id="student-zip" v-model="form.zip" label="Zip" :maxlength="20" autocomplete="postal-code" />
          <button>Add Student</button>
        </fieldset>
      </form>
    </section>
  </div>
  <section class="panel" aria-labelledby="results-heading">
    <h2 id="results-heading">{{ results === null ? 'All Students' : 'Result' }}</h2>
    <p v-if="results !== null" class="hint">Results for “{{ searchedName }}”</p>
    <StudentTable :students="displayed" allow-delete :busy="disabled" @delete="remove"
      :empty-text="store.loading ? 'Loading students…' : results === null ? 'No students yet. Add a student to get started.' : 'No students match your search.'" />
  </section>
</template>
