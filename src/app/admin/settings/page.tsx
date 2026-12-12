import { Suspense } from "react";
import { io } from "next/cache";
import {
  getEmailConfigStatus,
  getEmailStatusSummary,
} from "@/lib/email/resend";
import { getStoreSettings } from "@/lib/services/settings.service";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { StoreSettingsForm } from "@/components/admin/StoreSettingsForm";

async function AdminSettingsContent() {
  await io();
  const settings = await getStoreSettings();
  const emailStatus = getEmailConfigStatus();
  const emailSummary = getEmailStatusSummary(emailStatus);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Store Settings</h1>
        <p className="text-sm text-neutral-600">
          Configure GCash QR checkout details and Philippine shipping rates.
        </p>
      </div>
      <StoreSettingsForm
        settings={settings}
        emailStatus={emailStatus}
        emailSummary={emailSummary}
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminSettingsContent />
    </Suspense>
  );
}
