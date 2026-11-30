import { createDebouncer } from '../debounce';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

describe('createDebouncer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('guarda el último valor al vencer el plazo', () => {
    const fn = jest.fn();
    const debouncer = createDebouncer(fn, 500);

    debouncer.push('a');
    debouncer.push('ab');
    jest.advanceTimersByTime(499);
    expect(fn).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('ab');
  });

  it('flush guarda inmediatamente y no repite el valor', () => {
    const fn = jest.fn();
    const debouncer = createDebouncer(fn, 500);

    debouncer.push('x');
    debouncer.flush();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('x');
    jest.advanceTimersByTime(1000);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('cancel descarta el valor pendiente', () => {
    const fn = jest.fn();
    const debouncer = createDebouncer(fn, 500);

    debouncer.push('y');
    debouncer.cancel();
    jest.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
  });

  it('flush sin pendiente no llama fn', () => {
    const fn = jest.fn();
    const debouncer = createDebouncer(fn, 500);

    debouncer.flush();
    expect(fn).not.toHaveBeenCalled();
  });
});
