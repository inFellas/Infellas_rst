import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next,
  ...ts,
  { rules: { "@next/next/no-img-element": "off" } },
  { ignores: [".next/**", "supabase/**", "next-env.d.ts"] },
];
export default config;
