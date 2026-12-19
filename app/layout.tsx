import type { Metadata } from "next";
import "./standard.css";

export const metadata: Metadata = {
  title: "LeaseForms Standard | Commercial lease clauses",
  description: "Read and compare commercial lease clauses, preview sample wording, and discuss a specific clause version.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
