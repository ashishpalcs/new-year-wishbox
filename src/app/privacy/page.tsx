import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Wish Box keeps New Year wishes, anonymous gifts, photos, voice notes, and standalone cards private with no accounts or tracking.",
  alternates: { canonical: "/privacy" },
};
export default function Page() {
  return (
    <div className="mx-auto max-w-xl space-y-4 text-lg">
      <h1 className="text-5xl">Privacy</h1>
      <p>There are no accounts, no adverts and no tracking. Here is what we keep, and who can see it.</p>
      <h2 className="pt-3 text-3xl">Wish boxes</h2>
      <p>We store the owner&rsquo;s name, the line for friends, the look of the box and its time zone. For each gift we store its design, card, words, promise, photo, voice and the sender&rsquo;s name.</p>
      <p>Anyone with a box&rsquo;s link can see the owner&rsquo;s name, the line for friends, the box and how many gifts are in it. Sender names are never shown there. Only someone with the private code can see what is inside a gift, and only after the box opens.</p>
      <p>If you send a gift without your name, we do not save your name. Your words, photo or voice could still give you away.</p>
      <p>When the owner answers a gift, the answer is shown on the phone the gift was sent from. The sender may take a gift back until the box opens.</p>
      <h2 className="pt-3 text-3xl">Cards sent on their own</h2>
      <p>Anyone who has the link to a card can open it, so share it with care. Search engines are asked to stay away. The phone that made a card can delete it, and cards stop opening after about four months and are then deleted.</p>
      <h2 className="pt-3 text-3xl">Photos and voices</h2>
      <p>Your phone makes a photo small and removes the place where it was taken before it is sent. The microphone is on only while you record. Pictures and videos for your Status are made on your phone and are not sent to us, except for the small picture shown above a link.</p>
      <h2 className="pt-3 text-3xl">On your phone</h2>
      <p>One cookie keeps you signed in to your box. Your browser also remembers your private code, a card you have not finished, the gifts you sent, and whether the music is off. Signing out or deleting your box removes its code from the phone.</p>
      <h2 className="pt-3 text-3xl">Good to know</h2>
      <p>To stop spam, we count actions using a scrambled form of your network address and delete the counts after about a day. Wishes are not end-to-end encrypted, so whoever runs this site could technically read them. You can delete any gift, or your whole box, at any time.</p>
    </div>
  );
}
