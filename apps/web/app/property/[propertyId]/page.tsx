import { PropertyReport } from "./property-report";

export default async function PropertyReportPage({
  params,
  searchParams
}: {
  params: Promise<{ propertyId: string }>;
  searchParams: Promise<{ unitId?: string }>;
}) {
  const { propertyId } = await params;
  const { unitId } = await searchParams;

  return <PropertyReport initialUnitId={unitId} propertyId={propertyId} />;
}
