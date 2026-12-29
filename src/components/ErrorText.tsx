import { useEffect, useState } from "react";

export function ErrorText({ children }: { children: string }) {
  return (
    <p role="alert" className="text-[#ffb59c]">
      {children}
    </p>
  );
}
export const OFFLINE = "That did not go through. Check your connection and try again.";
export const OFFLINE_SAFE = "No signal. Your card is safe on this phone. Try again in a moment.";

const Reload = () => (
  <button type="button" className="link min-h-11 text-left" onClick={() => location.reload()}>
    Reload the page. Your card stays as it is.
  </button>
);
const note = "mb-3 rounded-2xl bg-dusk px-4 py-2";

/** Stands right above the button that sends, so that it is always seen. */
export function SendNote({ error, failures, pending }: { error: string; failures: number; pending: boolean }) {
  if (pending) return <StillSending />;
  if (!error) return null;
  return (
    <div className={note}>
      <ErrorText>{error}</ErrorText>
      {/* Mends a page that was left open while the site itself was updated. */}
      {failures > 1 && <Reload />}
    </div>
  );
}

/** A dead connection gives no answer at all, and a photo on a weak one takes long. */
function StillSending() {
  const [long, setLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLong(true), 20_000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status">
      {long && (
        <div className={note}>
          <p>Still sending. Your card is safe on this phone.</p>
          <Reload />
        </div>
      )}
    </div>
  );
}
