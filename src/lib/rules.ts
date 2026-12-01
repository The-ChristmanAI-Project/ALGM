/** The three rules. They are written into the app, not stored as settings, so nothing can switch them off. */
export const RULES = [
  {
    id: "no-gates",
    numeral: "01",
    title: "No gates",
    short: "ALGM never locks a door.",
    plain: "ALGM never locks you out of anything.",
    body: "It will not hide a model, demand a toggle, or refuse to show a path. If Claude on claude.ai cannot swarm, ALGM says so and names another door. You can still open the website. That is your call. ALGM is not a cop and not a paywall.",
  },
  {
    id: "no-off",
    numeral: "02",
    title: "No off",
    short: "Honesty cannot be switched off.",
    plain: "The truth can’t be switched off.",
    body: "The advisor, the Honesty page and Watch stay on. There is no pause, no kill switch, no “don’t show this again.” If you do not want the answer, close the app.",
  },
  {
    id: "no-craziness",
    numeral: "03",
    title: "No craziness",
    short: "No silent updates. No dark patterns. No pretend swarms.",
    plain: "No tricks, no silent changes.",
    body: "A consumer chat box is one assistant. A pasted model card is held, never applied. ALGM does not encrypt, tunnel, or block traffic. It tells you the path in plain language. That is the whole of it.",
  },
] as const;

export const RULES_LINE = "No gates · No off · No craziness";
