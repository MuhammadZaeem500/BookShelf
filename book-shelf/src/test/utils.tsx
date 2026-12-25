import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { vi } from "vitest";
import { makeStore } from "@/store/store";

export type FakeResponse = { status?: number; body?: unknown };
export type RouteHandler = (request: Request) => FakeResponse | Promise<FakeResponse>;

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

export function renderWithStore(ui: ReactElement) {
  const store = makeStore();
  const utils = render(<Provider store={store}>{ui}</Provider>);
  return { store, ...utils };
}
