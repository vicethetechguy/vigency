import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getBootcamp } from "@/lib/bootcamps";
import { confirmCoursePayment } from "@/lib/course-payments";
import { getUserEnrollments } from "@/lib/enrollments";
import { getUserOrders } from "@/lib/orders";
import { confirmProductPayment } from "@/lib/product-payments";
import { spydaUsage } from "@/lib/spyda-usage";
import { Dashboard, type DashboardCourse, type DashboardOrder } from "@/components/vx/Dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My dashboard | Vigency", robots: { index: false } };

type Props = { searchParams: Promise<{ reference?: string; trxref?: string; paid?: string; bought?: string }> };

export default async function Page({ searchParams }: Props) {
  const user = await currentUser();
  const sp = await searchParams;
  if (!user) {
    const back = sp.reference ? `/dashboard?reference=${encodeURIComponent(sp.reference)}${sp.bought ? `&bought=${encodeURIComponent(sp.bought)}` : ""}` : "/dashboard";
    redirect(`/signin?next=${encodeURIComponent(back)}`);
  }

  // Coming back from Paystack: confirm the payment with Paystack before showing the course.
  let notice: { kind: "success" | "error"; text: string } | null = null;
  const reference = sp.reference || sp.trxref;
  if (reference && sp.bought) {
    // Coming back from a shop purchase.
    const result = await confirmProductPayment(reference, user.id).catch(() => ({ ok: false as const, reason: "We could not confirm this payment yet." }));
    notice = result.ok
      ? {
          kind: "success",
          text:
            result.order.status === "delivered"
              ? `Payment confirmed. Your ${result.order.productTitle} is ready below.`
              : `Payment confirmed. We’re preparing your ${result.order.productTitle}; you’ll see it below once it’s delivered.`,
        }
      : { kind: "error", text: `${result.reason} If you were charged, refresh in a minute or contact us on WhatsApp with reference ${reference}.` };
  } else if (reference) {
    const result = await confirmCoursePayment(reference, user.id).catch(() => ({ ok: false as const, reason: "We could not confirm this payment yet." }));
    notice = result.ok
      ? { kind: "success", text: "Payment confirmed. You’re in! Join the waiting room below." }
      : { kind: "error", text: `${result.reason} If you were charged, refresh in a minute or contact us on WhatsApp with reference ${reference}.` };
  } else if (sp.paid) {
    notice = { kind: "success", text: "You’re enrolled. Join the waiting room below." };
  }

  const enrollments = await getUserEnrollments(user.id).catch(() => []);
  const rawOrders = await getUserOrders(user.id).catch(() => []);
  // Has each Spyda code been redeemed in Spyda yet?
  const usage = await spydaUsage(rawOrders.filter((o) => o.delivery === "spyda_code" && o.code).map((o) => o.code as string)).catch(() => ({}) as Awaited<ReturnType<typeof spydaUsage>>);
  const orders: DashboardOrder[] = rawOrders.map((o) => ({
    reference: o.reference,
    productTitle: o.productTitle,
    category: o.category,
    delivery: o.delivery,
    amountNGN: o.amountNGN,
    paidAt: o.paidAt,
    status: o.status,
    // Only the buyer ever receives these.
    code: o.code ?? null,
    credits: o.creditAmount ?? (Number(o.productTitle.replace(/[^0-9]/g, '')) || 0),
    creditKind: o.creditKind ?? 'ai',
    downloadUrl: o.downloadUrl ?? null,
    note: o.note ?? null,
    coupon: o.coupon ?? null,
    spydaUsed: o.code ? usage[o.code]?.state === "used" : false,
    spydaUsedAt: o.code ? usage[o.code]?.usedAt ?? null : null,
  }));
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
          coupon: e.coupon ?? null,
        };
      })
    )
  ).sort((a, b) => (sp.paid === a.bootcampId ? -1 : sp.paid === b.bootcampId ? 1 : b.paidAt - a.paidAt));

  return <Dashboard user={{ name: user.name, email: user.email }} courses={courses} orders={orders} notice={notice} />;
}
