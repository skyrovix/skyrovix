import { supabase } from "@/lib/db-client";
import { PAYMENT } from "./constants";
import { validateCouponServer } from "./fee-service";

export type CouponResult = {
  valid: boolean;
  code?: string;
  discountType?: "percentage" | "fixed" | "free";
  discountValue?: number;
  discountAmount?: number;
  originalAmount: number;
  finalAmount: number;
  source?: string;
  label?: string;
  error?: string;
};

export type CouponRow = {
  id: string;
  code: string;
  description: string;
  discount_type: "percentage" | "fixed" | "free";
  discount_value: number;
  applies_to?: "both" | "course" | "internship" | "certificate" | "application" | "premium_plan" | "all";
  max_uses: number;
  current_uses: number;
  single_use_per_user?: boolean;
  min_amount?: number;
  max_discount_amount: number | null;
  expires_at: string | null;
  is_active: boolean;
  applicable_domains: string[] | null;
  created_at: string;
};

export function calculateDiscountedAmount(
  originalAmount: number,
  discountType: "percentage" | "fixed" | "free",
  discountValue: number,
  maxDiscountAmount?: number | null,
): number {
  if (discountType === "free") return 0;
  let discount = discountType === "percentage"
    ? (originalAmount * discountValue) / 100
    : discountValue;
  if (maxDiscountAmount != null && discount > maxDiscountAmount) {
    discount = maxDiscountAmount;
  }
  if (discount > originalAmount) discount = originalAmount;
  return Math.max(0, Math.round((originalAmount - discount) * 100) / 100);
}

export function formatDiscount(
  discountType: "percentage" | "fixed" | "free",
  discountValue: number,
): string {
  if (discountType === "free" || (discountType === "percentage" && discountValue >= 100)) {
    return "100% FREE";
  }
  return discountType === "percentage" ? `${discountValue}%` : `₹${discountValue}`;
}

export async function validateCoupon(
  code: string,
  domain?: string,
  amount?: number,
  userId?: string,
  target: "certificate" | "application" = "certificate"
): Promise<CouponResult> {
  const originalAmount = amount ?? PAYMENT.amount;

  try {
    const res = await validateCouponServer({
      data: {
        code: code.trim(),
        domain,
        userId,
        target,
      },
    });
    return res;
  } catch (err: any) {
    console.warn("[validateCoupon] ServerFn failed, falling back to /api/coupons/validate:", err.message);
    try {
      const resp = await fetch("/api/coupons/validate", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim(),
          amount: originalAmount,
          platform: "internship",
          userId,
          target,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json.valid) {
        return {
          valid: false,
          originalAmount,
          finalAmount: originalAmount,
          error: json.error || "Invalid coupon code.",
        };
      }
      return {
        valid: true,
        code: json.code || code.trim().toUpperCase(),
        discountType: json.discountType,
        discountValue: Number(json.discountValue || 0),
        discountAmount: Number(json.discountAmount || 0),
        originalAmount: Number(json.originalAmount ?? originalAmount),
        finalAmount: Number(json.finalAmount ?? originalAmount),
      };
    } catch {
      return { valid: false, originalAmount, finalAmount: originalAmount, error: "Unable to validate coupon right now." };
    }
  }
}
