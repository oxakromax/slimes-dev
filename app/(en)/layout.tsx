import { RootHtml, buildMetadata } from "@/components/site/Root";
import "../globals.css";

export { viewport } from "@/components/site/Root";
export const metadata = buildMetadata("en");

export default function EnglishRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootHtml lang="en">{children}</RootHtml>;
}
