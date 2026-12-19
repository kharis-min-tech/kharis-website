"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { MessageCard } from "@/components/LatestMessages";
import { VisitInstead } from "@/components/VisitInstead";
import { MESSAGE_TOPICS, matchesQuery, matchesTopic } from "@/lib/message-filters";
import { buildMessageShelves } from "@/lib/message-shelves";
import type { MessageVideo } from "@/lib/youtube";

const RESULTS_PER_PAGE = 8;
const SHELVES_PER_PAGE = 3;

export function MessageBrowser({
  messages,
  latest,
}: {
  messages: MessageVideo[];
  latest: MessageVideo[];
}) {
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  const [resultLimit, setResultLimit] = useState(RESULTS_PER_PAGE);
  const [shelfLimit, setShelfLimit] = useState(SHELVES_PER_PAGE);
  const [expandedShelves, setExpandedShelves] = useState<Record<string, number>>({});
  const search = useDeferredValue(query.trim());
  const topics = useMemo(
    () =>
      MESSAGE_TOPICS.filter((item) => messages.some((message) => matchesTopic(message, item.id))),
    [messages],
  );
  const filtering = topic !== "all" || search !== "";
  const visible = useMemo(() => {
    return messages.filter(
      (message) =>
        (topic === "all" || matchesTopic(message, topic)) && matchesQuery(message, search),
    );
  }, [messages, search, topic]);
  const visibleRows = useMemo(() => {
    const rows: MessageVideo[][] = [];
    const limited = visible.slice(0, resultLimit);
    for (let index = 0; index < limited.length; index += 4) {
      rows.push(limited.slice(index, index + 4));
    }
    return rows;
  }, [visible, resultLimit]);
  const shelves = useMemo(() => {
    const latestIds = new Set(latest.map((message) => message.id));
    return buildMessageShelves(messages.filter((message) => !latestIds.has(message.id)));
  }, [latest, messages]);
  const topicLabel = MESSAGE_TOPICS.find((item) => item.id === topic)?.label;
  const filterHeading = [
    search ? `“${search}”` : null,
    topicLabel ?? (search ? null : "All messages"),
  ]
    .filter(Boolean)
    .join(" · ");

  const clear = () => {
    setTopic("all");
    setQuery("");
    setResultLimit(RESULTS_PER_PAGE);
  };

  const searchInput = (className: string) => (
    <label className={`kp-filters__search ${className}`}>
      <span className="material-symbols-outlined" aria-hidden="true">
        search
      </span>
      <input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setResultLimit(RESULTS_PER_PAGE);
        }}
        placeholder="Search messages"
        aria-label="Search messages"
        autoComplete="off"
      />
    </label>
  );

  if (messages.length === 0 && latest.length === 0) {
    return (
      <section className="kp-latest" id="latest-messages" aria-label="Latest messages">
        <div className="kp-latest__inner">
          <h2 className="kp-latest__title">Latest messages</h2>
          <VisitInstead title="No messages just yet">
            Teachings show up here after they are preached. Until then, find a branch and come to
            Sunday service.
          </VisitInstead>
        </div>
      </section>
    );
  }

  return (
    <section className="kp-latest" id="latest-messages" aria-label="Latest messages">
      <div className="kp-latest__inner">
        <h2 className="kp-latest__title">Latest messages</h2>
        {searchInput("kp-filters__search--mobile")}
        <div className={`kp-latest__row${filtering ? " kp-latest__row--filtering" : ""}`}>
          {latest.map((message) => (
            <MessageCard key={message.id} message={message} />
          ))}
        </div>

        <div className="kp-filters" aria-label="Filter messages">
          <div className="kp-filters__topics" role="group" aria-label="Filter by topic">
            <button
              type="button"
              className="kp-filters__chip"
              aria-pressed={topic === "all"}
              onClick={() => {
                setTopic("all");
                setResultLimit(RESULTS_PER_PAGE);
              }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                grid_view
              </span>
              All
            </button>
            {topics.map((item) => (
              <button
                key={item.id}
                type="button"
                className="kp-filters__chip"
                aria-pressed={topic === item.id}
                onClick={() => {
                  setTopic(item.id);
                  setResultLimit(RESULTS_PER_PAGE);
                }}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </div>
          {searchInput("kp-filters__search--desktop")}
        </div>

        <div className="kp-browse">
          {filtering && visible.length > 0 ? (
            <div className="kp-browse__results">
              <div className="kp-browse__results-head">
                <h3>{filterHeading}</h3>
                <p aria-live="polite">
                  {visible.length === 1 ? "1 message" : `${visible.length} messages`}
                </p>
                <button type="button" onClick={clear}>
                  Clear
                </button>
              </div>
              <div className="kp-browse__rows">
                {visibleRows.map((row, rowIndex) => (
                  <div key={`filtered-${rowIndex}`} className="kp-browse__grid">
                    {row.map((message) => (
                      <MessageCard key={message.id} message={message} />
                    ))}
                  </div>
                ))}
              </div>
              {visible.length > resultLimit && (
                <div className="kp-browse__count kp-browse__more">
                  <button
                    type="button"
                    onClick={() => setResultLimit((count) => count + RESULTS_PER_PAGE)}
                  >
                    Show more results
                  </button>
                </div>
              )}
            </div>
          ) : filtering ? (
            <div className="kp-browse__empty">
              <h3>No messages match that</h3>
              <p>Try a shorter search or a different word.</p>
              <button type="button" onClick={clear}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="kp-browse__shelves">
              {shelves.map((shelf, index) => (
                <section
                  key={shelf.id}
                  aria-label={shelf.title}
                  className={index >= shelfLimit ? "kp-browse__shelf--mobile-extra" : undefined}
                >
                  <h3 className="mb-5 border-b-2 border-on-background pb-3 font-display-lg text-2xl uppercase tracking-tight text-on-background sm:text-3xl">
                    {shelf.title}
                  </h3>
                  <div className="kp-browse__rows">
                    {shelf.rows.slice(0, expandedShelves[shelf.id] ?? 1).map((row, rowIndex) => (
                      <div key={`${shelf.id}-${rowIndex}`} className="kp-browse__grid">
                        {row.map((message) => (
                          <MessageCard key={message.id} message={message} />
                        ))}
                      </div>
                    ))}
                  </div>
                  {shelf.rows.length > (expandedShelves[shelf.id] ?? 1) && (
                    <div className="kp-browse__count kp-browse__more kp-browse__more--shelf">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedShelves((current) => ({
                            ...current,
                            [shelf.id]: (current[shelf.id] ?? 1) + 1,
                          }))
                        }
                      >
                        {shelf.id === "more" ? "Show more messages" : `Show more ${shelf.title}`}
                      </button>
                    </div>
                  )}
                </section>
              ))}
              {shelves.length > shelfLimit && (
                <div className="kp-browse__count kp-browse__more kp-browse__more--shelf">
                  <button
                    type="button"
                    onClick={() => setShelfLimit((count) => count + SHELVES_PER_PAGE)}
                  >
                    Show more categories
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
