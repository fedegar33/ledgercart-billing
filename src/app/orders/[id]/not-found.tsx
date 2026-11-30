import Link from "next/link";
import { ArrowLeft, FileX2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function OrderNotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-12">
      <Card>
        <CardHeader className="items-center justify-items-center text-center">
          <div className="mb-2 flex size-11 items-center justify-center rounded-full border bg-muted text-muted-foreground">
            <FileX2 className="size-5" />
          </div>
          <CardTitle className="text-lg">Order not found</CardTitle>
          <CardDescription>
            This order ID does not match any record in the billing ledger. Check
            the order identifier or return to the full order directory.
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
