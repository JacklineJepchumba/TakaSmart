import { User } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { getResidentData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { resident } = await getResidentData();
  return (
    <main className="px-5 pb-36 pt-3">
      <PageHeader title="Profile" back="/" />
      <div className="mt-6 flex flex-col items-center text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-brand-100">
          <User className="size-9 text-brand-700" />
        </span>
        <p className="mt-3 text-lg font-bold">{resident.firstName}</p>
        <p className="text-sm text-muted">{resident.address}</p>
        <p className="mt-6 rounded-2xl bg-white px-4 py-3 text-sm text-muted ring-1 ring-line">
          Rewards, language (EN/SW) and consent settings are coming in the next version.
        </p>
      </div>
    </main>
  );
}
