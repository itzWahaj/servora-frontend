"use client";
import React from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
  useInView,
  MotionValue,
} from "motion/react";

const EASE = [0.16, 1, 0.3, 1] as const;

function titleLines(title?: React.ReactNode): string[] {
  if (title == null) return ["The Ultimate", "development studio"];
  if (typeof title === "string") return title.split(/\n/).filter(Boolean);

  const lines: string[] = [""];
  React.Children.forEach(
    React.isValidElement(title)
      ? (title as React.ReactElement<{ children?: React.ReactNode }>).props
          .children
      : title,
    (child) => {
      if (React.isValidElement(child) && child.type === "br") {
        lines.push("");
        return;
      }
      if (typeof child === "string" || typeof child === "number") {
        lines[lines.length - 1] += String(child);
      }
    }
  );
  return lines.map((l) => l.trim()).filter(Boolean);
}

function staggerWords(text: string) {
  return text.split(/(\s+)/).filter((t) => t.length > 0);
}

export const HeroParallax = ({
  products,
  title,
  description,
}: {
  products: {
    title: string;
    link: string;
    thumbnail: string;
  }[];
  title?: React.ReactNode;
  description?: string;
}) => {
  const firstRow = products.slice(0, 5);
  const secondRow = products.slice(5, 10);
  const thirdRow = products.slice(10, 15);
  const ref = React.useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const springConfig = { stiffness: 300, damping: 30, bounce: 100 };

  const translateX = useSpring(
    useTransform(scrollYProgress, [0, 1], [0, 1000]),
    springConfig
  );
  const translateXReverse = useSpring(
    useTransform(scrollYProgress, [0, 1], [0, -1000]),
    springConfig
  );
  const rotateX = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [15, 0]),
    springConfig
  );
  const opacity = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [0.2, 1]),
    springConfig
  );
  const rotateZ = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [20, 0]),
    springConfig
  );
  const translateY = useSpring(
    useTransform(scrollYProgress, [0, 0.2], [-700, 500]),
    springConfig
  );

  return (
    <div
      ref={ref}
      className="relative flex h-[300vh] flex-col self-auto overflow-hidden py-40 antialiased [perspective:1000px] [transform-style:preserve-3d]"
    >
      <Header title={title} description={description} />
      <motion.div
        style={{
          rotateX,
          rotateZ,
          translateY,
          opacity,
        }}
      >
        <motion.div className="mb-20 flex flex-row-reverse space-x-20 space-x-reverse">
          {firstRow.map((product) => (
            <ProductCard
              product={product}
              translate={translateX}
              key={product.title}
            />
          ))}
        </motion.div>
        <motion.div className="mb-20 flex flex-row space-x-20">
          {secondRow.map((product) => (
            <ProductCard
              product={product}
              translate={translateXReverse}
              key={product.title}
            />
          ))}
        </motion.div>
        <motion.div className="flex flex-row-reverse space-x-20 space-x-reverse">
          {thirdRow.map((product) => (
            <ProductCard
              product={product}
              translate={translateX}
              key={product.title}
            />
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
};

export const Header = ({
  title,
  description,
}: {
  title?: React.ReactNode;
  description?: string;
}) => {
  const reduce = useReducedMotion();
  const lines = titleLines(title);
  const desc =
    description ??
    "We build beautiful products with the latest technologies and frameworks. We are a team of passionate developers and designers that love to build amazing products.";

  // Observe the header itself — words start clipped off-screen so whileInView on them never fires
  const headerRef = React.useRef<HTMLDivElement>(null);
  const inView = useInView(headerRef, { once: true, amount: 0.25 });

  return (
    <div
      ref={headerRef}
      className="relative left-0 top-0 z-10 mx-auto w-full max-w-7xl px-4 py-20 md:py-40"
    >
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B1A15] md:text-7xl">
        {lines.map((line, lineIndex) => (
          <span key={lineIndex} className="block overflow-hidden pb-1">
            {reduce
              ? line
              : staggerWords(line).map((word, wordIndex) =>
                  /^\s+$/.test(word) ? (
                    <span key={`${lineIndex}-${wordIndex}`}>{word}</span>
                  ) : (
                    <motion.span
                      key={`${lineIndex}-${wordIndex}`}
                      className="inline-block"
                      initial={{ opacity: 0, y: "110%", filter: "blur(12px)" }}
                      animate={
                        inView
                          ? { opacity: 1, y: 0, filter: "blur(0px)" }
                          : { opacity: 0, y: "110%", filter: "blur(12px)" }
                      }
                      transition={{
                        duration: 0.85,
                        delay: 0.08 + lineIndex * 0.12 + wordIndex * 0.045,
                        ease: EASE,
                      }}
                    >
                      {word}
                    </motion.span>
                  )
                )}
          </span>
        ))}
      </h1>
      <motion.p
        className="mt-8 max-w-2xl text-base text-[#5C463C] md:text-xl"
        initial={
          reduce ? false : { opacity: 0, y: 24, filter: "blur(10px)" }
        }
        animate={
          reduce || !inView
            ? undefined
            : { opacity: 1, y: 0, filter: "blur(0px)" }
        }
        transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
      >
        {desc}
      </motion.p>
    </div>
  );
};

export const ProductCard = ({
  product,
  translate,
}: {
  product: {
    title: string;
    link: string;
    thumbnail: string;
  };
  translate: MotionValue<number>;
}) => {
  return (
    <motion.div
      style={{
        x: translate,
      }}
      whileHover={{
        y: -20,
      }}
      key={product.title}
      className="group/product relative h-96 w-[30rem] shrink-0"
    >
      <a href={product.link} className="block group-hover/product:shadow-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.thumbnail}
          height="600"
          width="600"
          className="absolute inset-0 h-full w-full object-cover object-left-top"
          alt={product.title}
        />
      </a>
      <div className="pointer-events-none absolute inset-0 h-full w-full bg-black opacity-0 group-hover/product:opacity-80" />
      <h2 className="absolute bottom-4 left-4 text-white opacity-0 group-hover/product:opacity-100">
        {product.title}
      </h2>
    </motion.div>
  );
};
