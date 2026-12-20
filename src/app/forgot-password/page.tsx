import Link from "next/link";
import { Emblem } from "@/components/layout/emblem";
import { Card } from "@/components/ui/card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: `${t("auth.forgot.title")} | ${t("site.name")}` };
}

export default async function ForgotPasswordPage() {
  const t = await getT();
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 py-12">
      <Emblem className="h-14 w-14" />
      <Card className="mt-6 w-full p-6 sm:p-8">
        <h1 className="text-center font-sans text-2xl font-bold text-foreground">{t("auth.forgot.title")}</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">{t("auth.forgot.subtitle")}</p>
        <div className="mt-6">
          <ForgotPasswordForm />
        </div>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-primary hover:underline">
            {t("auth.forgot.backToLogin")}
          </Link>
        </p>
      </Card>
    </div>
  );
}
