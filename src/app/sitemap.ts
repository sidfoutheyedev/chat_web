import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://talktostranger.online").replace(/\/+$/, "");

const CITY_ROOM_IDS = [
  "new-delhi",
  "ghaziabad",
  "pune",
  "solapur",
  "mumbai-cst",
  "guwahati",
  "raipur",
  "bhubaneswar",
  "ernakulam",
  "new-jalpaiguri",
  "asansol",
  "kozhikode",
  "gwalior",
  "lucknow",
  "mathura",
  "tirupati",
  "bengaluru",
  "hyderabad",
  "chennai",
  "kolkata",
  "jaipur",
  "ahmedabad",
  "patna",
  "chandigarh",
  "new-york",
  "los-angeles",
  "usa",
  "london",
  "toronto",
  "sydney",
  "dubai",
  "singapore",
  "berlin",
  "paris",
  "sao-paulo",
  "manila",
  "tokyo",
  "seoul",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const cityRoomEntries: MetadataRoute.Sitemap = CITY_ROOM_IDS.map((id) => ({
    url: `${BASE_URL}/chatrooms/${id}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [
    {
      url: `${BASE_URL}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/chat`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/voice`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/video`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/chatrooms`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/rooms`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/safety`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    ...cityRoomEntries,
  ];
}
