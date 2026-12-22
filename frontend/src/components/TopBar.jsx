/**
 * Pill discreto de estado (WhatsApp) para la barra superior unificada.
 * Punto sutil `w-1.5 h-1.5`, sin banner pesado. El estado viene de
 * GET /api/health: conectado solo si la API lo reporta así.
 */
export default function TopBar({ whatsappConnected = false }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink-soft"
      title={whatsappConnected ? 'WhatsApp conectado' : 'WhatsApp sin conexión configurada'}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${whatsappConnected ? 'bg-sage' : 'bg-ochre'}`}
      />
      {whatsappConnected ? 'WhatsApp conectado' : 'WhatsApp sin conexión'}
    </span>
  );
}
