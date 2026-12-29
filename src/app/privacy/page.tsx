import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };
export default function Page() {
  return (
    <div className="max-w-xl space-y-4 text-lg">
      <h1 className="text-5xl">Privacy</h1>
      <p>We store the box owner&rsquo;s name, greeting and time zone, and each gift&rsquo;s design, card, message and sender name. There are no accounts, adverts or tracking.</p>
      <p>If you send a gift anonymously, your name is not saved. What you write could still give you away.</p>
      <p>Anyone with a box&rsquo;s link can see the owner&rsquo;s name, the greeting, the gift designs and how many gifts there are. Sender names are never shown there. Only someone with the private code can see a gift&rsquo;s card, message and sender, and only after the box opens. Messages are not end-to-end encrypted, so whoever runs this site could technically access them.</p>
      <p>To stop spam, we count actions using a scrambled form of your network address. These counts are cleared after a day, the next time someone uses the site.</p>
      <p>One cookie keeps you signed in to your box. Your browser also remembers which songs have played and whether you turned music off. You can delete any gift, or your whole box, from the box page.</p>
    </div>
  );
}
