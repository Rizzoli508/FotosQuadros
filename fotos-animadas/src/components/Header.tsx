export default function Header() {
  return (
    <header className="flex items-center justify-between px-6 md:px-16 py-6">
      <span className="font-display text-2xl font-semibold tracking-tight">
        revivafotos
      </span>
      <a
        href="#criar"
        className="rounded-full bg-forest text-cream text-sm font-medium px-5 py-2.5 hover:bg-forest-light transition-colors"
      >
        Criar Meu Vídeo
      </a>
    </header>
  );
}
