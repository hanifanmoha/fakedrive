"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getDefaultDriveId } from "@/lib/client";
import Topbar from "./Topbar";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/${getDefaultDriveId()}`);
  }, [router]);

  return (
    <>
      <Topbar />
      <main className="wrap center">Opening your drive…</main>
    </>
  );
}
