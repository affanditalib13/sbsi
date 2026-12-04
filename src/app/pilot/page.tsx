"use client";

// Placeholder until ticket 11 builds the pilot dashboard. Pilot lead only.

import { Placeholder } from "../components/Placeholder";
import { RoleGate } from "../components/RoleGate";

export default function PilotPage() {
  return (
    <RoleGate route="/pilot">
      <Placeholder title="ac4" ticket={11} />
    </RoleGate>
  );
}
