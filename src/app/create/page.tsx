import type { Metadata } from "next";
import { CreateForm } from "./CreateForm";

const title = "Make a wish box";
const description = "Create your free New Year wish box and share its link on WhatsApp Status or Instagram Story. Friends send secret wishes and cards sealed until midnight.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/create" },
  openGraph: { type: "website", siteName: "Wish Box", title: `${title} | Wish Box`, description, url: "/create", images: [{ url: "/preview/home.jpg", width: 1000, height: 525, alt: "Create a New Year wish box" }] },
  twitter: { card: "summary_large_image", title: `${title} | Wish Box`, description, images: ["/preview/home.jpg"] },
};
export default function Page() {
  return <CreateForm />;
}
