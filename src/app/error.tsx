"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  // A file that failed to load is only asked for again after a reload. Without a signal that would lose the page.
  const again = () => (navigator.onLine ? location.reload() : retry());
  return (
    <div className="py-16 text-center">
      <h1 className="text-3xl">This page did not load</h1>
      <p className="mb-6 mt-3 text-mist">The problem is on our side. Your box and gifts are not affected.</p>
      <button type="button" className="btn" onClick={again}>
        Try again
      </button>
    </div>
  );
}
