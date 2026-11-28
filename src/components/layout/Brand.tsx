export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className={`inline-flex flex-col ${light ? 'text-on-inverse' : 'text-ink'}`}>
      <span className="font-serif text-3xl sm:text-4xl tracking-[0.22em] leading-none">ISHARA<span className={light ? 'text-inverse-accent' : 'text-brand-ink'}>.</span></span>
      <span className={`text-[9px] tracking-[0.23em] uppercase mt-1.5 ${light ? 'text-inverse-muted' : 'text-muted'}`}>AN EXPRESSION OF YOU</span>
    </span>
  );
}
