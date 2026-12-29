export function ErrorText({ children }: { children: string }) {
  return (
    <p role="alert" className="text-[#ffb59c]">
      {children}
    </p>
  );
}
export const OFFLINE = "That did not go through. Check your connection and try again.";
export const OFFLINE_SAFE = "No signal. Your card is safe on this phone. Try again in a moment.";
