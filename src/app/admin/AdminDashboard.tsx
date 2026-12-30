"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PhotoPrint } from "@/components/PhotoPrint";
import { VoicePlayer } from "@/components/VoicePlayer";
import type { AdminBox, AdminCard, AdminGift, AdminStats } from "@/lib/admin-store";
import { adminSignOut } from "./actions";

type Tab = "wishes" | "boxes" | "cards";
type Filter = "all" | "photo" | "voice" | "anon" | "promise";

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));

function csvCell(value: unknown) {
  const s = String(value ?? "").replace(/\r?\n/g, " ");
  return `"${s.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, rows: unknown[][]) {
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminDashboard({
  stats,
  boxes,
  gifts,
  cards,
}: {
  stats: AdminStats;
  boxes: AdminBox[];
  gifts: AdminGift[];
  cards: AdminCard[];
}) {
  const [tab, setTab] = useState<Tab>("wishes");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedBoxSlug, setSelectedBoxSlug] = useState<string>("");

  const q = search.trim().toLowerCase();

  const filteredGifts = useMemo(() => {
    return gifts.filter((g) => {
      if (selectedBoxSlug && g.boxSlug !== selectedBoxSlug) return false;
      if (filter === "photo" && !g.hasPhoto) return false;
      if (filter === "voice" && !g.hasVoice) return false;
      if (filter === "anon" && g.senderName !== null) return false;
      if (filter === "promise" && !g.promise) return false;
      if (!q) return true;
      return [
        g.ownerName,
        g.boxSlug,
        g.senderName ?? "anonymous",
        g.message,
        g.promise ?? "",
        g.cardTitle,
        g.giftType,
      ].some((field) => field.toLowerCase().includes(q));
    });
  }, [gifts, selectedBoxSlug, filter, q]);

  const filteredBoxes = useMemo(() => {
    if (!q) return boxes;
    return boxes.filter((b) =>
      [b.ownerName, b.slug, b.greeting, b.timezone, b.theme].some((field) =>
        field.toLowerCase().includes(q),
      ),
    );
  }, [boxes, q]);

  const filteredCards = useMemo(() => {
    return cards.filter((c) => {
      if (filter === "photo" && !c.hasPhoto) return false;
      if (filter === "voice" && !c.hasVoice) return false;
      if (filter === "promise" && !c.promise) return false;
      if (!q) return true;
      return [c.toName, c.senderName, c.slug, c.message, c.promise ?? ""].some((field) =>
        field.toLowerCase().includes(q),
      );
    });
  }, [cards, filter, q]);

  const handleExport = () => {
    if (tab === "wishes") {
      downloadCsv("wishbox-wishes.csv", [
        ["Created At", "Box Owner", "Box Slug", "Sender", "Gift Type", "Card Title", "Message", "Promise", "Reply", "Has Photo", "Has Voice", "Opened At"],
        ...filteredGifts.map((g) => [
          g.createdAt,
          g.ownerName,
          g.boxSlug,
          g.senderName ?? "Anonymous",
          g.giftType,
          g.cardTitle,
          g.message,
          g.promise ?? "",
          g.reply ?? "",
          g.hasPhoto ? "yes" : "no",
          g.hasVoice ? "yes" : "no",
          g.openedAt ?? "",
        ]),
      ]);
    } else if (tab === "boxes") {
      downloadCsv("wishbox-boxes.csv", [
        ["Created At", "Owner Name", "Slug", "Greeting", "Theme", "Timezone", "Unlock At", "Unlocked", "Gifts", "Photos", "Voices"],
        ...filteredBoxes.map((b) => [
          b.createdAt,
          b.ownerName,
          b.slug,
          b.greeting,
          b.theme,
          b.timezone,
          b.unlockAt,
          b.unlocked ? "yes" : "no",
          b.giftCount,
          b.photoCount,
          b.voiceCount,
        ]),
      ]);
    } else {
      downloadCsv("wishbox-cards.csv", [
        ["Created At", "Slug", "To", "From", "Message", "Promise", "Expired", "Has Photo", "Has Voice"],
        ...filteredCards.map((c) => [
          c.createdAt,
          c.slug,
          c.toName,
          c.senderName,
          c.message,
          c.promise ?? "",
          c.expired ? "yes" : "no",
          c.hasPhoto ? "yes" : "no",
          c.hasVoice ? "yes" : "no",
        ]),
      ]);
    }
  };

  const totalMedia = stats.photos + stats.voices + stats.previews;
  const mediaPct = Math.min(100, (stats.mediaBytes / (500 * 1024 * 1024)) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl sm:text-5xl">Admin Dashboard</h1>
          <p className="mt-1 text-mist">Overview of all wish boxes, wishes, cards, and media files.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExport} className="btn-quiet text-sm">
            Export CSV
          </button>
          <form action={adminSignOut}>
            <button type="submit" className="btn-quiet text-sm">
              Sign out
            </button>
          </form>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-panel p-4">
          <p className="text-xs uppercase tracking-wide text-mist">Wish boxes</p>
          <p className="mt-1 font-display text-3xl text-gold">{stats.boxes}</p>
          <p className="text-xs text-mist">+{stats.boxesToday} in 24h</p>
        </div>
        <div className="rounded-2xl bg-panel p-4">
          <p className="text-xs uppercase tracking-wide text-mist">Box wishes</p>
          <p className="mt-1 font-display text-3xl text-gold">{stats.gifts}</p>
          <p className="text-xs text-mist">+{stats.giftsToday} in 24h</p>
        </div>
        <div className="rounded-2xl bg-panel p-4">
          <p className="text-xs uppercase tracking-wide text-mist">Standalone cards</p>
          <p className="mt-1 font-display text-3xl text-gold">{stats.cards}</p>
          <p className="text-xs text-mist">+{stats.cardsToday} in 24h</p>
        </div>
        <div className="rounded-2xl bg-panel p-4">
          <p className="text-xs uppercase tracking-wide text-mist">Media files</p>
          <p className="mt-1 font-display text-3xl text-gold">{totalMedia}</p>
          <p className="text-xs text-mist">
            {formatBytes(stats.mediaBytes)} ({stats.photos}p · {stats.voices}v · {stats.previews} prev)
          </p>
        </div>
      </div>

      {/* Storage bar */}
      <div className="rounded-2xl bg-panel px-4 py-3">
        <div className="mb-1.5 flex items-center justify-between text-xs text-mist">
          <span>Media storage used</span>
          <span>{formatBytes(stats.mediaBytes)} / 500 MB ({mediaPct.toFixed(1)}%)</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-night">
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${mediaPct}%` }} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line/40 pb-3">
        <button
          type="button"
          onClick={() => setTab("wishes")}
          className={tab === "wishes" ? "btn min-h-10 px-5 py-1.5 text-base" : "btn-quiet min-h-10 px-5 py-1.5 text-base"}
        >
          All wishes ({gifts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("boxes")}
          className={tab === "boxes" ? "btn min-h-10 px-5 py-1.5 text-base" : "btn-quiet min-h-10 px-5 py-1.5 text-base"}
        >
          Wish boxes ({boxes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("cards")}
          className={tab === "cards" ? "btn min-h-10 px-5 py-1.5 text-base" : "btn-quiet min-h-10 px-5 py-1.5 text-base"}
        >
          Standalone cards ({cards.length})
        </button>
      </div>

      {/* Search & filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search names, wishes, promises, or links…"
            className="field min-w-0 flex-1 py-2 text-base"
          />
          {selectedBoxSlug && tab === "wishes" && (
            <button
              type="button"
              onClick={() => setSelectedBoxSlug("")}
              className="btn-quiet min-h-10 px-4 py-1.5 text-sm"
            >
              Box: {selectedBoxSlug} ✕
            </button>
          )}
        </div>

        {(tab === "wishes" || tab === "cards") && (
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All"],
                ["photo", "Has photo"],
                ["voice", "Has voice"],
                ["promise", "Has promise"],
                ...(tab === "wishes" ? [["anon", "Anonymous"]] : []),
              ] as [Filter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`cursor-pointer rounded-full border px-3.5 py-1 text-sm font-semibold transition-colors ${
                  filter === key
                    ? "border-gold bg-gold text-night"
                    : "border-line text-mist hover:border-gold hover:text-cream"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Wishes list */}
      {tab === "wishes" && (
        <div className="space-y-4">
          {filteredGifts.length === 0 ? (
            <p className="panel text-center text-mist">No wishes match your filter.</p>
          ) : (
            filteredGifts.map((g) => (
              <article key={g.id} className="panel space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold text-cream">
                      From{" "}
                      <span className={g.senderName ? "text-gold" : "italic text-mist"}>
                        {g.senderName ?? "Anonymous"}
                      </span>{" "}
                      <span className="text-mist">→</span>{" "}
                      <Link href={`/b/${g.boxSlug}`} className="link text-gold">
                        {g.ownerName}
                      </Link>
                    </p>
                    <p className="text-xs text-mist">
                      {formatDate(g.createdAt)} · Gift: {g.giftType} · Card: {g.cardTitle}
                      {g.cardSong !== "none" ? ` · Song: ${g.cardSong}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="rounded-full border border-line px-2.5 py-0.5 text-mist">
                      {g.openedAt ? "Opened" : g.boxUnlocked ? "Unlocked" : "Sealed"}
                    </span>
                    {g.hasPhoto && (
                      <span className="rounded-full border border-gold/60 px-2.5 py-0.5 text-gold">
                        Photo ({formatBytes(g.photoSize)})
                      </span>
                    )}
                    {g.hasVoice && (
                      <span className="rounded-full border border-gold/60 px-2.5 py-0.5 text-gold">
                        Voice ({formatBytes(g.voiceSize)})
                      </span>
                    )}
                  </div>
                </div>

                {g.message ? (
                  <p className="whitespace-pre-wrap rounded-xl bg-night/70 p-3.5 text-base leading-relaxed text-cream">
                    {g.message}
                  </p>
                ) : (
                  <p className="text-sm italic text-mist">(No written message — voice wish only)</p>
                )}

                {g.promise && (
                  <p className="rounded-xl border border-gold/40 bg-dusk/50 px-3.5 py-2 text-sm text-cream">
                    <span className="font-semibold text-gold">Promise:</span> {g.promise}
                  </p>
                )}

                {g.reply && (
                  <p className="text-sm text-mist">
                    <span className="font-semibold text-cream">Owner reply:</span> {g.reply}
                  </p>
                )}

                {(g.hasPhoto || g.hasVoice) && (
                  <div className="grid gap-4 pt-2 sm:grid-cols-2">
                    {g.hasPhoto && (
                      <div className="space-y-1.5">
                        <PhotoPrint
                          source={`/api/admin/media/gift/${g.id}/photo`}
                          alt={`Photo from ${g.senderName ?? "Anonymous"} to ${g.ownerName}`}
                        />
                        <a
                          href={`/api/admin/media/gift/${g.id}/photo?download=1`}
                          className="link inline-block text-xs text-mist"
                        >
                          Download photo ({formatBytes(g.photoSize)})
                        </a>
                      </div>
                    )}
                    {g.hasVoice && (
                      <div className="space-y-1.5 self-center">
                        <VoicePlayer
                          source={`/api/admin/media/gift/${g.id}/voice`}
                          label={`Voice wish from ${g.senderName ?? "Anonymous"}`}
                        />
                        <a
                          href={`/api/admin/media/gift/${g.id}/voice?download=1`}
                          className="link inline-block text-xs text-mist"
                        >
                          Download voice file ({formatBytes(g.voiceSize)})
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* Wish boxes list */}
      {tab === "boxes" && (
        <div className="space-y-3">
          {filteredBoxes.length === 0 ? (
            <p className="panel text-center text-mist">No wish boxes match your search.</p>
          ) : (
            filteredBoxes.map((b) => (
              <article key={b.id} className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  {b.hasPreview && (
                    // eslint-disable-next-line @next/next/no-img-element -- admin preview image
                    <img
                      src={`/api/admin/media/box/${b.id}/preview`}
                      alt={`Preview for ${b.ownerName}'s box`}
                      className="size-16 shrink-0 rounded-xl border border-line object-cover"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl text-gold">{b.ownerName}</h2>
                      <span className="rounded-full border border-line px-2 py-0.5 text-xs text-mist">
                        {b.unlocked ? "Open" : "Sealed"}
                      </span>
                    </div>
                    {b.greeting && <p className="text-sm text-cream">{b.greeting}</p>}
                    <p className="text-xs text-mist">
                      Created {formatDate(b.createdAt)} · Opens {formatDate(b.unlockAt)} ({b.timezone}) · Theme: {b.theme}
                    </p>
                    <p className="text-xs text-mist">
                      {b.giftCount} wish{b.giftCount === 1 ? "" : "es"} · {b.photoCount} photo{b.photoCount === 1 ? "" : "s"} · {b.voiceCount} voice{b.voiceCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBoxSlug(b.slug);
                      setFilter("all");
                      setTab("wishes");
                    }}
                    className="btn-quiet min-h-10 px-4 py-1.5 text-sm"
                  >
                    View wishes
                  </button>
                  <Link href={`/b/${b.slug}`} className="btn-quiet min-h-10 px-4 py-1.5 text-sm">
                    Open box
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Standalone cards list */}
      {tab === "cards" && (
        <div className="space-y-4">
          {filteredCards.length === 0 ? (
            <p className="panel text-center text-mist">No standalone cards match your filter.</p>
          ) : (
            filteredCards.map((c) => (
              <article key={c.id} className="panel space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    {c.hasPreview && (
                      // eslint-disable-next-line @next/next/no-img-element -- admin preview image
                      <img
                        src={`/api/admin/media/card/${c.id}/preview`}
                        alt={`Preview for card ${c.slug}`}
                        className="size-14 shrink-0 rounded-xl border border-line object-cover"
                      />
                    )}
                    <div>
                      <p className="text-lg font-semibold text-cream">
                        From <span className="text-gold">{c.senderName}</span>{" "}
                        {c.toName && (
                          <>
                            <span className="text-mist">→</span> <span className="text-gold">{c.toName}</span>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-mist">
                        {formatDate(c.createdAt)} ·{" "}
                        <Link href={`/c/${c.slug}`} className="link">
                          /c/{c.slug}
                        </Link>
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-mist">
                    {c.expired ? "Expired" : "Active"}
                  </span>
                </div>

                {c.message ? (
                  <p className="whitespace-pre-wrap rounded-xl bg-night/70 p-3.5 text-base leading-relaxed text-cream">
                    {c.message}
                  </p>
                ) : (
                  <p className="text-sm italic text-mist">(No written message — voice wish only)</p>
                )}

                {c.promise && (
                  <p className="rounded-xl border border-gold/40 bg-dusk/50 px-3.5 py-2 text-sm text-cream">
                    <span className="font-semibold text-gold">Promise:</span> {c.promise}
                  </p>
                )}

                {(c.hasPhoto || c.hasVoice) && (
                  <div className="grid gap-4 pt-2 sm:grid-cols-2">
                    {c.hasPhoto && (
                      <div className="space-y-1.5">
                        <PhotoPrint
                          source={`/api/admin/media/card/${c.id}/photo`}
                          alt={`Photo on card from ${c.senderName}`}
                        />
                        <a
                          href={`/api/admin/media/card/${c.id}/photo?download=1`}
                          className="link inline-block text-xs text-mist"
                        >
                          Download photo ({formatBytes(c.photoSize)})
                        </a>
                      </div>
                    )}
                    {c.hasVoice && (
                      <div className="space-y-1.5 self-center">
                        <VoicePlayer
                          source={`/api/admin/media/card/${c.id}/voice`}
                          label={`Voice wish from ${c.senderName}`}
                        />
                        <a
                          href={`/api/admin/media/card/${c.id}/voice?download=1`}
                          className="link inline-block text-xs text-mist"
                        >
                          Download voice file ({formatBytes(c.voiceSize)})
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
