import { LandingPage } from "@/components/LandingPage";
import { getPublishedBootcamps } from "@/lib/bootcamps";
import { getWorkCounts } from "@/lib/works";

// Refreshed on every admin change (revalidatePath), and at least once a minute.
export const revalidate = 60;

export default async function Home() {
  const [bootcamps, workCounts] = await Promise.all([
    getPublishedBootcamps().catch(() => []),
    getWorkCounts().catch(() => ({})),
  ]);
  return <LandingPage bootcamps={bootcamps} workCounts={workCounts} />;
}
