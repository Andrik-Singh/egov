"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Phone, Mail } from "lucide-react";

interface LoginFormProps {
  locale?: string;
}

export function LoginForm(Props: LoginFormProps = {}) {
  const [activeTab, setActiveTab] = useState<"email" | "phone">("email");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // TODO: Implement actual authentication logic
    // This is a placeholder for the login functionality

    try {
      // await signInAction(formData);
      // router.push("/dashboard");
    } catch (err) {
      setError("लॉगिन मा त्रुटि भयो। कृपया पुनः प्रयास गर्नुहोस्।");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold font-heading">साइन इन गर्नुहोस्</h1>
        <p className="text-sm text-muted-foreground">
          अपना खाता खोज्नुहोस् वा नयाँ खाता बनाउनुहोस्
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "email" | "phone")}
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="email" className="gap-1.5">
            <Mail className="h-4 w-4" />
            ईमेल
          </TabsTrigger>
          <TabsTrigger value="phone" className="gap-1.5">
            <Phone className="h-4 w-4" />
            फोन
          </TabsTrigger>
        </TabsList>

        <TabsContent value="email" className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">ईमेल</Label>
              <Input
                id="email"
                type="email"
                placeholder="आफ्नो ईमेल पता"
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">पासवर्ड</Label>
              <Input
                id="password"
                type="password"
                placeholder="पासवर्ड लराइन गर्नुहोस्"
                required
                disabled={isLoading}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  लोड हुँदै...
                </>
              ) : (
                "साइन इन गर्नुहोस्"
              )}
            </Button>
          </form>
          <div className="text-center text-sm">
            <a
              href="#"
              className="text-primary underline underline-offset-4 hover:no-underline"
            >
              पासवर्ड बिर्सनुभएको?
            </a>
          </div>
        </TabsContent>

        <TabsContent value="phone" className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">फोन नम्बर</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+977 9XXXXXXXX"
                required
                disabled={isLoading}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  लोड हुँदै...
                </>
              ) : (
                "OTP पठाउनुहोस्"
              )}
            </Button>
          </form>
        </TabsContent>
      </Tabs>

      <div className="text-center text-sm text-muted-foreground">
        खाता छैन हो?{" "}
        <a
          href="#"
          className="text-primary underline underline-offset-4 hover:no-underline"
        >
          साइन अप गर्नुहोस्
        </a>
      </div>
    </div>
  );
}
