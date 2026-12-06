import { Suspense } from "react";
import { PainelView } from "@/components/monitor/PainelView";

export default function HomePage() {
  return (
    <Suspense>
      <PainelView />
    </Suspense>
  );
}
