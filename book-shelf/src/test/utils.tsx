import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { vi } from "vitest";
import { makeStore } from "@/store/store";

export type FakeResponse = { status?: number; body?: unknown };
export type RouteHandler = (request: Request) => FakeResponse | Promise<FakeResponse>;

// Replaces global fetch. RTK Query calls fetch with a Request object, so the
// handler routes on method and URL and returns a JSON body and status.
export function stubFetch(handler: RouteHandler) {
  const fake = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(String(input), init);
    const { status = 200, body } = await handler(request);
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fake);
  return fake;
}

// Renders with a fresh store, the same way the app's StoreProvider does
export function renderWithStore(ui: ReactElement) {
  const store = makeStore();
  const utils = render(<Provider store={store}>{ui}</Provider>);
  return { store, ...utils };
}
