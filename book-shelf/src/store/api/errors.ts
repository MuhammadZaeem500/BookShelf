// Turns RTK Query errors into the messages the pages show. A rejected request
// is { status, data } (or a serialized error when the request never ran).
export function apiErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const data = (error as { data?: unknown }).data;
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message: unknown }).message;
    if (typeof message === "string") return message;
    if (Array.isArray(message) && typeof message[0] === "string") return message[0];
  }
  const plain = (error as { message?: unknown }).message;
  return typeof plain === "string" && plain ? plain : null;
}

// Load failure for a page, worded the way the favorites page always has
export function describeLoadError(error: unknown): string {
  const status = (error as { status?: unknown } | null)?.status;
  if (status === "FETCH_ERROR" || status === "TIMEOUT_ERROR") {
    return "Can't reach the server. Check that the backend is running.";
  }
  if (status === 404) {
    return "The server doesn't have this feature yet. Restart the backend so it picks up the latest code.";
  }
  if (status === 401 || status === 403) {
    return "Your session has expired. Please sign in again.";
  }
  if (typeof status === "number" && status >= 500) {
    return 'The server hit an error. The database probably needs the Favorites update: stop the backend, run "npm run db:update" in the backend folder, then start it again.';
  }
  return apiErrorMessage(error) ?? "Something went wrong.";
}
