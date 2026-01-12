import { Payment, payments, StatusEntity } from '@/app/data/payments.data';
import { columns } from './columns';
import { DataTableClient } from './data-table-client';
import { Background } from '@/components/background';

async function fetchData() {
  return payments;
}

export default async function Page() {
  const data = await fetchData();
  const dataFromGoogle = await fetch(
    process.env.GOOGLE_CHEETSHEET_ENDPOINT!
  ).then(res => res.text());
  const mappedDataFromGoogle: Payment[] = dataFromGoogle
    .slice(1)
    .split('\n')
    .map(row => {
      const [id, amount, status, clientName, email] = row.split(',');
      const myStatus = status as StatusEntity;
      const amountNumber = Number(amount);
      const amountAsNumber = Number.isNaN(amountNumber)
        ? [120, 180, 99, 32, 45, 82][status.length % 6]
        : amountNumber;
      const paymentEntity: Payment = {
        id,
        amount: amountAsNumber,
        status: myStatus,
        clientName,
        email
      };
      return paymentEntity;
    });
  const dataToShow = mappedDataFromGoogle ?? data;

  return (
    <>
      <Background />
      <DataTableClient columns={columns} data={dataToShow} />
    </>
  );
}
