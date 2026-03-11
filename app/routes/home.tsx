import type { Route } from "./+types/home";
import { Welcome } from "../welcome/welcome";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Color Palette Studio" },
    {
      name: "description",
      content: "Interactively craft palettes, preview components, and export tokens.",
    },
  ];
}

export default function Home() {
  return <Welcome />;
}
