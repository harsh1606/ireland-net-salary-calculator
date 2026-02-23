import { Suspense } from "react";
import SalaryCalculatorClient from "@/app/SalaryCalculatorClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="text-sm text-zinc-600">Loading…</div>}>
      <SalaryCalculatorClient />
    </Suspense>
  );
}