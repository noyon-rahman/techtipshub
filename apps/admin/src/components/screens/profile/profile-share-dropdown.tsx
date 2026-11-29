import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/react";
import { useState } from "react";
import { BsTwitterX } from "react-icons/bs";
import { FaFacebook, FaLinkedin } from "react-icons/fa";
import { IoShareOutline } from "react-icons/io5";
import { PiLink } from "react-icons/pi";
import { toast } from "sonner";

interface IProps {
  /**
   * The public profile address, `/users/<handle>`, already absolute because
   * the panel and the site are different origins.
   */
  profileUrl: string;
}

/**
 * Copies the address, or hands it to a network's own share dialog.
 *
 * `navigator.clipboard` needs a secure context, so the older textarea route is
 * kept as the fallback for an admin panel served over plain http.
 */
const copyText = async (value: string) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();

  const copied = document.execCommand("copy");
  field.remove();

  if (!copied) throw new Error("The browser refused the copy.");
};

const ProfileShareDropdown = ({ profileUrl }: IProps) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await copyText(profileUrl);
      setIsCopied(true);
      // Reset after 4 seconds, long enough to read the answer.
      setTimeout(() => setIsCopied(false), 4000);
      toast.success("Link Copied!", {
        id: "profile-link-copied",
        closeButton: true,
      });
    } catch {
      toast.error("The link could not be copied.", {
        id: "profile-link-copied",
      });
    }
  };

  const handleShareClick = (url: string) => {
    window.open(url, "_blank");
  };

  return (
    <Dropdown placement="bottom">
      <DropdownTrigger>
        <Button
          aria-label="Share profile"
          className="border border-default-300 text-foreground hover:bg-default-100"
          size="sm"
          isIconOnly
          radius="full"
          variant="bordered"
        >
          <IoShareOutline className="text-lg" />
        </Button>
      </DropdownTrigger>
      <DropdownMenu
        aria-label="Share Profile Actions"
        classNames={{ base: "border border-default-100" }}
      >
        <DropdownItem
          key="profile-permalink"
          textValue={isCopied ? "Link copied" : "Permalink"}
          startContent={<PiLink />}
          onPress={handleCopyLink}
        >
          {isCopied ? "Link Copied!" : "Permalink"}
        </DropdownItem>
        <DropdownItem
          key="profile-linkedin"
          startContent={<FaLinkedin />}
          onPress={() =>
            handleShareClick(
              `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                profileUrl,
              )}`,
            )
          }
        >
          LinkedIn
        </DropdownItem>
        <DropdownItem
          key="profile-twitter"
          startContent={<BsTwitterX />}
          onPress={() =>
            handleShareClick(
              `https://twitter.com/share?url=${encodeURIComponent(profileUrl)}`,
            )
          }
        >
          Twitter
        </DropdownItem>
        <DropdownItem
          key="profile-facebook"
          startContent={<FaFacebook />}
          onPress={() =>
            handleShareClick(
              `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                profileUrl,
              )}`,
            )
          }
        >
          Facebook
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
};

export default ProfileShareDropdown;
