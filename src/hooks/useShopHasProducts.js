import CMS_CONTENT from "../data/cmsContent.generated.js";

const builtProductCount = CMS_CONTENT?.shopProducts?.length ?? 0;

/**
 * Whether the shop has anything to show, so the menus can hide an empty Butik.
 * Reads the products baked into this build; a daily rebuild and every CMS publish refresh it.
 */
export default function useShopHasProducts() {
  return builtProductCount > 0;
}
