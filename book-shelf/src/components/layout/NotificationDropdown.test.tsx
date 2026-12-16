import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import NotificationDropdown from "./NotificationDropdown";
import { fetchApi } from "@/lib/api";

// The dropdown talks to the app's router, toast and auth; none are under test here
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/components/ui/Toast", () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }),
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ token: "test-token" }),
}));
vi.mock("@/lib/api", () => ({
  fetchApi: vi.fn(),
}));

const notification = (overrides: Record<string, unknown> = {}) => ({
  id: "n1",
  type: "like",
  user: "Ada Lovelace",
  action: "liked your review of",
  target: "Dune",
  time: "2h ago",
  createdAt: new Date().toISOString(),
  unread: true,
  ...overrides,
});

// Answers the dropdown's list request from the given page, and records calls
const serve = (page: { items: unknown[]; unreadCount: number }) => {
  vi.mocked(fetchApi).mockImplementation(async (endpoint: string) => {
    if (endpoint.startsWith("/notifications?")) {
      return { items: page.items, nextOffset: null, unreadCount: page.unreadCount };
    }
    return undefined;
  });
};

const requestedLists = () =>
  vi
    .mocked(fetchApi)
    .mock.calls.map(([endpoint]) => String(endpoint))
    .filter((endpoint) => endpoint.startsWith("/notifications?"));

describe("NotificationDropdown", () => {
  beforeEach(() => {
    vi.mocked(fetchApi).mockReset();
  });

  it("renders no panel while closed, but still loads the unread count for the bell badge", async () => {
    serve({ items: [notification()], unreadCount: 3 });
    render(<NotificationDropdown isOpen={false} onClose={() => {}} />);

    expect(screen.queryByRole("region", { name: "Notifications" })).not.toBeInTheDocument();
    await waitFor(() => expect(requestedLists()).toHaveLength(1));
  });

  it("shows each notification with the full name and the book it is about", async () => {
    serve({
      items: [
        notification({ id: "n1", user: "Ada Lovelace", target: "Dune" }),
        notification({ id: "n2", user: "Grace Brewster Hopper", target: "Emma", unread: false }),
      ],
      unreadCount: 1,
    });

    render(<NotificationDropdown isOpen onClose={() => {}} />);

    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Grace Brewster Hopper")).toBeInTheDocument();
    expect(screen.getByText("“Dune”")).toBeInTheDocument();
    expect(screen.getByText("1 unread")).toBeInTheDocument();
  });

  it("asks only for unread notifications when the Unread tab is chosen", async () => {
    serve({ items: [notification()], unreadCount: 1 });
    render(<NotificationDropdown isOpen onClose={() => {}} />);
    await screen.findByText("Ada Lovelace");

    fireEvent.click(screen.getByRole("button", { name: "Unread" }));

    await waitFor(() =>
      expect(requestedLists().some((endpoint) => endpoint.includes("unread=true"))).toBe(
        true,
      ),
    );
  });

  it("shows the all-caught-up message on the Unread tab when nothing is unread", async () => {
    serve({ items: [], unreadCount: 0 });
    render(<NotificationDropdown isOpen onClose={() => {}} />);
    expect(await screen.findByText("No notifications yet.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Unread" }));

    expect(await screen.findByText("You’re all caught up.")).toBeInTheDocument();
  });

  it("keeps the footer link to the full notifications page", async () => {
    serve({ items: [], unreadCount: 0 });
    render(<NotificationDropdown isOpen onClose={() => {}} />);

    const link = await screen.findByRole("link", { name: "View all notifications" });
    expect(link).toHaveAttribute("href", "/notifications");
  });
});
