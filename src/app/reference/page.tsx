'use client'
import Link from "next/link";
import { useTranslations } from "@/components/providers/translation-provider";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus } from "lucide-react";

export default function AdminReferencePage() {
  const { t } = useTranslations();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.reference")}
        description={t("admin.referenceDesc")}
      />

      <Tabs defaultValue="districts" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="districts">{t("admin.districts")}</TabsTrigger>
          <TabsTrigger value="municipalities">
            {t("admin.municipalities")}
          </TabsTrigger>
          <TabsTrigger value="crops">{t("admin.crops")}</TabsTrigger>
          <TabsTrigger value="diseases">{t("admin.diseases")}</TabsTrigger>
          <TabsTrigger value="offices">{t("admin.offices")}</TabsTrigger>
        </TabsList>

        <TabsContent value="districts" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{t("admin.districts")}</h3>
            <Link href="/admin/reference/districts/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("common.create")}
              </Button>
            </Link>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.nameEn")}</TableHead>
                  <TableHead>{t("common.nameNe")}</TableHead>
                  <TableHead>{t("common.province")}</TableHead>
                  <TableHead className="text-right">
                    {t("common.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center py-8 text-muted-foreground"
                  >
                    {t("admin.noData")}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="municipalities" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">
              {t("admin.municipalities")}
            </h3>
            <Link href="/admin/reference/municipalities/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("common.create")}
              </Button>
            </Link>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.nameEn")}</TableHead>
                  <TableHead>{t("common.nameNe")}</TableHead>
                  <TableHead>{t("admin.district")}</TableHead>
                  <TableHead>{t("admin.type")}</TableHead>
                  <TableHead className="text-right">
                    {t("common.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-8 text-muted-foreground"
                  >
                    {t("admin.noData")}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="crops" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{t("admin.crops")}</h3>
            <Link href="/admin/reference/crops/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("common.create")}
              </Button>
            </Link>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.nameEn")}</TableHead>
                  <TableHead>{t("common.nameNe")}</TableHead>
                  <TableHead className="text-right">
                    {t("common.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="text-center py-8 text-muted-foreground"
                  >
                    {t("admin.noData")}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="diseases" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{t("admin.diseases")}</h3>
            <Link href="/admin/reference/diseases/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("common.create")}
              </Button>
            </Link>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.nameEn")}</TableHead>
                  <TableHead>{t("common.nameNe")}</TableHead>
                  <TableHead>{t("admin.pathogen")}</TableHead>
                  <TableHead className="text-right">
                    {t("common.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center py-8 text-muted-foreground"
                  >
                    {t("admin.noData")}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="offices" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{t("admin.offices")}</h3>
            <Link href="/admin/reference/offices/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("common.create")}
              </Button>
            </Link>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.name")}</TableHead>
                  <TableHead>{t("admin.level")}</TableHead>
                  <TableHead>{t("admin.district")}</TableHead>
                  <TableHead>{t("admin.municipality")}</TableHead>
                  <TableHead className="text-right">
                    {t("common.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-8 text-muted-foreground"
                  >
                    {t("admin.noData")}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
