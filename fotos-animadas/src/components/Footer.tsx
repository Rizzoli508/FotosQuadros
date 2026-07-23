export default function Footer() {
  return (
    <footer className="bg-forest px-6 md:px-16 py-10 text-center">
      <span className="font-display text-xl font-semibold text-cream">
        revivafotos
      </span>
      <p className="mt-3 text-sm text-cream/60 max-w-xl mx-auto">
        Esse projeto nasceu de uma única foto — daquelas que nos fazem parar,
        sorrir e lembrar. Percebemos que até o momento mais simples carrega
        vida, amor e histórias que merecem ser revividas.
      </p>
      <div className="mt-6 flex justify-center gap-6 text-xs text-cream/50">
        <a href="#">Contato</a>
        <a href="#">Política de Privacidade</a>
        <a href="#">Termos de Uso</a>
      </div>
      <p className="mt-4 text-[11px] text-cream/30">
        © 2026 revivafotos. Todos os direitos reservados.
      </p>
    </footer>
  );
}
