import { Suspense } from "react";
import { CustomerShell } from "../components/customer/CustomerShell";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <CustomerShell>{children}</CustomerShell>
    </Suspense>
  );
}
