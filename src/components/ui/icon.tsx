"use client";

import { Icon as Iconify, addCollection } from "@iconify/react";
import { iconCollections } from "./icon-data";

// Registered once: icons render from this bundled data, never from the API
for (const collection of iconCollections) addCollection(collection);

type IconProps = {
  name: string;
  className?: string;
  color?: string;
};

export function Icon({ name, className, color }: IconProps) {
  return <Iconify icon={name} className={className} color={color} aria-hidden='true' />;
}
