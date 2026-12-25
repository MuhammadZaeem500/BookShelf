import { redirect } from "next/navigation";

export default function LegacyHomepageRoute() {
  redirect("/home");
}
