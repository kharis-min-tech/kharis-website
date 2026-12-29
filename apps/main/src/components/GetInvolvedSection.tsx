"use client";

/**
 * Three doors, after the testimonies.
 *
 * It sits here because of what comes before it. Somebody has just read
 * three people saying what happened to them, which is the one point on the
 * page where "and what about me" is the obvious next thought, and until now
 * the page answered it by going straight on to the app. These are the three
 * answers the church actually gives: serve, come, give.
 *
 * None of them is new. Each is already a page, already linked from the
 * header or the footer, and reachable from somewhere further up. What is
 * new is that they are asked together, in one place, at the moment the
 * question gets asked.
 */

import Link from "next/link";
import { ContentIcon } from "@/components/ContentIcon";
import { Icon } from "@/components/Icon";
import { Reveal, RevealItem, RevealStagger } from "@/components/Reveal";

/* The marks come from ContentIcon, which is the site's Lucide set at stroke
   1.75, and is what About and Governance draw their marks from. The other
   icon file, Icon.tsx, is a short hand-drawn set kept for the arrow and the
   two app-store badges; its glyphs are flatter and heavier and do not sit
   beside the Lucide ones. Only the arrow below comes from there, because
   that arrow is the one every call to action on the site uses. */
type Door = {
  title: string;
  blurb: string;
  cta: string;
  href: string;
  icon: string;
};

const doors: Door[] = [
  {
    title: "Discover your ministry",
    blurb: "Serve on a team and use your gifts to advance the gospel.",
    cta: "Join a team",
    href: "/life/departments",
    icon: "users",
  },
  {
    title: "Where you can find us",
    blurb: "Find a Kharis branch near you and join us this Sunday.",
    cta: "Find a branch",
    href: "/locations",
    icon: "map-pin",
  },
  {
    title: "Giving",
    blurb: "Partner with what God is doing through Kharis.",
    cta: "Give",
    href: "/give",
    icon: "gift",
  },
];

export function GetInvolvedSection() {
  return (
    <section id="get-involved" className="get-involved section band band--1">
      <div className="section__inner">
        <Reveal variant="up" distance={28} className="get-involved__head">
          <p className="eyebrow">Get Involved</p>
          <h2 className="section-title">How to get involved.</h2>
          <p className="get-involved__lede">
            100 churches worldwide by 2033, and there&rsquo;s a part for you to play.
          </p>
        </Reveal>

        <RevealStagger className="get-involved__grid" stagger={0.12}>
          {doors.map((door) => (
            <RevealItem key={door.title} variant="up" distance={36} className="h-full">
              <Link href={door.href} className="door">
                <span className="door__mark">
                  <ContentIcon name={door.icon} className="h-5 w-5" />
                </span>
                <h3 className="door__title">{door.title}</h3>
                <p className="door__blurb">{door.blurb}</p>
                <span className="door__cta">
                  {door.cta} <Icon name="arrow" className="h-3.5 w-3.5" />
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealStagger>
      </div>
    </section>
  );
}
