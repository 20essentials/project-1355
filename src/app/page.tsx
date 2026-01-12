import { payments } from '@/app/data/payments.data';
import { columns } from './columns';
import { DataTableClient } from './data-table-client';

async function fetchData() {
  return payments;
}

export const metadata = {
  title: 'Data Table'
};

export default async function Page() {
  const data = await fetchData();

  return <DataTableClient columns={columns} data={data} />;
}
