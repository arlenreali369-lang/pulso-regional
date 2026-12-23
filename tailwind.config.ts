import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        pulso: {
          DEFAULT: "#C8432E",
          dark: "#A63421",
          soft: "#FBECE8"
        },
        paper: "#FAF9F7",
        ink: "#18181B"
      },
      fontFamily: {
        editorial: ["Georgia", '"Times New Roman"', "Times", "serif"]
      }
    }
  },
  plugins: []
};

export default config;
