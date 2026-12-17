// src/app/api/orders/[id]/packing-slip/route.tsx
import { NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica' },
  header: { marginBottom: 20 },
  title: { fontSize: 20, fontWeight: 'bold' },
  section: { marginBottom: 12 },
  label: { fontSize: 8, color: '#64748b', marginBottom: 2 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f1f5f9', padding: 6, fontWeight: 'bold' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', padding: 6 },
  col1: { width: '60%' },
  col2: { width: '20%', textAlign: 'right' },
  col3: { width: '20%', textAlign: 'right' },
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
  };
}

function PackingSlipDoc({ order, seller }: { order: any; seller: any }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>AVIZ DE EXPEDIERE / PACKING SLIP</Text>
          <Text style={{ marginTop: 4 }}>Comandă: {order.orderNumber}</Text>
          <Text>Data: {new Date().toLocaleDateString('ro-RO')}</Text>
          <Text style={{ marginTop: 4 }}>Expeditor: {seller.name}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>DESTINATAR</Text>
          <Text>{order.contactName}</Text>
          {order.companyName && <Text>{order.companyName}</Text>}
          <Text>{order.shippingStreet}</Text>
          <Text>
            {order.shippingCity}, {order.shippingCounty} {order.shippingPostal}
          </Text>
          <Text>{order.shippingCountry}</Text>
          <Text>Tel: {order.contactPhone}</Text>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.col1}>Produs</Text>
          <Text style={styles.col2}>SKU</Text>
          <Text style={styles.col3}>Cantitate</Text>
        </View>
        {order.items.map((it: any, i: number) => (
          <View key={i} style={styles.tableRow}>
            <Text style={styles.col1}>{it.productName}</Text>
            <Text style={styles.col2}>{it.sku || '—'}</Text>
            <Text style={styles.col3}>{it.quantity}</Text>
          </View>
        ))}

        <Text style={styles.footer}>
          Document pentru livrare. Nu conține prețuri. Generat din {seller.name}.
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
    const buffer = await renderToBuffer(<PackingSlipDoc order={order} seller={seller} />);
    const filename = `aviz-${order.orderNumber}.pdf`;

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