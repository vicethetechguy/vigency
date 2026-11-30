import type { Metadata } from "next";
import { SignIn } from "@/components/vx/SignIn";

export const metadata: Metadata = { title: "Sign in | Vigency", robots: { index: false } };

export default function Page() {
  return <SignIn />;
}
