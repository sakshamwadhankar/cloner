import { setLightness, darken, transparentize, lighten } from 'polished';

export const colors = {
  // Premium Dark Palette
  deepSpace: '#0a0b1e',       // Main background
  voidBlack: '#050505',       // Darker background
  neonPurple: '#bc13fe',      // Primary branding
  electricBlue: '#4c1bf0',    // Secondary/Action
  cyberGreen: '#00ff9d',      // Success/Go
  crimsonRed: '#ff0055',      // Error/Danger
  starlightWhite: '#ffffff',  // Primary Text
  nebulaGray: '#a0a0a0',      // Secondary Text
  glass: 'rgba(255, 255, 255, 0.05)', // Glassmorphism base
  glassBorder: 'rgba(255, 255, 255, 0.1)',
};

export const THEME_KEYS = {
  LIGHT: 'light', // Keeping light as fallback, but design focuses on Dark
  DARK: 'dark',
};

export const getShade = (value, baseShade, factor) => darken(factor * value, baseShade);

// Glassmorphism mixin helper
export const glassEffect = `
  background: ${colors.glass};
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid ${colors.glassBorder};
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
`;

export const generateThemeConfig = (factor, baseShade) => {
  return {
    white: colors.starlightWhite,
    black: colors.voidBlack,
    elasticBezier: `cubic-bezier(0.175, 0.885, 0.32, 1.275)`, // Bouncier
    smoothBezier: `cubic-bezier(0.4, 0, 0.2, 1)`,
    borderRadius: 12, // More rounded modern look
    background: baseShade,
    text: colors.starlightWhite,
    textSecondary: colors.nebulaGray,
    glass: colors.glass,
    glassBorder: colors.glassBorder,
    getShade: (value) => getShade(value, baseShade, factor),
  };
};

export const setGreyscale = (baseShade, factor, stepCount = 30) => {
  return {
    ...Array(stepCount + 1)
      .fill(0)
      .map((i, index) => ({
        index,
        progress: index / stepCount,
      }))
      .reduce(
        (scaleCollection, scale) => ({
          ...scaleCollection,
          [`gray${scale.index}`]: getShade(scale.progress, baseShade, factor),
        }),
        {}
      ),
  };
};

export const BASE_SHADE = {
  [THEME_KEYS.LIGHT]: colors.starlightWhite,
  [THEME_KEYS.DARK]: colors.deepSpace,
};

export const FACTOR = {
  [THEME_KEYS.LIGHT]: 1,
  [THEME_KEYS.DARK]: -0.5, // Adjusted for better gradients in dark mode
};

export const THEMES = {
  [THEME_KEYS.LIGHT]: {
    name: THEME_KEYS.LIGHT,
    factor: FACTOR[THEME_KEYS.LIGHT],
    primary: colors.electricBlue,
    secondary: colors.neonPurple,
    success: colors.cyberGreen,
    danger: colors.crimsonRed,
    ...generateThemeConfig(FACTOR[THEME_KEYS.LIGHT], BASE_SHADE[THEME_KEYS.LIGHT]),
    grayScale: setGreyscale(BASE_SHADE[THEME_KEYS.LIGHT], 1),
    base: BASE_SHADE[THEME_KEYS.LIGHT],
  },
  [THEME_KEYS.DARK]: {
    name: THEME_KEYS.DARK,
    factor: FACTOR[THEME_KEYS.DARK],
    primary: colors.neonPurple,
    secondary: colors.electricBlue,
    success: colors.cyberGreen,
    danger: colors.crimsonRed,
    ...generateThemeConfig(FACTOR[THEME_KEYS.DARK], BASE_SHADE[THEME_KEYS.DARK]),
    grayScale: setGreyscale(BASE_SHADE[THEME_KEYS.DARK], FACTOR[THEME_KEYS.DARK]),
    base: BASE_SHADE[THEME_KEYS.DARK],
  },
};

console.log('[DEVTOOL] Loaded Premium Theme Engine', THEMES);

export const getTheme = (key) => THEMES[key] || THEMES[THEME_KEYS.DARK]; // Default to DARK
