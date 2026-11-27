import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/server/auth";

/** Better Auth endpoints: sign-in, OAuth callbacks, get-session, sign-out... */
export const { GET, POST } = toNextJsHandler(auth);
