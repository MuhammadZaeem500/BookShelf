import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import ConnectionsModal from "./ConnectionsModal";
import { renderWithStore, stubFetch } from "@/test/utils";

const people = [
  {
    id: "u1",
    name: "Ada Lovelace",
    username: "ada",
    avatarUrl: null,
    bio: null,
    isFollowing: true,
    isPrivate: false,
    followsYou: true,
  },
  {
    id: "u2",
    name: "Grace Brewster Hopper",
    username: "grace",
    avatarUrl: null,
    bio: null,
    isFollowing: false,
    isPrivate: false,
    followsYou: false,
  },
];

// Returns a list per tab; the request URL carries ?type=<tab>
const connectionsFetch = (byType: Record<string, unknown[]>) =>
  stubFetch((request) => {
    const type = new URL(request.url).searchParams.get("type") ?? "";
    return { body: { items: byType[type] ?? [] } };
  });

describe("ConnectionsModal", () => {
  it("opens on the tab that was clicked and lists people by full name", async () => {
    const fetchMock = connectionsFetch({ following: people });
    renderWithStore(<ConnectionsModal initialType="following" onClose={() => {}} />);

    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Grace Brewster Hopper")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Following" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const requested = fetchMock.mock.calls.map(([input]) =>
      input instanceof Request ? input.url : String(input),
    );
    expect(requested.some((url) => url.includes("type=following"))).toBe(true);
  });

  it("switches tabs and loads that tab's list", async () => {
    connectionsFetch({ following: people, followers: [people[1]] });
    renderWithStore(<ConnectionsModal initialType="following" onClose={() => {}} />);
    await screen.findByText("Ada Lovelace");

    fireEvent.click(screen.getByRole("tab", { name: "Followers" }));

    expect(await screen.findByText("Grace Brewster Hopper")).toBeInTheDocument();
    expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Followers" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("moves between tabs with the arrow keys, as the tabs pattern expects", async () => {
    connectionsFetch({ following: people, friends: [] });
    renderWithStore(<ConnectionsModal initialType="following" onClose={() => {}} />);
    await screen.findByText("Ada Lovelace");

    // Tab order is Friends, Followers, Following: ArrowLeft steps back one
    fireEvent.keyDown(screen.getByRole("tab", { name: "Following" }), {
      key: "ArrowLeft",
    });
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Followers" })).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );

    // Home jumps to the first tab
    fireEvent.keyDown(screen.getByRole("tab", { name: "Followers" }), {
      key: "Home",
    });
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Friends" })).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );
  });

  it("shows a friends-specific empty state", async () => {
    connectionsFetch({ friends: [] });
    renderWithStore(<ConnectionsModal initialType="friends" onClose={() => {}} />);

    expect(
      await screen.findByText(
        "No friends yet. Friends are people you follow and who follow you back.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the empty state for followers and following too", async () => {
    connectionsFetch({ followers: [], following: [] });
    const { unmount } = renderWithStore(
      <ConnectionsModal initialType="followers" onClose={() => {}} />,
    );
    expect(await screen.findByText("No followers yet.")).toBeInTheDocument();
    unmount();

    renderWithStore(<ConnectionsModal initialType="following" onClose={() => {}} />);
    expect(await screen.findByText("You aren't following anyone yet.")).toBeInTheDocument();
  });

  it("explains a failed load and retries it on request", async () => {
    let failing = true;
    stubFetch(() =>
      failing ? { status: 500, body: { message: "down" } } : { body: { items: people } },
    );
    renderWithStore(<ConnectionsModal initialType="following" onClose={() => {}} />);

    expect(await screen.findByText("Couldn't load this list.")).toBeInTheDocument();

    failing = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
  });

  it("closes on Escape and on Close, and ignores clicks inside the dialog", async () => {
    connectionsFetch({ following: people });
    const onClose = vi.fn();
    renderWithStore(<ConnectionsModal initialType="following" onClose={onClose} />);
    await screen.findByText("Ada Lovelace");

    fireEvent.click(screen.getByText("Connections"));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("gives each person a follow button for their own row", async () => {
    connectionsFetch({ following: people });
    renderWithStore(<ConnectionsModal initialType="following" onClose={() => {}} />);
    await screen.findByText("Ada Lovelace");

    const adaRow = screen.getByText("Ada Lovelace").closest("li") as HTMLElement;
    expect(within(adaRow).getByRole("button", { name: "Following" })).toBeInTheDocument();

    const graceRow = screen.getByText("Grace Brewster Hopper").closest("li") as HTMLElement;
    expect(within(graceRow).getByRole("button", { name: "Follow" })).toBeInTheDocument();
  });
});
