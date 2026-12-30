/** Look of the known events, matched by name in every season. */
const LOOKS: Record<string, { logo: string; gradient: string; light?: boolean }> = {
  AEC: { logo: "/AEC.png", gradient: "from-slate-100 to-blue-100", light: true },
  GALA: { logo: "/gala.svg", gradient: "from-slate-900 to-black" },
  Polymaze: { logo: "/polymaze.png", gradient: "from-orange-50 to-amber-100", light: true },
  Charity: { logo: "/charity.png", gradient: "from-rose-50 to-pink-100", light: true },
  STEPS: { logo: "/STEPS LOGO-01.png", gradient: "from-gray-100 to-slate-200", light: true },
  MasterClass: { logo: "/masterclass04.png", gradient: "from-teal-900 to-slate-900" },
};

export const eventLook = (
  name: string,
): { logo?: string; gradient: string; light?: boolean } =>
  LOOKS[name] ?? { gradient: "from-gray-700 to-gray-500" };
