/**
 * Sistema de diseño "Ruralmente Agro-Observatorio" — Grupo Ruralmente S.A.S. BIC.
 * Tokens espejo de las CSS variables en src/index.css (mantener en sync).
 *
 * Tipografía: Plus Jakarta Sans (titulares/cifras) e Inter (lectura/tablas)
 * con tabular-nums en métricas y porcentajes.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Marco exterior verde campo suave
        frame: {
          DEFAULT: '#8FC48A',
          light: '#99C992',
          deep: '#7CB577',
        },
        // Lienzo y superficies
        canvas: '#F7F8F6',
        surface: '#FFFFFF',
        panel: '#F4F6F4',
        olive: '#163322',
        line: '#E2E8E2',
        track: '#E9EFE9',

        // Tinta
        ink: {
          DEFAULT: '#122419',
          soft: '#516356',
          faint: '#6B7D70',
        },

        // Verde bosque profundo & verde campo
        forest: {
          DEFAULT: '#163322',
          hover: '#1F442E',
          soft: '#224A32',
        },
        sage: {
          DEFAULT: '#2E7D32',
          tint: '#EAF4EA',
        },
        field: {
          DEFAULT: '#4CAF50',
          tint: '#EBF6EC',
        },
        mint: {
          DEFAULT: '#388E3C',
          tint: '#EAF4EA',
        },
        ochre: {
          DEFAULT: '#D98A1C',
          hover: '#BE7614',
          tint: '#FDF4E3',
        },

        // Semáforo limpio
        ok: { fg: '#2E7D32', bg: '#EAF4EA', line: '#C6E0C8' },
        warn: { fg: '#B26F0F', bg: '#FDF4E3', line: '#EFD8AE' },
        alert: { fg: '#C62828', bg: '#FBEAEA', line: '#EAC4C4' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Arial', 'sans-serif'],
        display: [
          '"Plus Jakarta Sans"',
          'Inter',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'sans-serif',
        ],
      },
      boxShadow: {
        shell: '0 24px 60px -24px rgba(22, 51, 34, 0.28), 0 4px 16px -6px rgba(22, 51, 34, 0.12)',
        card: '0 1px 2px rgba(18, 36, 25, 0.04)',
        lift: '0 4px 12px -4px rgba(18, 36, 25, 0.08), 0 18px 34px -22px rgba(18, 36, 25, 0.20)',
        modal: '0 28px 64px -24px rgba(18, 36, 25, 0.30)',
        mapPin: '0 8px 24px -8px rgba(12, 30, 19, 0.45)',
      },
    },
  },
  plugins: [],
};
