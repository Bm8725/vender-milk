/**
 * src/app/(site)/comanda/[token]/page.tsx
 * Confirmare comandă — accesibilă doar cu tokenul din link (nu cu numărul comenzii).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Order confirmation | vendormilk.online',
  robots: { index: false, follow: false },
};

const money = (n: number) =>
  n.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default async function OrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();

  const order = await db.order.findUnique({
    where: { accessToken: token },
    include: { items: true },
  });
  if (!order) notFound();

  const isCod = order.paymentMethod === 'COD';
  const paid = order.paymentStatus === 'PAID';

  const headline = isCod
    ? 'Thank you! Your order is confirmed.'
    : paid
      ? 'Thank you! Payment received.'
      : order.paymentStatus === 'FAILED'
        ? 'Payment failed.'
        : 'Waiting for payment confirmation.';

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6">
        <div className="mb-8 border-b border-slate-200 pb-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Order {order.orderNumber}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {headline}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            A confirmation will be sent to {order.contactEmail}.
          </p>
        </div>

        <section className="border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Items
          </h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2.5">
                <span className="min-w-0 text-slate-700">
                  {i.quantity}× {i.productName}
                  <span className="ml-2 text-xs text-slate-400">{i.sku}</span>
                </span>
                <span className="shrink-0 tabular-nums text-slate-900">
                  {money(Number(i.unitPrice) * i.quantity)} {order.currency}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="tabular-nums">
                {money(Number(order.subtotal))} {order.currency}
              </dd>
            </div>
            {Number(order.shippingCost) > 0 && (
              <div className="flex justify-between">
                <dt className="text-slate-500">Shipping</dt>
                <dd className="tabular-nums">
                  {money(Number(order.shippingCost))} {order.currency}
                </dd>
              </div>
            )}
            {Number(order.codFee) > 0 && (
              <div className="flex justify-between">
                <dt className="text-slate-500">Cash on delivery fee</dt>
                <dd className="tabular-nums">
                  {money(Number(order.codFee))} {order.currency}
                </dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="font-medium text-slate-900">
                {isCod ? 'To pay on delivery' : 'Total'}
              </dt>
              <dd className="text-lg font-semibold tabular-nums text-slate-900">
                {money(Number(order.totalAmount))} {order.currency}
              </dd>
            </div>
          </dl>
        </section>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <section className="border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Shipping address
            </h2>
            <p>{order.contactName}</p>
            <p>{order.shippingStreet}</p>
            <p>
              {order.shippingCity}, {order.shippingCounty} {order.shippingPostal}
            </p>
            <p>{order.shippingCountry}</p>
          </section>
          <section className="border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Payment
            </h2>
            <p>{isCod ? 'Cash on delivery' : 'Card / Google Pay'}</p>
            <p className="text-slate-500">{paid ? 'Paid' : 'Not paid yet'}</p>
          </section>
        </div>

        <Link
          href="/"
          className="mt-8 inline-block text-sm font-medium text-slate-500 transition hover:text-slate-800"
        >
          ← Back to home
        </Link>
      </div>
    </div>
  );
}