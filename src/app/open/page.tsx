import type { Metadata } from "next";
import { CodeForm } from "./CodeForm";

export const metadata: Metadata = { title: "Open my box" };
export default function Page() {
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-4xl font-bold">Open your wish box</h1>
      <p className="mb-6 mt-3 text-mist">Enter the private code you saved when you made it.</p>
      <CodeForm />
    </div>
  );
}
