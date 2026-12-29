export function ErrorText({ children }: { children: string }) {
  return (
    <p role="alert" className="text-[#ffb3a1]">
      {children}
    </p>
  );
}
export const OFFLINE = "That did not go through. Check your connection and try again.";
