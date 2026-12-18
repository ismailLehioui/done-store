import { redirect } from "next/navigation";

/** Old "Manage Admin" address: the team now lives at /admin/team. */
export default function AdminIndex() {
    redirect("/admin/team");
}
