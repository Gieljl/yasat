import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACTIVATE_TIMEOUT,
  applyUpdate,
  UPDATE_CHECK_INTERVAL,
  watchForUpdates,
} from './serviceWorkerRegistration';

class FakeWorker extends EventTarget {
  state = 'installing';
  postMessage = vi.fn();
}

class FakeRegistration extends EventTarget {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  active: FakeWorker | null = new FakeWorker();
  update = vi.fn(() => Promise.resolve());

  /** Runs a new worker through updatefound and installed. */
  install() {
    const worker = new FakeWorker();
    this.installing = worker;
    this.dispatchEvent(new Event('updatefound'));
    this.installing = null;
    this.waiting = worker;
    worker.state = 'installed';
    worker.dispatchEvent(new Event('statechange'));
  }
}

const asReal = (r: FakeRegistration) => r as unknown as ServiceWorkerRegistration;

let container: EventTarget & { controller: unknown };
let registration: FakeRegistration;
let stop: (() => void) | undefined;
let visibility: string;

beforeEach(() => {
  vi.useFakeTimers();
  container = Object.assign(new EventTarget(), { controller: {} as unknown });
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true });
  visibility = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(
    () => visibility as DocumentVisibilityState
  );
  registration = new FakeRegistration();
});

afterEach(() => {
  stop?.();
  stop = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('watchForUpdates', () => {
  const watch = () => {
    const onUpdate = vi.fn();
    stop = watchForUpdates(asReal(registration), { onUpdate });
    return onUpdate;
  };

  it('reports a version that was already waiting', () => {
    registration.waiting = new FakeWorker();
    expect(watch()).toHaveBeenCalled();
  });

  it('reports a version that installs while the app is open', () => {
    const onUpdate = watch();
    expect(onUpdate).not.toHaveBeenCalled();
    registration.install();
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('stays quiet on the first install', () => {
    registration.active = null;
    container.controller = null;
    const onUpdate = watch();
    registration.install();
    container.dispatchEvent(new Event('controllerchange'));
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('reports a version activated from another tab', () => {
    const onUpdate = watch();
    container.dispatchEvent(new Event('controllerchange'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('checks on start, on return to the app and on a timer, only while visible', () => {
    watch();
    expect(registration.update).toHaveBeenCalledTimes(1);
    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(UPDATE_CHECK_INTERVAL);
    expect(registration.update).toHaveBeenCalledTimes(1);
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(registration.update).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(UPDATE_CHECK_INTERVAL);
    expect(registration.update).toHaveBeenCalledTimes(3);
  });
});

describe('applyUpdate', () => {
  it('reloads once, only after the new worker has taken over', () => {
    const reload = vi.fn();
    registration.waiting = new FakeWorker();
    applyUpdate(asReal(registration), reload);
    expect(registration.waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(reload).not.toHaveBeenCalled();
    container.dispatchEvent(new Event('controllerchange'));
    vi.advanceTimersByTime(ACTIVATE_TIMEOUT);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads at once when another tab already activated the new version', () => {
    const reload = vi.fn();
    applyUpdate(asReal(registration), reload);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
