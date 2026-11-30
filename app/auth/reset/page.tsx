import type { Metadata } from "next";
import { ResetPasswordPage } from "@/components/vx/AuthCallback";

export const metadata: Metadata = { title: "Reset your password | Vigency", robots: { index: false } };

export default function Page() {
  return <ResetPasswordPage />;
}
