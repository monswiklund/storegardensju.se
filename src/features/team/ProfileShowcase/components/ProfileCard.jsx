import ContactList from "./ContactList";
import ActionButtons from "./ActionButtons";

function ProfileCard({ profile }) {
  return (
    <div className="profile-cell">
      {profile.imageSrc && (
        <img
          className="profile-image"
          src={profile.imageSrc}
          alt={profile.imageAlt || "Profilbild"}
          loading="lazy"
          decoding="async"
        />
      )}

      {profile.title && (
        <h3 className="profile-title">{profile.title}</h3>
      )}

      {profile.about && (
        <p className="profile-about">{profile.about}</p>
      )}

      {profile.listItems && profile.listItems.length > 0 && (
        <div className="profile-skills">
          <ul>
            {profile.listItems.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <ContactList contact={profile.contact} />
      <ActionButtons actions={profile.actions} />
    </div>
  );
}

export default ProfileCard;
