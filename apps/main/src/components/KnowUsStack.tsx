"use client";

import Image from "@/components/SiteImage";
import { motion } from "framer-motion";
import { Icon } from "@/components/Icon";
import { Reveal, RevealItem, RevealStagger, type RevealVariant } from "@/components/Reveal";
import { KP2_URL } from "@/lib/kp2";

type Card = {
  title: string;
  href: string;
  image: string;
  cta: string;
  position?: string;
  /** Entrance animation: the outer columns slide in from the sides, the middle two rise up, so the row converges left to right. */
  reveal: RevealVariant;
  /** "contain" shows the whole photo over a blurred copy of itself, so wide group shots aren't cropped. */
  fit?: "contain";
};

const cards: Card[] = [
  {
    title: "About Us",
    href: "/about",
    image: "https://images.kharis.org/site-images/main/529646bbc41f3bc3/community.jpg",
    cta: "Read our story",
    position: "object-[60%_center]",
    reveal: "left",
  },
  {
    title: "A New Generation",
    href: KP2_URL,
    image: "https://images.kharis.org/site-images/main/012b86affad979dd/home/kp2-community.webp",
    cta: "Visit KP2",
    position: "object-[45%_center]",
    reveal: "up",
  },
  {
    title: "How We Serve God",
    href: "/life/departments",
    image: "https://images.kharis.org/site-images/main/de005ef42ce5304e/get-involved-sax.jpg",
    cta: "Explore our teams",
    position: "object-[center_12%]",
    reveal: "right",
  },
  {
    title: "Our Way of Life",
    href: "/life",
    image:
      "https://images.kharis.org/site-images/main/e06e47b90f538fed/events/singles-ball/ballroom-overview.jpg",
    cta: "Learn more",
    position: "object-center",
    reveal: "right",
  },
];

/* The two sizes a card is drawn at on a wide screen are three fifths and
   two fifths of the container, so the larger of them is what a candidate
   has to cover. */
const IMAGE_SIZES = "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 60vw";

export function KnowUsStack({ images }: { images?: string[] }) {
  const resolved = cards.map((card, index) => ({
    ...card,
    image: images?.[index] ?? card.image,
  }));

  return (
    <section id="know" className="section band band--1 overflow-x-clip">
      <div className="section__inner">
        {/* Ranged left, with the mosaic starting under it, so the eye runs
            down one edge rather than hunting back to the middle between
            every row. */}
        <Reveal variant="blur" className="know-head mb-6 md:mb-8">
          <h2 className="section-title">
            Get to Know <span className="kharis-word">Kharis</span>.
          </h2>
        </Reveal>

        {/* A mosaic rather than four equal panes: two rows of two, wide then
            narrow and narrow then wide, so the row break is a change of
            rhythm instead of a repeat. Four equal cards gave every subject
            the same weight and the same shape, which made the row read as
            one object with four labels on it. */}
        <RevealStagger className="know-grid grid gap-5 md:gap-6 lg:gap-7" stagger={0.14}>
          {resolved.map((card) => (
            <RevealItem key={card.title} variant={card.reveal} distance={64} className="h-full">
              <motion.a
                href={card.href}
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
                className="know-card group relative block h-full overflow-hidden"
              >
                {card.fit === "contain" ? (
                  <Image
                    src={card.image}
                    alt=""
                    aria-hidden
                    fill
                    unoptimized={card.image.startsWith("/images/")}
                    className="scale-110 object-cover blur-2xl brightness-75"
                    sizes={IMAGE_SIZES}
                  />
                ) : null}
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  unoptimized={card.image.startsWith("/images/")}
                  className={`${card.fit === "contain" ? "object-contain" : "object-cover"} transition duration-700 group-hover:scale-[1.03] ${card.position ?? "object-center"}`}
                  sizes={IMAGE_SIZES}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                {/* Bottom left, where a caption goes on a photograph, and
                    where the next card's caption is too: four of them make
                    a line down the page. */}
                <div className="absolute inset-x-0 bottom-0 p-6 text-left md:p-7">
                  <h3 className="know-card__title">{card.title}</h3>
                  <span className="know-card__cta">
                    {card.cta} <Icon name="arrow" className="h-4 w-4" />
                  </span>
                </div>
              </motion.a>
            </RevealItem>
          ))}
        </RevealStagger>
      </div>
    </section>
  );
}
