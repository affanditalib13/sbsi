"use client";

// Placeholder until tickets 9 and 10 build the result page. The access check reads the mode
// from the link's "#" fragment (m=ke or m=pbt) in RoleGate. The page reads the link only from
// useCheckedHash(), the fragment RoleGate checked, never from window.location.hash, so it can
// only show a link the gate allowed for this role. Tickets 9 and 10 must keep it that way.

import { decode } from "@/lib/share";
import { useLang } from "../providers";
import { Placeholder } from "../components/Placeholder";
import { RoleGate, useCheckedHash } from "../components/RoleGate";

export default function ResultPage() {
  return (
    <RoleGate route="/result">
      <ResultPlaceholder />
    </RoleGate>
  );
}

function ResultPlaceholder() {
  const { t } = useLang();
  const d = decode(useCheckedHash());
  return (
    <Placeholder title="stub_result" ticket={9}>
      {d.ok && (
        <span className={d.value.mode === "pbt" ? "pill pbt" : "pill"}>
          {t(d.value.mode === "pbt" ? "mode_pbt" : "mode_ke")}
        </span>
      )}
    </Placeholder>
  );
}
