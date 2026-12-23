import prisma from '@/lib/prisma';

const ORDER_NUMBER_PREFIX = 'AK-';
const ORDER_NUMBER_START = 5000;
const ORDER_COUNTER_ID = 'order_number_counter';

export async function generateNextOrderNumber(): Promise<string> {
  const result = await prisma.$runCommandRaw({
    findAndModify: 'OrderCounter',
    query: { _id: ORDER_COUNTER_ID },
    update: { $inc: { seq: 1 } },
    upsert: true,
    new: true,
  });

  const seq = Number((result as any)?.value?.seq ?? 1);
  const orderNumber = `${ORDER_NUMBER_PREFIX}${ORDER_NUMBER_START + seq - 1}`;
  return orderNumber;
}

