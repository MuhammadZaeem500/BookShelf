import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import FollowButton from "./FollowButton";
import { renderWithStore, stubFetch } from "@/test/utils";

const follows = (fetchMock: ReturnType<typeof stubFetch>, method: string) =>
  fetchMock.mock.calls.filter(([input]) => {
    const request = input instanceof Request ? input : null;
    return request?.method === method;
  });

describe("FollowButton", () => {
  it("reads Follow for a stranger, Follow back for someone who follows you, and Following once followed", () => {
    stubFetch(() => ({ body: {} }));
    const { unmount } = renderWithStore(
      <FollowButton userId="u1" initialFollowing={false} />,
    );
    expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument();
    unmount();

    const back = renderWithStore(
      <FollowButton userId="u1" initialFollowing={false} followsYou />,
    );
    expect(screen.getByRole("button", { name: "Follow back" })).toBeInTheDocument();
    back.unmount();

    renderWithStore(<FollowButton userId="u1" initialFollowing />);
    expect(screen.getByRole("button", { name: "Following" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows Requested for a private profile with a pending request", () => {
    stubFetch(() => ({ body: {} }));
    renderWithStore(<FollowButton userId="u1" initialFollowing={false} initialRequested />);
    expect(screen.getByRole("button", { name: "Requested" })).toBeInTheDocument();
  });

  it("follows a public profile and shows Following after the server confirms", async () => {
    const fetchMock = stubFetch((request) =>
      request.method === "POST" ? { body: { status: "ACCEPTED" } } : { body: {} },
    );
    renderWithStore(<FollowButton userId="u1" initialFollowing={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Follow" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Following" })).toBeInTheDocument(),
    );
    expect(follows(fetchMock, "POST")).toHaveLength(1);
    const url = (follows(fetchMock, "POST")[0][0] as Request).url;
    expect(url).toMatch(/\/users\/u1\/follow$/);
  });

  it("sends a request, not a follow, to a private profile", async () => {
    stubFetch((request) =>
      request.method === "POST" ? { body: { status: "PENDING" } } : { body: {} },
    );
    renderWithStore(
      <FollowButton userId="u1" initialFollowing={false} isPrivate />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Follow" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Requested" })).toBeInTheDocument(),
    );
    expect(screen.queryByRole("button", { name: "Following" })).not.toBeInTheDocument();
  });

  it("unfollows when pressed while following, and reads Follow again", async () => {
    const fetchMock = stubFetch(() => ({ body: { ok: true } }));
    renderWithStore(<FollowButton userId="u1" initialFollowing />);

    fireEvent.click(screen.getByRole("button", { name: "Following" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument(),
    );
    const url = (follows(fetchMock, "POST")[0][0] as Request).url;
    expect(url).toMatch(/\/users\/u1\/unfollow$/);
  });

  it("rolls back and explains the failure when the server rejects the follow", async () => {
    stubFetch((request) =>
      request.method === "POST" ? { status: 500, body: { message: "down" } } : { body: {} },
    );
    renderWithStore(<FollowButton userId="u1" initialFollowing={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Follow" }));

    await waitFor(() =>
      expect(
        screen.getByText("Something went wrong. Please try again."),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument();
  });

  it("ignores extra presses while a request is in flight", async () => {
    const fetchMock = stubFetch(() => new Promise((resolve) => setTimeout(() => resolve({ body: {} }), 20)));
    renderWithStore(<FollowButton userId="u1" initialFollowing={false} />);

    const button = screen.getByRole("button", { name: "Follow" });
    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect(follows(fetchMock, "POST")).toHaveLength(1));
  });
});
