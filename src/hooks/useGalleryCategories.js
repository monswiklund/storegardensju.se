import { useEffect, useState } from "react";
import { fetchGalleryCategories, getGalleryCategoriesSync } from "../services/galleryService";

/**
 * The gallery data a page shows: the build's export at first render, replaced by the live answer.
 * `undefined` while nothing is known yet; `null` when the live read failed and there is no export,
 * so the bundled photos stand in. A failed live read keeps the export.
 */
export default function useGalleryCategories() {
  const [data, setData] = useState(() => getGalleryCategoriesSync() ?? undefined);

  useEffect(() => {
    let active = true;
    fetchGalleryCategories()
      .then((live) => active && setData((current) => live ?? current ?? null))
      .catch(() => active && setData((current) => current ?? null));
    return () => {
      active = false;
    };
  }, []);

  return data;
}
