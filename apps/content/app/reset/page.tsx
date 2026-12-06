import type { Metadata } from "next";
import { ForgotPassword } from "@/components/studio/forgot-password";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
};

export default function ResetPage() {
  return <ForgotPassword />;
}
