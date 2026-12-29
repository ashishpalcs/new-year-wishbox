"use client";

export function PrintButton() {
  return (
    <div className="book-buttons mx-auto mt-4 max-w-md text-center">
      <button type="button" className="btn w-full" onClick={() => window.print()}>
        Print, or save as a PDF
      </button>
      <p className="mt-2 text-mist">In the print window, choose “Save as PDF” to keep it on your phone.</p>
    </div>
  );
}
