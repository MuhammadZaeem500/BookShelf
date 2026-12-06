import { redirect } from "next/navigation";

/** Legacy compatibility route. The authenticated dashboard lives at /home. */
export default function LegacyHomepageRoute() {
  redirect("/home");
}
