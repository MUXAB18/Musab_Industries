import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";

export const quoteSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  company: z.string().trim().min(2, "Enter your company or brand").max(140),
  email: z.string().trim().email("Enter a valid email").max(160),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  category: z.enum(["Streetwear and casual", "Uniforms and workwear", "Sportswear", "Private label and OEM", "Other"]),
  quantity: z.coerce.number().int().min(1, "Enter a quantity").max(10_000_000),
  details: z.string().trim().min(10, "Describe what you need in a few words").max(4000),
  website: z.string().max(200).optional(), // honeypot, rejected in the route
});
export type QuoteInput = z.infer<typeof quoteSchema>;
export type Status = "new" | "contacted" | "quoted" | "closed";
export type Quote = Omit<QuoteInput, "website"> & { id: string; createdAt: string; status: Status; files?: string[] };

const FILE = path.join(process.cwd(), "data", "quotes.json");
let chain: Promise<unknown> = Promise.resolve();
const locked = <T,>(fn: () => Promise<T>): Promise<T> => {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
};

async function read(): Promise<Quote[]> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")) as Quote[]; } catch { return []; }
}
async function write(list: Quote[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = FILE + "." + process.pid + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(list, null, 2));
  await fs.rename(tmp, FILE);
}

export const addQuote = (input: QuoteInput, id: string = randomUUID(), files: string[] = []) => locked(async () => {
  const { website: _h, ...rest } = input; void _h;
  const q: Quote = { ...rest, id, createdAt: new Date().toISOString(), status: "new", ...(files.length ? { files } : {}) };
  const list = await read();
  list.unshift(q);
  await write(list);
  return q;
});
export const listQuotes = () => locked(read);
export const setStatus = (id: string, status: Status) => locked(async () => {
  const list = await read();
  const q = list.find((x) => x.id === id);
  if (q) { q.status = status; await write(list); }
});
