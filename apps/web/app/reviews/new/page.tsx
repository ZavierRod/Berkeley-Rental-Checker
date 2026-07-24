import { ReviewFlow } from "../review-flow";

export default async function NewReviewPage({
  searchParams
}: {
  searchParams: Promise<{ propertyId?: string }>;
}) {
  const { propertyId } = await searchParams;
  return <ReviewFlow propertyId={propertyId} />;
}
