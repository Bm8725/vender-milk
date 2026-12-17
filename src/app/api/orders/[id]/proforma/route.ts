// src/app/api/orders/[id]/proforma/route.ts
import { NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica' },
  header: { marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1e40af' },
  section: { marginBottom: 12 },
  label: { fontSize: 8, color: '#64748b', marginBottom: 2 },
  value: { fontSize: 10 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f1f5f9', padding: 6, fontWeight: 'bold' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', padding: 6 },
  col1: { width: '40%' },
  col2: { width: '15%', textAlign: 'right' },
  col3: { width: '20%', textAlign: 'right' },
  col4: { width: '25%', textAlign: 'right' },
  total: { marginTop: 10, textAlign: 'right', fontSize: 12, fontWeight: 'bold' },
  footer: { marginTop: 30, fontSize: 8, color: '#64748b' },
});

async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return null;
  const user = await db.user.findUnique({ where: { email: session.user.email } });
  if (!user || user.role !== 'SUPER_ADMIN') return null;
  return user;
}

async function getSellerInfo() {
  const setting = await db.platformSetting.findUnique({ where: { id: 'global' } });
  return {
    name: (setting as any)?.companyName ?? 'VendorMilk',
    cui: (setting as any)?.companyCui ?? '',
    reg: (setting as any)?.companyReg ?? '',
    address: (setting as any)?.companyAddress ?? '',
    city: (setting as any)?.companyCity ?? '',
    county: (setting as any)?.companyCounty ?? '',
    email: (setting as any)?.companyEmail ?? 'contact@vendormilk.online',
    phone: (setting as any)?.companyPhone ?? '',
    bank: (setting as any)?.companyBank ?? '',
    iban: (setting as any)?.companyIban ?? '',
  };
}

function ProformaDoc({ order, seller }: { order: any; seller: any }) {
  const money = (n: number) =>
    Number(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>PROFORMĂ</Text>
            <Text style={{ marginTop: 4 }}>Nr. {order.orderNumber}</Text>
            <Text>Data: {new Date(order.createdAt).toLocaleDateString('ro-RO')}</Text>
          </View>
          <View style={{ textAlign: 'right' }}>
            <Text style={{ fontWeight: 'bold' }}>{seller.name}</Text>
            {seller.cui && <Text>CUI: {seller.cui}</Text>}
            {seller.reg && <Text>Reg. com.: {seller.reg}</Text>}
            {seller.address && <Text>{seller.address}</Text>}
            {(seller.city || seller.county) && (
              <Text>
                {[seller.city, seller.county].filter(Boolean).join(', ')}
              </Text>
            )}
            {seller.email && <Text>{seller.email}</Text>}
            {seller.phone && <Text>{seller.phone}</Text>}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>CLIENT</Text>
          <Text style={styles.value}>{order.contactName}</Text>
          {order.companyName && <Text>{order.companyName}</Text>}
          {order.companyCui && <Text>CUI: {order.companyCui}</Text>}
          <Text>{order.contactEmail}</Text>
          <Text>{order.contactPhone}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>ADRESĂ FACTURARE</Text>
          <Text>{order.billingStreet}</Text>
          <Text>
            {order.billingCity}, {order.billingCounty} {order.billingPostal}
          </Text>
          <Text>{order.billingCountry}</Text>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.col1}>Produs</Text>
          <Text style={styles.col2}>Cant.</Text>
          <Text style={styles.col3}>Preț unitar</Text>
          <Text style={styles.col4}>Total</Text>
        </View>
        {order.items.map((it: any, i: number) => (
          <View key={i} style={styles.tableRow}>
            <Text style={styles.col1}>{it.productName}</Text>
            <Text style={styles.col2}>{it.quantity}</Text>
            <Text style={styles.col3}>
              {money(it.unitPrice)} {order.currency}
            </Text>
            <Text style={styles.col4}>
              {money(Number(it.unitPrice) * it.quantity)} {order.currency}
            </Text>
          </View>
        ))}

        <View style={{ marginTop: 10 }}>
          <Text style={{ textAlign: 'right' }}>
            Subtotal: {money(order.subtotal)} {order.currency}
          </Text>
          {Number(order.shippingCost) > 0 && (
            <Text style={{ textAlign: 'right' }}>
              Transport: {money(order.shippingCost)} {order.currency}
            </Text>
          )}
          {Number(order.codFee) > 0 && (
            <Text style={{ textAlign: 'right' }}>
              Taxă ramburs: {money(order.codFee)} {order.currency}
            </Text>
          )}
          <Text style={styles.total}>
            TOTAL: {money(order.totalAmount)} {order.currency}
          </Text>
        </View>

        {(seller.iban || seller.bank) && (
          <View style={{ marginTop: 16 }}>
            <Text style={styles.label}>DATE BANCARE</Text>
            {seller.bank && <Text>{seller.bank}</Text>}
            {seller.iban && <Text>IBAN: {seller.iban}</Text>}
          </View>
        )}

        <Text style={styles.footer}>
          Aceasta este o proformă și nu reprezintă o factură fiscală. Document generat automat din {seller.name}.
        </Text>
      </Page>
    </Document>
  );
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const seller = await getSellerInfo();

  try {
    const buffer = await renderToBuffer(<ProformaDoc order={order} seller={seller} />);
    const filename = `proforma-${order.orderNumber}.pdf`;

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}