import type { Metadata } from "next";
import { AuthCallbackPage } from "@/components/vx/AuthCallback";

export const metadata: Metadata = { title: "Signing you in | Vigency", robots: { index: false } };

export default function Page() {
  return <AuthCallbackPage />;
}
