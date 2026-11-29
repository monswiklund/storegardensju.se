import { describe, expect, it } from "vitest";
import { getHomeCarouselSlides } from "./HomeHeroCarousel";

describe("getHomeCarouselSlides", () => {
  it("uses the first 20 usable images from Alla bilder", () => {
    const images = Array.from({ length: 25 }, (_, index) => ({
      id: `image-${index + 1}`,
      path: `/images/gallery/image-${index + 1}.webp`,
      order: index + 1,
    }));

    const slides = getHomeCarouselSlides({
      categories: [
        {
          id: "alla",
          name: "Alla bilder",
          images,
        },
      ],
    });

    expect(slides).toHaveLength(20);
    expect(slides[0]).toEqual({ original: "/images/gallery/image-1.webp", card: "/images/gallery/image-1.webp", thumbnail: "/images/gallery/image-1.webp" });
    expect(slides[19].original).toBe("/images/gallery/image-20.webp");
  });

  it("prefers the gallery's Utvalda selection over Alla bilder", () => {
    const slides = getHomeCarouselSlides({
      categories: [
        { id: "alla", name: "Alla bilder", images: [{ id: "a", path: "/a.webp" }, { id: "b", path: "/b.webp" }] },
        { id: "utvalda", name: "Utvalda", order: -2, images: [{ id: "b", path: "/b.webp", cardPath: "/b-800.webp", thumbnailPath: "/b-400.webp" }] },
        { id: "ladan", name: "Ladan", images: [{ id: "a", path: "/a.webp" }, { id: "b", path: "/b.webp" }] },
      ],
    });

    expect(slides).toEqual([{ original: "/b.webp", card: "/b-800.webp", thumbnail: "/b-400.webp" }]);
  });
});
