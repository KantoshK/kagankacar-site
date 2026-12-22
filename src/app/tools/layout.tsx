import BackToTools from "@/components/BackToTools";

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BackToTools />
      {children}
    </>
  );
}
