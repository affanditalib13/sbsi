"use client";

// Placeholder until ticket 12 builds the net burden worksheet. Pilot lead only.

import { Placeholder } from "../components/Placeholder";
import { RoleGate } from "../components/RoleGate";

export default function BurdenPage() {
  return (
    <RoleGate route="/burden">
      <Placeholder title="ac5" ticket={12} />
    </RoleGate>
  );
}
