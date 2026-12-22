import Counter from "./Counter";

export const metadata = {
  title: "Text counter",
  description: "Count words, characters and reading time.",
  alternates: { canonical: "/tools/sample-tool" },
};

export default function Page() {
  return <Counter />;
}
