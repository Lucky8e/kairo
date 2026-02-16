import Image from "next/image";
import Link from "next/link";
import { DottedSeparator } from "./dotted-separator";
import Navigation from "./Navigation";
import WorkSpacesSwitcher from "./WorkSpacesSwitcher";
import Projects from "./projects";

const Sidebar = () => {
  return (
    <aside className="h-full bg-neutral-100 w-full p-4">
      <Link href={"/"}>
        <Image alt="/logo" src={"/logo.svg"} height={48} width={164} />
      </Link>
      <DottedSeparator className="my-4" />
      <WorkSpacesSwitcher />
      <DottedSeparator className="my-4" />
      <Navigation />
      <DottedSeparator className="my-4" />
      <Projects />
    </aside>
  );
};
export default Sidebar;
