
function HomeHeroLogo({ imageSrc, alt, ref = undefined }) {
  return (
    <div className="hero-logo" ref={ref}>
      <img src={imageSrc} alt={alt} />
    </div>
  );
}

export default HomeHeroLogo;
