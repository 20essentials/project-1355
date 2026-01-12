import { payments } from '@/app/data/payments.data';
import { columns } from './columns';
import { DataTableClient } from './data-table-client';
import { Background } from '@/components/background';

async function fetchData() {
  return payments;
}

export default async function Page() {
  const data = await fetchData();
  console.log({data})

  return (
    <>
      <Background />
      <DataTableClient columns={columns} data={data} />
    </>
  );
}
