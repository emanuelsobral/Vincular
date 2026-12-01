import type { UserSignupEvent } from "@netlify/functions";

export default {
  userSignup(event: UserSignupEvent) {
    const email = (event.user.email || "").trim().toLowerCase();
    const adminEmail = (Netlify.env.get("ADMIN_EMAIL") || "").trim().toLowerCase();
    const roles = adminEmail && email === adminEmail ? ["admin"] : ["patient"];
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
