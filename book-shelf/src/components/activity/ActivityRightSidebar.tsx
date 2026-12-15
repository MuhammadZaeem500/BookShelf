"use client";

import React from "react";
import PeopleToFollowCard from "@/components/home/PeopleToFollowCard";
import YourWeekCard from "./YourWeekCard";

export default function ActivityRightSidebar() {
  return (
    <aside className="min-h-full w-full min-w-0 shrink-0 p-4 space-y-5 hidden self-stretch md:block bg-transparent">
      <PeopleToFollowCard />
      <YourWeekCard />
    </aside>
  );
}
