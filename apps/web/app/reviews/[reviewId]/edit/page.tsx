import { ReviewFlow } from "../../../reviews/review-flow";

export default async function EditReviewPage({
  params
}: {
  params: Promise<{ reviewId: string }>;
}) {
  const { reviewId } = await params;
  return <ReviewFlow reviewId={reviewId} />;
}
