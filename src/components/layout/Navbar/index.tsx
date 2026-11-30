"use client";

import { useAuth } from "@/lib/auth/AuthProvider";
import { NavbarContent } from "./NavbarContent";

export const Navbar = () => {
  const { user, firebaseUser } = useAuth();
  // لو doc المستخدم لسه ما اتحمّلش نعرض بيانات Firebase Auth
  const navUser = user
    ? { name: user.name, image: user.image }
    : firebaseUser
      ? { name: firebaseUser.displayName ?? firebaseUser.email ?? "", image: firebaseUser.photoURL }
      : null;
  return <NavbarContent user={navUser} />;
};
