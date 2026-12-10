import { initBotId } from "botid/client/core";

// Vercel BotID: invisible bot detection for the server actions on the attendance
// form ("/") and the find-my-pass form ("/find"). Verified server-side by isBot()
// in lib/protection.ts. Does nothing in development.
initBotId({
  protect: [
    { path: "/", method: "POST" },
    { path: "/find", method: "POST" },
  ],
});
