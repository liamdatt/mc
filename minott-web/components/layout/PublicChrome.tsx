"use client";
import { usePathname } from "next/navigation";
import { Nav, type CategoryLink } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";

export function PublicChrome({
  categories,
  children,
}: {
  categories: CategoryLink[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // The Accounts Portal shows the public nav/footer for every role; only the
  // preview lock screen renders bare.
  const isBareChrome = pathname === "/preview";
  if (isBareChrome) return <>{children}</>;
  return (
    <>
      <Nav categories={categories} />
      <main id="main">{children}</main>
      <Footer categories={categories} />
    </>
  );
}
