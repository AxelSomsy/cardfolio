"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export function useAdminSession() {
  const [session,setSession] = useState<Session|null>(null);
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    let revision = 0;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event,next) => {
      revision++;
      if (active) { setSession(next); setLoading(false); }
    });
    const readRevision = revision;
    void supabase.auth.getSession().then(({data,error}) => {
      if (active && revision === readRevision) { setSession(error ? null : data.session); setLoading(false); }
    }).catch(() => { if (active && revision === readRevision) { setSession(null); setLoading(false); } });
    return () => {active = false; subscription.unsubscribe();};
  },[]);
  return { session, loading, isAdmin: session?.user.app_metadata.role === "admin" };
}
