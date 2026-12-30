import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = siteOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/create", "/card", "/privacy"],
        disallow: ["/b/", "/c/", "/my-box", "/open", "/api/"],
      },
    ],
    ...(base && { sitemap: `${base}/sitemap.xml` }),
  };
}
