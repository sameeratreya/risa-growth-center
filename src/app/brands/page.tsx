import { getBrands } from "@/lib/metrics";
import BrandTable from "@/components/BrandTable";
import { PageHeader } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Brands({ searchParams }: { searchParams: Promise<{ asOf?: string }> }) {
  const { asOf } = await searchParams;
  const brands = await getBrands(asOf);
  return (
    <div>
      <PageHeader title="Sponsor brands" />
      <p className="mb-3 text-sm text-slate-500">Latest qualification version per brand. A positive reply alone does not make a brand qualified. Changing a status records a new dated version.</p>
      <BrandTable brands={brands as never} readOnly={!!asOf} />
    </div>
  );
}
