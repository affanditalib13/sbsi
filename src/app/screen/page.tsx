"use client";

// Placeholder until ticket 8 builds the screening form. Shows the mode, so the move of a
// PBT officer from KE mode to /screen?mode=pbt can be seen.

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "../providers";
import { Placeholder } from "../components/Placeholder";
import { RoleGate } from "../components/RoleGate";

export default function ScreenPage() {
  return (
    <RoleGate route="/screen">
      <Suspense fallback={null}>
        <ScreenPlaceholder />
      </Suspense>
    </RoleGate>
  );
}

function ScreenPlaceholder() {
  const { t } = useLang();
  const pbt = useSearchParams().get("mode") === "pbt";
  return (
    <Placeholder title="stub_screen" ticket={8}>
      <span className={pbt ? "pill pbt" : "pill"}>{t(pbt ? "mode_pbt" : "mode_ke")}</span>
    </Placeholder>
  );
}
