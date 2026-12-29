import type { Metadata } from "next";
import { CreateForm } from "./CreateForm";

export const metadata: Metadata = { title: "Make a wish box" };
export default function Page() {
  return <CreateForm />;
}
