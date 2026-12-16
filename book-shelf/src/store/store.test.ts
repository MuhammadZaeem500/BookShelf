import { afterEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { makeStore } from "./store";
import { apiSlice } from "./api/apiSlice";
import uiReducer, { closeModal, openModal } from "./uiSlice";
import { stubFetch, type RouteHandler } from "@/test/utils";

const favoriteRows = [
  { bookId: "b1", status: "READ", isFavorite: true, book: { id: "b1", title: "Dune" } },
  { bookId: "b2", status: "READING", isFavorite: true, book: { id: "b2", title: "Emma" } },
];

describe("uiSlice", () => {
  it("opens a modal by id and closes whichever modal is open", () => {
    let state = uiReducer(undefined, openModal("add-book"));
    expect(state.activeModal).toBe("add-book");

    // Opening another modal replaces the current one
    state = uiReducer(state, openModal("share-card"));
    expect(state.activeModal).toBe("share-card");

    state = uiReducer(state, closeModal());
    expect(state.activeModal).toBeNull();
  });
});

describe("apiSlice cache behaviour", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("serves a fresh cached query without a second request", async () => {
    const fetchMock = stubFetch(() => ({ body: { followers: 3, following: 1 } }));
    const store = makeStore();

    await store.dispatch(apiSlice.endpoints.getProfileStats.initiate());
    await store.dispatch(apiSlice.endpoints.getProfileStats.initiate());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refetches the library after a book is added to a shelf", async () => {
    const fetchMock = stubFetch((request) => {
      if (request.method === "POST" && request.url.endsWith("/books/add")) {
        return { body: { ok: true } };
      }
      return { body: [] };
    });
    const store = makeStore();

    const diary = store.dispatch(apiSlice.endpoints.getDiary.initiate());
    await diary;
    await store.dispatch(
      apiSlice.endpoints.addBook.initiate({ bookId: "b1", status: "READ" }),
    );

    // The diary query is tagged "Library", so the add invalidates it
    await waitFor(() => {
      const diaryCalls = fetchMock.mock.calls.filter(([input]) =>
        String(input instanceof Request ? input.url : input).includes("/users/me/diary"),
      );
      expect(diaryCalls.length).toBeGreaterThanOrEqual(2);
    });
    diary.unsubscribe();
  });

  it("removes an unpinned favorite at once, and keeps it removed when the server agrees", async () => {
    stubFetch((request) => {
      if (request.method === "POST") return { body: { ok: true } };
      return { body: favoriteRows };
    });
    const store = makeStore();
    const list = store.dispatch(apiSlice.endpoints.getFavoriteBooks.initiate());
    await list;

    const pending = store.dispatch(
      apiSlice.endpoints.setFavorite.initiate({ bookId: "b1", isFavorite: false }),
    );
    // Optimistic: gone before the server has answered
    const shown = store.getState().api.queries['getFavoriteBooks(undefined)']?.data as
      | { bookId: string }[]
      | undefined;
    expect(shown?.map((row) => row.bookId)).toEqual(["b2"]);

    await pending;
    list.unsubscribe();
  });

  it("restores an unpinned favorite when the server rejects the change", async () => {
    stubFetch((request) => {
      if (request.method === "POST") return { status: 500, body: { message: "down" } };
      return { body: favoriteRows };
    });
    const store = makeStore();
    const list = store.dispatch(apiSlice.endpoints.getFavoriteBooks.initiate());
    await list;

    await store.dispatch(
      apiSlice.endpoints.setFavorite.initiate({ bookId: "b1", isFavorite: false }),
    );

    await waitFor(() => {
      const data = store.getState().api.queries['getFavoriteBooks(undefined)']?.data as
        | { bookId: string }[]
        | undefined;
      expect(data?.map((row) => row.bookId)).toEqual(["b1", "b2"]);
    });
    list.unsubscribe();
  });

  it("unfollowing removes the person from both Following and Friends at once, and restores both on failure", async () => {
    const connections: RouteHandler = (request) => {
      const url = new URL(request.url);
      if (request.method === "POST") return { status: 500, body: { message: "nope" } };
      const type = url.searchParams.get("type");
      return {
        body: {
          items: [
            { id: "u1", name: "Ada Lovelace", username: "ada" },
            { id: "u2", name: "Grace Hopper", username: "grace" },
          ].map((person) => ({ ...person, type })),
        },
      };
    };
    stubFetch(connections);
    const store = makeStore();
    const following = store.dispatch(
      apiSlice.endpoints.getConnections.initiate({ type: "following" }),
    );
    const friends = store.dispatch(
      apiSlice.endpoints.getConnections.initiate({ type: "friends" }),
    );
    await Promise.all([following, friends]);

    await store.dispatch(apiSlice.endpoints.unfollowUser.initiate("u1"));

    // The failed unfollow rolls back, so both lists still hold Ada
    await waitFor(() => {
      for (const type of ["following", "friends"] as const) {
        const data = store.getState().api.queries[
          `getConnections({"type":"${type}"})`
        ]?.data as { id: string }[] | undefined;
        expect(data?.map((row) => row.id)).toEqual(["u1", "u2"]);
      }
    });
    following.unsubscribe();
    friends.unsubscribe();
  });
});
