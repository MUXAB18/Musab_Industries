import { QuoteBlock } from "../Blocks";
import In from "../kit/In";

/** The shared quote form, arriving from both sides with the order sheet swinging on its pin. */
export default function Quote(props: Omit<React.ComponentProps<typeof QuoteBlock>, "slug">) {
  return <In className="ss-quote"><QuoteBlock slug="surgical" {...props} /></In>;
}
