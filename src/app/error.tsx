"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="py-16 text-center">
      <h1 className="text-3xl font-bold">This page did not load</h1>
      <p className="mb-6 mt-3 text-mist">The problem is on our side. Your box and gifts are not affected.</p>
      <button type="button" className="btn" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
