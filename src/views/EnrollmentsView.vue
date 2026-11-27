<script setup>
import { computed, ref, watch } from 'vue';
import { useManagement } from '../stores/management.js';
import { useTask } from '../composables/useTask.js';
import { api, post } from '../api.js';
import FeedbackMessage from '../components/FeedbackMessage.vue';
import StudentTable from '../components/StudentTable.vue';
const store = useManagement();
const { busy, message, error, run } = useTask();
const studentId = ref('');
const courseId = ref('');
const rosterCourseId = ref('');
const roster = ref([]);
const rosterLoaded = ref(false);
const disabled = computed(() => busy.value || store.loading || !store.ready);
const rosterTitle = computed(() => store.courses.find((course) => course._id === rosterCourseId.value)?.name || '');
watch(rosterCourseId, () => { roster.value = []; rosterLoaded.value = false; });
watch(() => store.students, (students) => {
  if (!students.some((student) => student._id === studentId.value)) studentId.value = '';
  roster.value = roster.value.filter((student) => students.some((item) => item._id === student._id));
});
watch(() => store.courses, (courses) => {
  if (!courses.some((course) => course._id === courseId.value)) courseId.value = '';
  if (!courses.some((course) => course._id === rosterCourseId.value)) rosterCourseId.value = '';
});
async function enroll() {
  if (!studentId.value || !courseId.value) { error.value = 'Select a student and a course.'; return; }
  await run(async () => {
    await post('/enrollments', { studentId: studentId.value, courseId: courseId.value });
    if (rosterLoaded.value && rosterCourseId.value === courseId.value) {
      roster.value = await api(`/courses/${rosterCourseId.value}/students`);
    }
  }, 'Student enrolled successfully.');
}
async function listStudents() {
  if (!rosterCourseId.value) { error.value = 'Select a course to view its students.'; return; }
  await run(async () => {
    roster.value = [];
    rosterLoaded.value = false;
    roster.value = await api(`/courses/${rosterCourseId.value}/students`);
    rosterLoaded.value = true;
  });
}
</script>

<template>
  <h1>Enrollments</h1><p class="intro">Enroll students and view the students in each course.</p>
  <FeedbackMessage :busy="busy" :message="message" :error="error" />
  <section class="panel form-panel" aria-labelledby="enroll-heading">
    <h2 id="enroll-heading">Enroll Student in Course</h2>
    <p v-if="!store.loading && (!store.students.length || !store.courses.length)" class="hint">Add at least one student and one course before enrolling.</p>
    <form @submit.prevent="enroll"><fieldset :disabled="disabled"><legend class="sr-only">Enrollment selection</legend>
      <div class="field"><label for="enroll-student">Select Student</label>
        <select id="enroll-student" v-model="studentId" required><option value="" disabled>-- Select Student --</option>
          <option v-for="student in store.students" :key="student._id" :value="student._id">{{ student.name }} ({{ student.id }})</option>
        </select></div>
      <div class="field"><label for="enroll-course">Select Course</label>
        <select id="enroll-course" v-model="courseId" required><option value="" disabled>-- Select Course --</option>
          <option v-for="course in store.courses" :key="course._id" :value="course._id">{{ course.name }} ({{ course.id }})</option>
        </select></div>
      <button :disabled="!studentId || !courseId">Enroll Student</button>
    </fieldset></form>
  </section>
  <section class="panel" aria-labelledby="roster-heading">
    <h2 id="roster-heading">Students in Course</h2>
    <form class="roster-form" @submit.prevent="listStudents">
      <div class="field"><label for="roster-course">Select Course</label>
        <select id="roster-course" v-model="rosterCourseId" required :disabled="disabled"><option value="" disabled>-- Select Course --</option>
          <option v-for="course in store.courses" :key="course._id" :value="course._id">{{ course.name }} ({{ course.id }})</option>
        </select></div>
      <button :disabled="disabled || !rosterCourseId">List Students</button>
    </form>
    <p v-if="rosterLoaded" class="hint">{{ rosterTitle }} · {{ roster.length }} enrolled</p>
    <StudentTable :students="roster" caption="Students enrolled in the selected course"
      :empty-text="!rosterLoaded ? 'Select a course and choose List Students.' : 'No students are enrolled in this course.'" />
  </section>
</template>
