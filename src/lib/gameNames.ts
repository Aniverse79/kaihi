export function displayGameName(name: string) {
  return name.replace(/\([^()]*\)|（[^（）]*）/gu, "").trim() || name;
}
