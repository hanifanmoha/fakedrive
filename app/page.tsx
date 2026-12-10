"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getDefaultDriveId } from "@/lib/client";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/${getDefaultDriveId()}`);
  }, [router]);

  return <main className="wrap">Opening your drive…</main>;
}
