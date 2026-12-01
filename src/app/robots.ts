import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/campo", "/kiosko", "/pendiente", "/salir"] },
    sitemap: "https://www.xayac.com/sitemap.xml",
  };
}
