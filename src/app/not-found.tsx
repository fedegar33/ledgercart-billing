import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-12">
      <Card>
        <CardHeader className="items-center justify-items-center text-center">
          <div className="mb-2 flex size-11 items-center justify-center rounded-full border bg-muted text-muted-foreground">
            <FileSearch className="size-5" />
          </div>
          <CardTitle className="text-lg">Page not found</CardTitle>
          <CardDescription>
            The page you requested does not exist in LedgerCart Billing.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Link href="/" className={buttonVariants({ variant: "default" })}>
            <ArrowLeft className="size-4" />
            Back to Orders
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
