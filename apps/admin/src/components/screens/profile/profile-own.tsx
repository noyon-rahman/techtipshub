import { useState } from "react";
import type { IUser } from "@techtipshub/shared";
import ProfileEditForm from "./profile-edit-form";

/**
 * The signed-in member's profile with editing on it.
 *
 * The page renders this keyed by the profile's `updatedAt`, so a save (which
 * asks the API for the account again) remounts every field with the values the
 * API now holds. There is no second copy of the profile to keep in step.
 *
 * The staged photo lives here because the form can be closed without saving,
 * and an abandoned file must never ride along with a later save.
 */
const ProfileOwnPage = ({
  user,
  onSaved,
}: {
  user: Partial<IUser>;
  /** Reads the account again, then hands it to the user context. */
  onSaved: () => void;
}) => {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  // Only a save can clear the stored photo, so removing one is a pending edit.
  const [photoRemoved, setPhotoRemoved] = useState(false);

  const saved = () => {
    setSelectedImage(null);
    setPhotoRemoved(false);
    // The header, the avatar and the details all come from the account answer.
    onSaved();
  };

  return (
    <ProfileEditForm
      user={user}
      selectedImage={selectedImage}
      photoRemoved={photoRemoved}
      onSelectImage={setSelectedImage}
      onRemoveExisting={(mode) => {
        if (mode === "discard") setPhotoRemoved(false);
        else setPhotoRemoved(true);
      }}
      onSaved={saved}
      onUsernameSaved={onSaved}
    />
  );
};

export default ProfileOwnPage;
