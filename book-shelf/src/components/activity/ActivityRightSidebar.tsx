"use client";

import React from "react";
import PeopleToFollowCard from "@/src/components/home/PeopleToFollowCard";
import YourWeekCard from "./YourWeekCard";

export default function ActivityRightSidebar() {
  return (
    <aside className="w-80 shrink-0 p-4 space-y-5 hidden xl:block bg-subtle/30 border-l border-line">
      <PeopleToFollowCard />
      <YourWeekCard />
    </aside>
  );
}