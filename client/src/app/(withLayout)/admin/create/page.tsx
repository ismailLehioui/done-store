import { redirect } from "next/navigation";

/** Old "create admin" form: admins are now promoted from an existing account. */
export default function OldCreateAdmin() {
    redirect("/admin/team/new");
}
