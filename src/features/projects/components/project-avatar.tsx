import Image from "next/image";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface ProjectAvatarProps {
  name?: string;
  image?: string;
  className?: string;
  fallbackClassname?: string;
}

const ProjectAvatar = ({
  name,
  image,
  className,
  fallbackClassname
}: ProjectAvatarProps) => {
  if (image) {
    return (
      <div
        className={cn("size-5 relative rounded-md overflow-hidden", className)}
      >
        <Image alt="avatar" src={image} fill className="object-cover" />
      </div>
    );
  }
  // Handle undefined name
  const fallbackText = name ? name[0].toUpperCase() : "?";
  return (
    <Avatar className={cn("size-5 rounded-md", className)}>
      <AvatarFallback
        className={cn(
          "text-white bg-blue-600 font-semibold text-sm rounded-md uppercase",
          fallbackClassname
        )}
      >
        {fallbackText}
      </AvatarFallback>
    </Avatar>
  );
};
export default ProjectAvatar;
