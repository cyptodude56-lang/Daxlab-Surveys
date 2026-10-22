"use client";

import { useEffect, useState } from "react";

// Uses the visitor's own clock, so "Good morning" matches their time zone.
function greetingFor(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function Greeting({ name }: { name: string }) {
  const [greeting, setGreeting] = useState("Welcome back");
  useEffect(() => setGreeting(greetingFor(new Date().getHours())), []);
  return (
    <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[30px]">
      {greeting}, <span className="capitalize">{name}</span>
    </h1>
  );
}
