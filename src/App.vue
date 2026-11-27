<script setup>
import { onMounted } from 'vue';
import { RouterLink, RouterView } from 'vue-router';
import { useManagement } from './stores/management.js';
const store = useManagement();
onMounted(() => store.refresh());
</script>

<template>
  <a href="#main" class="skip-link">Skip to content</a>
  <header class="site-header">
    <div class="brand">Student Management <span>CIS 3339 · Homework 1</span></div>
    <nav aria-label="Main navigation">
      <RouterLink to="/students">Students</RouterLink>
      <RouterLink to="/courses">Courses</RouterLink>
      <RouterLink to="/enrollments">Enrollments</RouterLink>
    </nav>
  </header>
  <main id="main" tabindex="-1">
    <div class="overview">
      <p>{{ store.studentCount }} {{ store.studentCount === 1 ? 'student' : 'students' }} <span aria-hidden="true">·</span> {{ store.courseCount }} {{ store.courseCount === 1 ? 'course' : 'courses' }}</p>
      <button type="button" class="secondary" :disabled="store.loading" @click="store.refresh()">Refresh data</button>
    </div>
    <p v-if="store.loading" role="status">Loading students and courses…</p>
    <p v-if="store.loadError" role="alert" class="error">{{ store.loadError }} Use Refresh data to retry.</p>
    <RouterView />
  </main>
  <footer>Student, course, and enrollment records are saved in your local MongoDB database.</footer>
</template>
