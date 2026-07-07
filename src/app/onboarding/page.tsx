import { redirect } from "next/navigation";
import { getSessionOrgContext, requireUser } from "@/lib/auth";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { OnboardingForm } from "./OnboardingForm";

export default async function OnboardingPage() {
  await requireUser();

  const ctx = await getSessionOrgContext();
  if (ctx) redirect("/app");

  return (
    <AuthLayout title="Set up your ISP" subtitle="One last step — tell us about your business.">
      <OnboardingForm />
    </AuthLayout>
  );
}
