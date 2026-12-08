import { CartView } from "@/components/cart/CartView";

export default function CartPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Shopping Cart
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          All prices and stock counts are verified live against our store database.
        </p>
      </div>

      <CartView />
    </main>
  );
}
