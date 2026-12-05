"use client";

import React from "react";
import PeopleToFollowCard from "@/src/components/home/PeopleToFollowCard";
import YourWeekCard from "./YourWeekCard";

export default function ActivityRightSidebar() {
  return (
    <aside className="min-h-full w-80 shrink-0 p-4 space-y-5 hidden self-stretch xl:block bg-transparent">
      <PeopleToFollowCard />
      <YourWeekCard />
    </aside>
  );
}
