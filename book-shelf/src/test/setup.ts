import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom replaces AbortController/AbortSignal with its own classes, and Node's
// Request only accepts its own signal. RTK Query passes jsdom's signal, so the
// request would throw before reaching fetch. The tests never cancel requests,
// so the signal is dropped.
const NativeRequest = globalThis.Request;

class TestRequest extends NativeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(input, init ? { ...init, signal: undefined } : init);
  }
}
globalThis.Request = TestRequest;

// Testing Library does not clean up on its own without globals enabled
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});
