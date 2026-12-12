import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  description: `Set a new password for your ${BRAND.name} account.`,
};

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F5] px-4 py-12">
      <ResetPasswordForm />
    </main>
  );
}
