import "./PageSection.css";

/**
 * PageSection - A semantic section wrapper with consistent styling.
 *
 * Use ariaLabelledBy when the section contains a heading element with a matching id.
 * Use ariaLabel for sections without visible headings.
 */
function PageSection({
  children,
  background = "white",
  spacing = "default",
  ariaLabel = "",
  ariaLabelledBy = "",
}) {
  const sectionClasses = `page-section ${
    background ? `bg-${background}` : ""
  } ${spacing ? `spacing-${spacing}` : ""}`;

  // Build aria attributes - prefer ariaLabelledBy over ariaLabel
  const ariaAttributes = {};
  if (ariaLabelledBy) {
    ariaAttributes["aria-labelledby"] = ariaLabelledBy;
  } else if (ariaLabel) {
    ariaAttributes["aria-label"] = ariaLabel;
  }

  return (
    <section className={sectionClasses} {...ariaAttributes}>
      <div className="page-section-content">{children}</div>
    </section>
  );
}

export default PageSection;
