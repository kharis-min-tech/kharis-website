"use client";

/**
 * The building project, as a page spread rather than a poster.
 *
 * It used to be a full-bleed photograph of the building with a purple veil
 * over it and the words centred on top, which is how a hero is built and
 * this is not the hero. The picture was never properly seen: it was behind
 * the text, cropped to whatever the viewport was, and darkened to let the
 * words sit on it.
 *
 * Now it is laid out the way the news of a building would be printed. The
 * heading, then the drawing at full width with nothing over it, then the
 * story and the three ways in side by side underneath. The ways in are a
 * list with a rule above each, because they are three of the same kind of
 * thing and a list says so; giving carries the accent, because of the
 * three it is the one being asked for.
 */

import Image from "@/components/SiteImage";
import { Icon } from "@/components/Icon";
import { Reveal } from "@/components/Reveal";
import { SPURGEONS_CENTRE } from "@/lib/spurgeons";

const BUILD_HOUSE_FALLBACK =
  "https://images.kharis.org/site-images/main/8f521cd8c5d3a713/spurgeons-impression.jpg";

const ways = [
  { label: "Give now", href: SPURGEONS_CENTRE.giveUrl, lead: true },
  { label: "Make a pledge", href: SPURGEONS_CENTRE.pledgeUrl },
  { label: "Learn about the building project", href: SPURGEONS_CENTRE.url },
];

export function BuildHouseSection({ imageUrl = BUILD_HOUSE_FALLBACK }: { imageUrl?: string }) {
  return (
    <section id="give" className="build-house section section--lg band band--0">
      <div className="section__inner">
        <Reveal variant="up" distance={28}>
          <p className="eyebrow">{SPURGEONS_CENTRE.publicName}</p>
          <h2 className="section-title build-house__title">We&rsquo;ve purchased our new home.</h2>
        </Reveal>

        <Reveal variant="blur" delay={0.08} duration={1.1} className="build-house__plate">
          <Image
            src={imageUrl}
            alt="An artist's impression of the restored Spurgeon's College, the church's new home"
            fill
            sizes="(max-width: 1120px) 100vw, 1120px"
            className="object-cover"
          />
        </Reveal>

        <Reveal variant="up" delay={0.12} className="build-house__foot">
          <div className="build-house__say">
            <p className="build-house__lead">
              We&rsquo;ve acquired the former Spurgeon&rsquo;s College. Now we begin restoring and
              developing it into a home for advancing the gospel.
            </p>
            <p className="build-house__note">Partner with us by giving or making a pledge.</p>
          </div>

          <ul className="build-house__ways">
            {ways.map((way) => (
              <li key={way.label}>
                <a
                  href={way.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="build-house__way"
                  data-lead={way.lead ? "true" : undefined}
                >
                  <span>{way.label}</span>
                  <Icon name="arrow" className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
