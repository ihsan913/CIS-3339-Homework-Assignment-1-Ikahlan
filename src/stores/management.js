import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { api, post } from '../api.js';

export const useManagement = defineStore('management', () => {
  const students = ref([]);
  const courses = ref([]);
  const loading = ref(false);
  const loadError = ref('');
  const ready = ref(false);
  const studentCount = computed(() => students.value.length);
  const courseCount = computed(() => courses.value.length);
  async function refresh() {
    loading.value = true;
    loadError.value = '';
    try {
      const [newStudents, newCourses] = await Promise.all([api('/students'), api('/courses')]);
      students.value = newStudents;
      courses.value = newCourses;
      ready.value = true;
    } catch (error) {
      loadError.value = error.message;
    } finally {
      loading.value = false;
    }
  }
  async function addStudent(values) {
    const student = await post('/students', values);
    students.value = [...students.value, student].sort((a, b) => a.name.localeCompare(b.name));
    return student;
  }
  async function deleteStudent(id) {
    await api(`/students/${id}`, { method: 'DELETE' });
    students.value = students.value.filter((student) => student._id !== id);
  }
  async function addCourse(values) {
    const course = await post('/courses', values);
    courses.value = [...courses.value, course].sort((a, b) => a.id.localeCompare(b.id));
  }
  async function deleteCourse(id) {
    await api(`/courses/${id}`, { method: 'DELETE' });
    courses.value = courses.value.filter((course) => course._id !== id);
  }
  return { students, courses, loading, loadError, ready, studentCount, courseCount, refresh,
    addStudent, deleteStudent, addCourse, deleteCourse };
});
