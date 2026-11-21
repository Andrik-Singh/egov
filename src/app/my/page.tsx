"use client";

import { useTranslations } from "@/components/providers/translation-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function MyHomePage() {
  const { t } = useTranslations();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-heading">My Account</h1>
        <p className="text-muted-foreground">
          Manage your profile and preferences
        </p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Profile management coming soon.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
