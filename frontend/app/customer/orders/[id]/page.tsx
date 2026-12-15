import { Suspense } from "react";
import { OrderDetail } from "../../../components/customer/OrderDetail";

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense>
      <OrderDetail params={params} />
    </Suspense>
  );
}
