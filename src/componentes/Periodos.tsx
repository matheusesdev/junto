"use client";

import { useRouter } from "next/navigation";
import { AnimatedTabs, type TabItem } from "./easyui/AnimatedTabs";

export function Periodos({ abas, atual }: { abas: TabItem[]; atual: string }) {
  const router = useRouter();
  return (
    <AnimatedTabs
      tabs={abas}
      activeTab={atual}
      variant="pill"
      renderContent={false}
      onChange={(id) => router.replace(id ? `/ranking?periodo=${id}` : "/ranking", { scroll: false })}
    />
  );
}
