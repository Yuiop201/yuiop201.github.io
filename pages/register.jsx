// pages/register.jsx
import { useEffect } from "react";
import { useRouter } from "next/router";

export default function RegisterDisabled() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to login if someone tries to access register page
    router.replace("/login");
  }, [router]);

  return null; // Nothing to render
}
