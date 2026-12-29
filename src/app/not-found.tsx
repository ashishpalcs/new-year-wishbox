import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-4xl">There is nothing here</h1>
      <p className="mb-6 mt-3 text-mist">The link may be incomplete. Ask for it once more, or start from the first page.</p>
      <Link href="/" className="btn w-full">
        Go to the first page
      </Link>
    </div>
  );
}
