import type { UserSignupEvent } from "@netlify/functions";

export default {
  userSignup(event: UserSignupEvent) {
    const email = (event.user.email || "").trim().toLowerCase();
    const adminEmails = (Netlify.env.get("ADMIN_EMAIL") || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const roles = adminEmails.includes(email) ? ["admin"] : ["patient"];
    return {
      user: {
        ...event.user,
        appMetadata: {
          ...event.user.appMetadata,
          roles,
        },
      },
    };
  },
};
