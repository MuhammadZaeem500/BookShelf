"use client";

import PeopleToFollowCard from "@/components/home/PeopleToFollowCard";
import BrowseByGenreCard from "../library/BrowseByGenreCard";
import ReadingStatsCard from "@/components/home/ReadingStatsCard";
import RecommendedSideCard from "@/components/home/RecommendedSideCard";

const genres = [
  "Literary Fiction",
  "Sci-Fi",
  "Historical",
  "Fantasy",
  "Mystery",
  "Biography",
  "Romance",
];

export default function HomePageRightSidebar() {
  const handleGenreClick = (genre: string) => {
    console.log("Selected genre:", genre);
    // router.push(`/library?genre=${encodeURIComponent(genre)}`);
  };

  return (
    <aside className="w-full min-w-0 shrink-0 p-4 space-y-5 hidden md:block bg-transparent transition-colors">
      <ReadingStatsCard />

      <RecommendedSideCard />

      <PeopleToFollowCard />

      <BrowseByGenreCard
        genres={genres}
        onSelectGenre={handleGenreClick}
      />
    </aside>
  );
}
