"use client";

// Placeholder until tickets 9 and 10 build the result page. The access check reads the mode
// from the link's "#" fragment (m=ke or m=pbt) in RoleGate.

import { Placeholder } from "../components/Placeholder";
import { RoleGate } from "../components/RoleGate";

export default function ResultPage() {
  return (
    <RoleGate route="/result">
      <Placeholder title="stub_result" ticket={9} />
    </RoleGate>
  );
}
