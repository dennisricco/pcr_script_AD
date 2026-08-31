import { redirect } from "next/navigation";

/** Root — redirect to login. After login, session is checked and user goes to dashboard. */
export default function Home() {
  redirect("/login");
}
