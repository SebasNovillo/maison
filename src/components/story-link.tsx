"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";

export function StoryLink() {
  useEffect(() => {
    function preserveStoryEntry() {
      // Native #story jumps leave an empty entry. Let Next attach the route for Back.
      if (location.hash === "#story" && history.state === null) {
        history.replaceState(null, "", location.href);
      }
    }
    preserveStoryEntry();
    window.addEventListener("hashchange", preserveStoryEntry);
    return () => window.removeEventListener("hashchange", preserveStoryEntry);
  }, []);

  return <Link className="text-link" href="/about">
    Discover Our Story <ArrowRight aria-hidden />
  </Link>;
}
