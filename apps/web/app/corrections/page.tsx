import { CorrectionForm } from "./correction-form";

export default async function CorrectionsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  return <CorrectionForm initial={await searchParams} />;
}
