/**
 * Sistema de diseño "Tierra & Institucional Rural" — Grupo Ruralmente.
 * Tokens espejo de las CSS variables en src/index.css (mantener en sync).
 * Lienzo papel piedra, superficies blancas con borde hairline (sin sombras
 * pesadas), verde bosque institucional, salvia para interacciones, ocre
 * trigo como acento empresarial y semáforo emocional desaturado.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Lienzo y superficies (capas: tarjeta blanca / panel de lectura)
        canvas: '#F7F6F2',
        surface: '#FFFFFF',
        panel: '#F1EFE9', // paneles de foco/lectura sobre el lienzo
        line: '#E3DFD5',
        track: '#EDEBE4', // pista de barras / fondo de segmented control

        // Tinta y neutros
        ink: {
          DEFAULT: '#1A1D1A',
          soft: '#5B615A',
          faint: '#8B9089',
        },

        // Verde institucional (marca) y salvia (interacción)
        forest: {
          DEFAULT: '#1E3524',
          hover: '#294731',
        },
        sage: {
          DEFAULT: '#4A6352',
          tint: '#EEF2EE',
        },

        // Ocre / trigo cosecha (acento, reemplaza al amarillo genérico)
        ochre: {
          DEFAULT: '#B8862D',
          hover: '#9A6F22',
          tint: '#F9F4E8',
        },

        // Semáforo emocional desaturado: texto / fondo / borde por estado
        ok: { fg: '#245036', bg: '#ECF3EE', line: '#C8DDCF' },
        warn: { fg: '#8A5314', bg: '#FAF1E4', line: '#EAD4B2' },
        alert: { fg: '#8C2D2D', bg: '#F9ECEC', line: '#E6CACA' },
      },
      fontFamily: {
        // UI, tablas y filtros
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          'Arial',
          'sans-serif',
        ],
        // Serif editorial: titular principal y cifras KPI clave
        display: ['Fraunces', 'Georgia', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        // Sombra hairline para superficies; `lift` solo al hover puntual;
        // la elevación marcada queda reservada al modal.
        card: '0 1px 2px rgba(26, 29, 26, 0.04)',
        lift: '0 2px 6px rgba(26, 29, 26, 0.06), 0 10px 24px -12px rgba(26, 29, 26, 0.12)',
        modal: '0 24px 48px -16px rgba(26, 29, 26, 0.22)',
      },
    },
  },
  plugins: [],
};
