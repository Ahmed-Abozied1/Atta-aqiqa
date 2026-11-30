"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { fromSnap } from "@/lib/db/helpers";
import type { UserDoc } from "@/lib/db/types";

interface AuthState {
  /** مستخدم Firebase Auth (null = مش مسجّل) */
  firebaseUser: User | null;
  /** بياناته من users/{uid} — فيها الدور role */
  user: UserDoc | null;
  isLoading: boolean;
}

const AuthContext = createContext<AuthState>({ firebaseUser: null, user: null, isLoading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ firebaseUser: null, user: null, isLoading: true });

  useEffect(() => {
    let unsubDoc: (() => void) | undefined;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      unsubDoc?.();
      if (!fbUser) {
        setState({ firebaseUser: null, user: null, isLoading: false });
        return;
      }
      setState((s) => ({ ...s, firebaseUser: fbUser, isLoading: true }));
      unsubDoc = onSnapshot(
        doc(db, "users", fbUser.uid),
        (snap) =>
          setState({
            firebaseUser: fbUser,
            user: snap.exists() ? fromSnap<UserDoc>(snap) : null,
            isLoading: false,
          }),
        () => setState({ firebaseUser: fbUser, user: null, isLoading: false })
      );
    });
    return () => {
      unsubDoc?.();
      unsubAuth();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
