import Counter from "./Counter";
import { tools } from "@/data/items";

const toolMeta = tools.find((item) => item.slug === "sample-tool");

export const metadata = {
  title: toolMeta?.title.en || "Text counter",
  description: toolMeta?.description.en || "Count words, characters and reading time.",
  alternates: { canonical: "/tools/sample-tool" },
};

export default function Page() {
  return <Counter />;
}
