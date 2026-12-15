"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { ImageDrop } from "@/components/studio/image-drop";
import { SelectField, TextField } from "@/components/studio/fields";
import { Button } from "@/components/ui/button";
import { emptyMediaItem, type ListSlot, type MediaItem } from "@/lib/site-contents-schema";
import { youtubeVideoId } from "../../../../shared/youtube-video-id";

type FeedItem = { id: string; title: string };

export function YoutubeOverridesEditor({
  value,
  open,
  onToggle,
  onChange,
}: {
  value: ListSlot;
  open: boolean;
  onToggle: () => void;
  onChange: (value: ListSlot) => void;
}) {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch("/api/kp2/message-feed", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { messages?: FeedItem[] } | null) => setFeed(data?.messages ?? []))
      .catch(() => {});
    return () => controller.abort();
  }, [open]);

  function patch(index: number, update: Partial<MediaItem>) {
    const items = value.items.map((item, i) => (i === index ? { ...item, ...update } : item));
    onChange({ items });
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
      >
        <span>
          <strong className="block">Message videos</strong>
          <span className="text-sm text-muted-foreground">
            Replace individual YouTube videos or their pictures. New messages continue to appear
            automatically.
          </span>
        </span>
        <ChevronDown className={open ? "rotate-180" : ""} />
      </button>
      {open ? (
        <div className="space-y-4 border-t border-border p-4">
          <p className="text-sm text-muted-foreground">
            Choose the message to change, then paste its replacement YouTube link. To change only
            its picture, keep the replacement link the same. Leave the original blank to add a
            message.
          </p>
          {value.items.map((item, index) => (
            <div key={index} className="space-y-3 rounded-lg border border-border p-4">
              <div className="flex items-center justify-between">
                <strong>Message {index + 1}</strong>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ items: value.items.filter((_, i) => i !== index) })}
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  Remove
                </Button>
              </div>
              {feed.length ? (
                <SelectField
                  label="Choose an existing message"
                  value={youtubeVideoId(item.key) ?? ""}
                  onChange={(event) => {
                    const selected = feed.find((message) => message.id === event.target.value);
                    patch(
                      index,
                      selected
                        ? {
                            key: selected.id,
                            url: `https://www.youtube.com/watch?v=${selected.id}`,
                            alt: selected.title,
                          }
                        : { key: "", url: "", alt: "", posterUrl: "" },
                    );
                  }}
                >
                  <option value="">Add a new message or enter a link below</option>
                  {feed.map((message) => (
                    <option key={message.id} value={message.id}>
                      {message.title}
                    </option>
                  ))}
                </SelectField>
              ) : null}
              <TextField
                label="Original YouTube link or ID (leave blank to add)"
                value={item.key ?? ""}
                onChange={(event) => patch(index, { key: event.target.value })}
              />
              <TextField
                label="Replacement YouTube link"
                value={item.url}
                onChange={(event) => patch(index, { url: event.target.value })}
              />
              <TextField
                label="Display title"
                value={item.alt}
                onChange={(event) => patch(index, { alt: event.target.value })}
              />
              <ImageDrop
                label="Custom thumbnail (optional)"
                value={item.posterUrl}
                folder="site-contents"
                subfolder={`kp2/messages/thumbnails/${index + 1}`}
                onChange={(posterUrl) => patch(index, { posterUrl })}
              />
            </div>
          ))}
          {value.items.length < 120 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange({ items: [...value.items, emptyMediaItem("video")] })}
            >
              <Plus className="mr-1 h-4 w-4" />
              Replace or add a message
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
