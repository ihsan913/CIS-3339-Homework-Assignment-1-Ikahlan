import { ref } from 'vue';

export function useTask() {
  const busy = ref(false);
  const message = ref('');
  const error = ref('');
  async function run(operation, success = '') {
    if (busy.value) return;
    busy.value = true;
    message.value = '';
    error.value = '';
    try {
      await operation();
      message.value = success;
    } catch (failure) {
      error.value = failure.message;
    } finally {
      busy.value = false;
    }
  }
  return { busy, message, error, run };
}
