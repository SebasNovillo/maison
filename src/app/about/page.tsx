import type { Metadata } from "next";
import { StoryHero } from "./story-hero";
import { TheBeginning } from "./the-beginning";
import { OurPhilosophy } from "./our-philosophy";
import { ThePeople } from "./the-people";
import { TheArtOfSimplicity } from "./the-art-of-simplicity";
import { ASenseOfPlace } from "./a-sense-of-place";
import { TheNextChapter } from "./the-next-chapter";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Our Story | Maison",
  description: "Discover the story, philosophy, people, and craftsmanship behind Maison, a contemporary French dining experience in Chicago.",
};

export default function About() {
  return <main id="content" className={styles.story}>
    <StoryHero />
    <TheBeginning />
    <OurPhilosophy />
    <ThePeople />
    <TheArtOfSimplicity />
    <ASenseOfPlace />
    <TheNextChapter />
  </main>;
}
