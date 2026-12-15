import { Suspense } from "react";
import { CatalogView } from "../../components/customer/CatalogView";

export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogView />
    </Suspense>
  );
}
