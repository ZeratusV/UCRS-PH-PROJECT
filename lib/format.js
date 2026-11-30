const exact = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const whole = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });
// UTC keeps dates the same on the server and in every visitor's time zone.
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

export const peso = (n) => exact.format(n);
export const pesoWhole = (n) => whole.format(n);
export const formatDate = (iso) => day.format(new Date(iso));
export const formatMonth = (yearMonth) => month.format(new Date(`${yearMonth}-01`));
