import { Sprout } from "lucide-react";
import "./SectionHeader.css";

/** Eyebrow, ornament, heading and lead in the house style, so sections stop restyling their own. */
function SectionHeader({ id, eyebrow, title, lead, align = "center", icon: Icon = Sprout, as: Heading = "h2" }) {
  return (
    <header className={`section-header section-header--${align}`}>
      {eyebrow && <span className="section-eyebrow">{eyebrow}</span>}
      <div className={`section-ornament${align === "left" ? " align-left" : ""}`} aria-hidden="true">
        <span className="section-ornament-line"></span>
        <Icon size={20} />
        <span className="section-ornament-line"></span>
      </div>
      <Heading id={id} className="section-header__title">
        {title}
      </Heading>
      {lead && <p className="section-header__lead">{lead}</p>}
    </header>
  );
}

export default SectionHeader;
