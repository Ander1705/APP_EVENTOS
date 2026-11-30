export function createDebouncer<T>(fn: (value: T) => void, delay: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: T | undefined;
  let hasPending = false;

  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  return {
    push(value: T) {
      clear();
      pending = value;
      hasPending = true;
      timer = setTimeout(() => {
        timer = null;
        if (!hasPending) return;
        const valueToSave = pending as T;
        pending = undefined;
        hasPending = false;
        fn(valueToSave);
      }, delay);
    },
    flush() {
      clear();
      if (!hasPending) return;
      const valueToSave = pending as T;
      pending = undefined;
      hasPending = false;
      fn(valueToSave);
    },
    cancel() {
      clear();
      pending = undefined;
      hasPending = false;
    },
  };
}
