import { Breadcrumb } from "../campus-seo-content";
import { publicMetadata } from "@/lib/campus-seo";
import Link from "next/link";
import { FeatureShowcase } from "./feature-showcase";
import "./upcoming.css";

export const metadata = publicMetadata("/upcoming");

const stages = [
  {
    title: "In development",
    features: [
      ["Security & Privacy", "Tighter checks on who can access campus data."],
      ["Performance", "Smaller images and faster loading across the app."],
      ["Mobile Experience", "Layouts that fit phones, tablets and smaller laptops."],
    ],
  },
  {
    title: "Planned",
    features: [
      ["Exam Hub", "Find exam dates, revision topics and past question papers by subject."],
      ["Smarter Campus AI", "Get answers based on the campus information you have permission to see."],
      ["Faculty Automation", "Reduce repetitive work for faculty on routine academic tasks."],
      ["Campus Navigation", "Find classrooms, campus services and routes between blocks."],
    ],
  },
  {
    title: "Exploring",
    features: [
      ["More Integrations", "Connect campus systems so you can enter the same details once."],
      ["Deeper Analytics", "See academic and operational trends while keeping personal records private."],
    ],
  },
] as const;

export default function UpcomingPage() {
  return (
    <main className="upcomingPage">
      <Breadcrumb path="/upcoming" />
      <header className="upcomingTopbar">
        <Link href="/" aria-label="CampusConnect Pro home">
          <img src="/campusconnect-logo-ui.webp" alt="CampusConnect Pro" />
        </Link>
        <Link className="upcomingHome" href="/">Back to CampusConnect</Link>
      </header>
      <FeatureShowcase stages={stages} />
    </main>
  );
}
