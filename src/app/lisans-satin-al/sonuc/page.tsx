import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { OdemeSonucu } from "./OdemeSonucu";

export const dynamic = "force-dynamic";

export default async function OdemeSonucPage({ searchParams }: { searchParams: Promise<{ oid?: string; d?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/giris");
  const { oid = "", d } = await searchParams;
  return (
    <div className="flex flex-1 justify-center bg-background px-4 py-14">
      <div className="w-full max-w-md">
        <OdemeSonucu merchantOid={oid} ilkDurum={d === "hata" ? "hata" : "ok"} />
      </div>
    </div>
  );
}
