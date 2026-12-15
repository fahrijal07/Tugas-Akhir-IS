import { Suspense } from "react";
import { ProductDetail } from "../../../components/customer/ProductDetail";

export default function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <ProductDetail params={params} />
    </Suspense>
  );
}
