import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getBootcamp } from "@/lib/bootcamps";
import { confirmCoursePayment } from "@/lib/course-payments";
import { getUserEnrollments } from "@/lib/enrollments";
import { Dashboard, type DashboardCourse } from "@/components/vx/Dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My dashboard | Vigency", robots: { index: false } };

type Props = { searchParams: Promise<{ reference?: string; trxref?: string; paid?: string }> };

export default async function Page({ searchParams }: Props) {
  const user = await currentUser();
  const sp = await searchParams;
  if (!user) {
    const back = sp.reference ? `/dashboard?reference=${encodeURIComponent(sp.reference)}` : "/dashboard";
    redirect(`/signin?next=${encodeURIComponent(back)}`);
  }

  // Coming back from Paystack: confirm the payment with Paystack before showing the course.
  let notice: { kind: "success" | "error"; text: string } | null = null;
  const reference = sp.reference || sp.trxref;
  if (reference) {
    const result = await confirmCoursePayment(reference, user.id).catch(() => ({ ok: false as const, reason: "We could not confirm this payment yet." }));
    notice = result.ok
      ? { kind: "success", text: "Payment confirmed. You’re in! Join the waiting room below." }
      : { kind: "error", text: `${result.reason} If you were charged, refresh in a minute or contact us on WhatsApp with reference ${reference}.` };
  } else if (sp.paid) {
    notice = { kind: "success", text: "You’re enrolled. Join the waiting room below." };
  }

  const enrollments = await getUserEnrollments(user.id).catch(() => []);
  const courses: DashboardCourse[] = (
    await Promise.all(
      enrollments.map(async (e) => {
        const b = await getBootcamp(e.bootcampId).catch(() => null);
        return {
          bootcampId: e.bootcampId,
          title: b?.title ?? e.courseTitle,
          summary: b?.summary ?? "",
          startDate: b?.startDate ?? "",
          duration: b?.duration ?? "",
          schedule: b?.schedule ?? "",
          format: b?.format ?? "",
          skill: b?.skill,
          // Only paying learners ever receive this link.
          waitingRoomUrl: b?.waitingRoomUrl ?? null,
          amountNGN: e.amountNGN,
          paidAt: e.paidAt,
          reference: e.reference,
        };
      })
    )
  ).sort((a, b) => (sp.paid === a.bootcampId ? -1 : sp.paid === b.bootcampId ? 1 : b.paidAt - a.paidAt));

  return <Dashboard user={{ name: user.name, email: user.email }} courses={courses} notice={notice} />;
}
