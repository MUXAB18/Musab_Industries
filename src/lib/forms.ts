import { z } from "zod";

const optionalNumber = z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().positive("Enter a price above zero").max(10_000_000).optional());
const opt = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

export const quoteSchema = z.object({
  business: z.enum(["clothing", "leather", "surgical"]).default("clothing"),
  name: z.string().trim().min(2, "Enter your name").max(100),
  company: z.string().trim().min(2, "Enter your company or brand").max(140),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(160),
  phone: opt(40),
  country: z.string().trim().min(2, "Choose your country").max(80),
  companyWebsite: opt(200).refine((v) => !v || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v), "Enter a web address, for example brand.com"),
  category: z.string().trim().min(2, "Pick a product type").max(80),
  quantity: z.coerce.number().int().min(1, "Enter a quantity").max(10_000_000),
  targetPrice: optionalNumber,
  details: z.string().trim().min(10, "Describe what you need in a few words").max(4000),
  utm: z.string().max(2000).optional(),
  referrer: z.string().max(500).optional(),
  fax: z.string().max(200).optional(), // honeypot
});
export type QuoteInput = z.infer<typeof quoteSchema>;
