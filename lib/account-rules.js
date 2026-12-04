import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { readDisclosure } from "./disclosure.js";
import { idTypes, industries, institutionTypes, recordTypes, sizes } from "./options.js";

const scryptAsync = promisify(scrypt);
// OWASP's recommended scrypt cost. Each check uses about 128 MB of memory for a moment.
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

const isEmail = (value) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const isChoice = (list, value) => Object.hasOwn(list, value);
export const isIdNumber = (value) => /^[A-Z0-9][A-Z0-9/-]{3,39}$/.test(value);
const fits = (value, max) => value.length > 0 && value.length <= max;

// Forms can be sent without the page, so check every value here. Files count as empty.
export function text(form, name) {
  const value = form.get(name);
  return typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").replace(/[\u0000-\u001f\u007f]/g, "").trim() : "";
}

// Ignores spaces and capitals, so institutions can find a business however its number was typed.
export const cleanIdNumber = (value) => String(value ?? "").replace(/\s/g, "").toUpperCase();

export function readLogin(form) {
  const password = form.get("password");
  return { email: text(form, "email").toLowerCase(), password: typeof password === "string" ? password : "" };
}

function readMsme(form) {
  const years = text(form, "yearsOperating");
  const values = {
    businessName: text(form, "businessName"),
    ownerName: text(form, "ownerName"),
    idType: text(form, "idType"),
    idNumber: cleanIdNumber(text(form, "idNumber")),
    industry: text(form, "industry"),
    size: text(form, "size"),
    yearsOperating: Number(years),
  };
  if (!fits(values.businessName, 120)) return { error: "Enter a business name of up to 120 characters." };
  if (!fits(values.ownerName, 80)) return { error: "Enter an owner name of up to 80 characters." };
  if (!isChoice(idTypes, values.idType)) return { error: "Choose a DTI registration or local business permit number." };
  if (!isIdNumber(values.idNumber)) {
    return { error: "Enter a registration or permit number with 4 to 40 letters, numbers, hyphens or slashes." };
  }
  if (!isChoice(industries, values.industry)) return { error: "Choose an industry from the list." };
  if (!isChoice(sizes, values.size)) return { error: "Choose micro, small or medium." };
  if (!/^\d{1,3}$/.test(years) || values.yearsOperating > 200) return { error: "Enter the years in business as a whole number from 0 to 200." };
  return { values };
}

function readInstitution(form) {
  const values = {
    institutionName: text(form, "institutionName"),
    institutionType: text(form, "institutionType"),
    registrationNo: cleanIdNumber(text(form, "registrationNo")),
  };
  if (!fits(values.institutionName, 120)) return { error: "Enter an institution name of up to 120 characters." };
  if (!isChoice(institutionTypes, values.institutionType)) return { error: "Choose an institution type from the list." };
  if (!isIdNumber(values.registrationNo)) {
    return { error: "Enter a registration number with 4 to 40 letters, numbers, hyphens or slashes." };
  }
  return { values };
}

export function readRegistration(form) {
  // Only these two roles can register. Admin and regulator accounts can't be created here.
  const role = text(form, "role");
  if (role !== "msme" && role !== "institution") return { error: "Choose MSME or institution." };
  const profile = role === "msme" ? readMsme(form) : readInstitution(form);
  if (profile.error) return profile;

  const login = readLogin(form);
  if (!isEmail(login.email)) return { error: "Enter a valid email address." };
  if (login.password.length < 10 || login.password.length > 128) return { error: "Use a password with 10 to 128 characters." };
  if (form.get("agree") !== "on") return { error: "Read and agree to the privacy notice to continue." };
  const disclosure = role === "msme" ? { disclosure: readDisclosure(form) } : {};
  return { values: { role, ...login, ...profile.values, ...disclosure } };
}

// Kept as text, so the database stores the exact amount.
export const isAmount = (value) => /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0;

export function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function readRecord(form, today) {
  const values = { type: text(form, "type"), note: text(form, "note"), amount: text(form, "amount"), date: text(form, "date") };
  if (!isChoice(recordTypes, values.type)) return { error: "Choose a type from the list." };
  if (values.note.length > 255) return { error: "Use up to 255 characters for the reason or note." };
  if (!isAmount(values.amount)) {
    return { error: "Enter an amount above zero, with up to two decimal places." };
  }
  if (!isRealDate(values.date) || values.date < "2000-01-01" || values.date > today) {
    return { error: "Enter a date from 2000 up to today." };
  }
  return { values };
}

// Sends back what people typed, except the password, so they don't have to start over.
export function typed(form) {
  const entries = [...form].filter(([name, value]) => name !== "password" && !name.startsWith("$") && typeof value === "string");
  return Object.fromEntries(entries.slice(0, 20).map(([name, value]) => [name, value.slice(0, 500)]));
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64, COST);
  return `${salt.toString("base64")}:${hash.toString("base64")}`;
}

// Unknown accounts take the same time to check, so the delay doesn't reveal who has an account.
export async function verifyPassword(password, stored) {
  const [salt, expected] = (stored ?? `${"A".repeat(22)}==:${"A".repeat(86)}==`).split(":").map((part) => Buffer.from(part, "base64"));
  const actual = await scryptAsync(password, salt, 64, COST);
  return timingSafeEqual(actual, expected) && Boolean(stored);
}
