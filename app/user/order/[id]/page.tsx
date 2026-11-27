"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatNepaliDateInEnglish } from "@/lib/nepali-format-date";
import { useMyOrder } from "@/hooks/api/orders";
import { useParams, useSearchParams } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { Suspense } from "react";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { usePayWithEsewa } from "@/hooks/api/payments";
import { handleError } from "@/lib/zod-error";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import SecondaryNavbar from "@/components/custom/secondary-navbar";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";

type JsonObject = Prisma.JsonObject;

const PAYMENT_BANNERS = {
  paid: {
    icon: CheckCircle2,
    title: "Payment successful",
    text: "Your eSewa payment was received and your order is confirmed.",
    className: "border-green-200 bg-green-50 text-green-900",
  },
  pending: {
    icon: Clock,
    title: "Payment pending",
    text: "eSewa has not confirmed the payment yet. Check back in a few minutes.",
    className: "border-yellow-200 bg-yellow-50 text-yellow-900",
  },
  failed: {
    icon: XCircle,
    title: "Payment failed",
    text: "The eSewa payment was cancelled or failed. You can try again below.",
    className: "border-red-200 bg-red-50 text-red-900",
  },
  error: {
    icon: XCircle,
    title: "Couldn't verify payment",
    text: "Something went wrong while confirming your payment. If you were charged, contact support with your order number.",
    className: "border-red-200 bg-red-50 text-red-900",
  },
} as const;

/** Shows the outcome eSewa redirected back with (`?payment=paid|failed|pending|error`). */
function PaymentResultBanner() {
  const outcome = useSearchParams().get("payment");
  const banner =
    outcome && outcome in PAYMENT_BANNERS
      ? PAYMENT_BANNERS[outcome as keyof typeof PAYMENT_BANNERS]
      : null;
  if (!banner) return null;

  const Icon = banner.icon;
  return (
    <Alert className={`mb-6 ${banner.className}`}>
      <Icon className="h-4 w-4" />
      <AlertTitle>{banner.title}</AlertTitle>
      <AlertDescription>{banner.text}</AlertDescription>
    </Alert>
  );
}

interface ShippingAddress {
  fullName: string;
  phoneNumber1: string;
  phoneNumber2?: string;
  addressLine1: string;
  addressLine2?: string;
  country: string;
  state: string;
  district: string;
  city?: string;
  village?: string;
  street: string;
  zipCode?: string;
  addressType: "HOME" | "WORK" | "OTHER";
}

export default function OrderDetailsPage() {
  const params = useParams();
  const orderId = params.id as string;

  const getMyOrders = useMyOrder(orderId, {
    enabled: Boolean(params.id),
  });

  const order = getMyOrders.data;
  const payWithEsewa = usePayWithEsewa();

  const canPayWithEsewa =
    order?.payment?.method === "ESEWA" &&
    order.payment.status !== "PAID" &&
    order.payment.status !== "REFUNDED" &&
    order.status !== "CANCELLED";

  // console.log("order", order?.createdAt);

  const shippingAddress = order?.shippingAddress as JsonObject | null;

  if (shippingAddress) {
    // Cast to ShippingAddress explicitly
    // @ts-ignore
    const typedShippingAddress = shippingAddress as ShippingAddress;
    return (
      <>
        <SecondaryNavbar pageName="Order Details"/>
        <div className="custom-layout mb-16">
          <Suspense fallback={null}>
            <PaymentResultBanner />
          </Suspense>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 shadow-none">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between mb-4">
                  <span>Order Number:</span>
                  <span className="font-semibold">{order?.orderNumber}</span>
                </div>
                <div className="flex justify-between mb-4">
                  <span>Date:</span>
                  <span>{formatNepaliDateInEnglish(order?.createdAt)}</span>
                </div>
                <div className="flex justify-between mb-4">
                  <span>Status:</span>
                  <Badge
                    variant={
                      order?.status === "PENDING" ? "secondary" : "outline"
                    }
                  >
                    {order?.status}
                  </Badge>
                </div>
                <Separator className="my-4" />
                <h3 className="font-semibold mb-2">Items</h3>
                <div className="space-y-4">
                  {order?.items.map((item, index) => (
                    <div key={item.id} className="flex items-center space-x-4">
                      <div className="relative w-16 h-16 shrink-0 cursor-pointer">
                        <Link
                          href={`/product/${item.product.id}`}
                          className="block"
                        >
                          <Image
                            src={item.product.image || "/placeholder.svg"}
                            alt={item.product.name}
                            fill
                            className="object-cover rounded-md transition-transform hover:scale-105"
                          />
                        </Link>
                      </div>
                      <div className="grow">
                        <h3 className="font-medium">{item.product.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          Quantity: {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold">
                        रु. {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <Separator className="my-4" />
                <div className="flex justify-between mb-2">
                  <span>Subtotal:</span>
                  <span>रु. {order?.subTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Shipping:</span>
                  <span>रु. {order?.shippingCost?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Tax:</span>
                  <span>रु. {order?.tax?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold mt-4">
                  <span>Total:</span>
                  <span>रु. {order?.total.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
            <div className="space-y-6">
              <Card className="shadow-none">
                <CardHeader>
                  <CardTitle>Shipping Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>{typedShippingAddress.fullName}</p>
                  <p>{typedShippingAddress.addressLine1}</p>
                  <p>
                    {typedShippingAddress.city}, {typedShippingAddress.state}
                  </p>
                  <p>{typedShippingAddress.country}</p>
                  <p>Phone: {typedShippingAddress.phoneNumber1}</p>
                </CardContent>
              </Card>
              <Card className="shadow-none">
                <CardHeader>
                  <CardTitle>Payment Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between mb-2">
                    <span>Method:</span>
                    <span>{order?.payment?.method}</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span>Status:</span>
                    <Badge
                      variant={
                        order?.payment?.status === "FAILED"
                          ? "destructive"
                          : order?.payment?.status === "PENDING"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {order?.payment?.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>Amount:</span>
                    <span>रु. {order?.payment?.amount.toFixed(2)}</span>
                  </div>
                  {canPayWithEsewa && (
                    <Button
                      className="mt-4 w-full bg-[#60bb46] text-white hover:bg-[#4fa037]"
                      disabled={payWithEsewa.isPending || payWithEsewa.isSuccess}
                      onClick={() =>
                        payWithEsewa.mutate(
                          { orderId },
                          { onError: (error) => handleError(error) }
                        )
                      }
                    >
                      {payWithEsewa.isPending || payWithEsewa.isSuccess ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Redirecting to eSewa…
                        </>
                      ) : order?.payment?.status === "FAILED" ? (
                        "Retry payment with eSewa"
                      ) : (
                        "Pay with eSewa"
                      )}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </>
    );
  }
}
