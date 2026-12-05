import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { verifyPaystackSignature } from '@/app/lib/integrations/paystack';
import { OrderStatus, PaymentStatus } from '@/app/generated/prisma/enums';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-paystack-signature');

    if (!verifyPaystackSignature(rawBody, signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    if (event.event === 'charge.success') {
      const data = event.data;
      const reference = data.reference;

      const payment = await prisma.payment.findFirst({
        where: { providerReference: reference },
        include: { order: true },
      });

      if (payment) {
        await prisma.$transaction(async (tx) => {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: PaymentStatus.SUCCESS,
              updatedAt: new Date(),
            },
          });

          await tx.order.update({
            where: { id: payment.orderId },
            data: {
              status: OrderStatus.CONFIRMED,
              paymentStatus: PaymentStatus.SUCCESS,
            },
          });

          await tx.orderStatusEvent.create({
            data: {
              orderId: payment.orderId,
              toStatus: OrderStatus.CONFIRMED,
              note: `Payment confirmed via Paystack webhook. Ref: ${reference}`,
            },
          });
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Paystack webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
