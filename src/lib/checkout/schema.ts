import { z } from "zod";
import { locales } from "@/i18n/routing";
import { isBlockedCountry, isEuCountry } from "@/lib/countries";

/**
 * Checkout form schema shared by the browser (React Hook Form) and the server action.
 * Error messages are translation keys from the "Checkout.errors" namespace.
 */
export const ERR = {
  required: "required",
  email: "email",
  phone: "phone",
  country: "country",
  countryBlocked: "countryBlocked",
  postalCode: "postalCode",
  vatId: "vatId",
  consent: "consent",
  paymentMethod: "paymentMethod",
  tooLong: "tooLong",
  cart: "cart",
} as const;
export type CheckoutErrorKey = (typeof ERR)[keyof typeof ERR];

const text = (max = 200) => z.string().trim().max(max, ERR.tooLong);
const requiredText = (max = 200) => text(max).min(1, ERR.required);

export const countryCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/, ERR.country)
  .refine((c) => !isBlockedCountry(c), ERR.countryBlocked);

export const addressSchema = z.object({
  fullName: requiredText(120),
  company: text(160).optional().default(""),
  street: requiredText(200),
  postalCode: requiredText(20).regex(/^[A-Za-z0-9 -]{2,12}$/, ERR.postalCode),
  city: requiredText(100),
  region: text(100).optional().default(""),
  country: countryCodeSchema,
});
export type AddressInput = z.infer<typeof addressSchema>;

export const cartLineSchema = z.object({
  productId: z.uuid(ERR.cart),
  qty: z.number().int().min(1).max(9999),
});

export const checkoutSchema = z
  .object({
    locale: z.enum(locales),
    customerType: z.enum(["consumer", "business"]),
    email: z.string().trim().toLowerCase().min(1, ERR.required).max(254, ERR.tooLong).pipe(z.email(ERR.email)),
    phone: requiredText(32).regex(/^\+?[0-9 ()-]{6,32}$/, ERR.phone),
    companyName: text(160).optional().default(""),
    vatId: text(32).optional().default(""),
    billing: addressSchema,
    shippingSameAsBilling: z.boolean(),
    shipping: addressSchema.optional(),
    paymentMethod: z.enum(["stripe", "bank_transfer"], { error: ERR.paymentMethod }),
    acceptTerms: z.literal(true, { error: ERR.consent }),
    noReexport: z.literal(true, { error: ERR.consent }),
    businessPurpose: z.boolean().optional().default(false),
    endUser: z
      .object({
        name: text(160),
        country: text(2),
        intendedUse: text(500),
      })
      .optional(),
    lines: z.array(cartLineSchema).min(1, ERR.cart).max(50, ERR.cart),
  })
  .superRefine((v, ctx) => {
    const business = v.customerType === "business";
    if (business && !v.companyName) ctx.addIssue({ code: "custom", path: ["companyName"], message: ERR.required });
    if (business && !v.vatId) ctx.addIssue({ code: "custom", path: ["vatId"], message: ERR.required });
    if (business && v.vatId && !/^[A-Za-z0-9 .-]{4,20}$/.test(v.vatId)) {
      ctx.addIssue({ code: "custom", path: ["vatId"], message: ERR.vatId });
    }
    if (business && !v.businessPurpose) {
      ctx.addIssue({ code: "custom", path: ["businessPurpose"], message: ERR.consent });
    }
    if (!business && v.paymentMethod === "bank_transfer") {
      ctx.addIssue({ code: "custom", path: ["paymentMethod"], message: ERR.paymentMethod });
    }
    if (!v.shippingSameAsBilling && !v.shipping) {
      ctx.addIssue({ code: "custom", path: ["shipping", "street"], message: ERR.required });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

/** Effective delivery address. */
export function shippingAddressOf(data: CheckoutData): AddressInput {
  return data.shippingSameAsBilling || !data.shipping ? data.billing : data.shipping;
}

/** EU business outside Poland → VAT number is checked in VIES (reverse charge). */
export function needsViesCheck(customerType: "consumer" | "business", billingCountry: string) {
  return customerType === "business" && isEuCountry(billingCountry) && billingCountry.toUpperCase() !== "PL";
}

/** End-user statement fields are complete. */
export function hasEndUserStatement(data: Pick<CheckoutData, "endUser">) {
  return Boolean(data.endUser?.name && data.endUser.country && data.endUser.intendedUse);
}
