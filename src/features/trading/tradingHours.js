// New entries are allowed from 09:00 to 19:00, East Africa Time.
export const OPEN_FROM = "09:00";
export const OPEN_UNTIL = "19:00";

export const withinTradingHours = (now = new Date()) => {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  return time >= OPEN_FROM && time <= OPEN_UNTIL;
};
